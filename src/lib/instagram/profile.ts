import type { PostSummary, PublicProfileData } from "@/types";
import {
  formatUnixDate,
  normalizeUsername,
  parseCompactNumberString,
  safeNumber,
} from "../formatters";
import { fetchWithTimeout } from "./client";

function parseMetaCounts(text: string) {
  const extract = (regex: RegExp) => {
    const match = text.match(regex);
    return match ? parseCompactNumberString(match[1]) : null;
  };
  return {
    followers: extract(/([\d][\d,]*(?:\.\d+)?\s*[KM]?)\s*Followers/i),
    following: extract(/([\d][\d,]*(?:\.\d+)?\s*[KM]?)\s*Following/i),
    posts: extract(/([\d][\d,]*(?:\.\d+)?\s*[KM]?)\s*Posts/i),
  };
}

function parseTimelineNode(node: Record<string, unknown>): PostSummary | null {
  const ts = safeNumber(node.taken_at_timestamp);
  if (!ts) return null;
  const captionEdges = (
    node.edge_media_to_caption as {
      edges?: Array<{ node?: { text?: string } }>;
    }
  )?.edges;
  const caption = captionEdges?.[0]?.node?.text ?? "";
  const typename = String(node.__typename ?? "");
  const type: PostSummary["type"] = node.is_video
    ? "Video"
    : typename.includes("Image")
      ? "Photo"
      : typename.includes("Sidecar")
        ? "Carousel"
        : "Post";

  const likes = safeNumber((node.edge_liked_by as { count?: number })?.count);
  const comments = safeNumber(
    (node.edge_media_to_comment as { count?: number })?.count
  );

  return {
    date: formatUnixDate(ts),
    ts,
    type,
    likes,
    comments,
    caption,
  };
}

export function parseProfileJson(
  payload: unknown,
  fallbackUsername: string,
  source: string
): PublicProfileData {
  const root = payload as {
    data?: { user?: Record<string, unknown> };
    user?: Record<string, unknown>;
  };
  const user = root?.data?.user ?? root?.user;
  if (!user || (!user.username && !user.id)) {
    throw new Error("Response did not contain an Instagram user object");
  }

  const timeline = user.edge_owner_to_timeline_media as
    | { count?: number; edges?: Array<{ node?: Record<string, unknown> }> }
    | undefined;
  const postsAnalyzed = (Array.isArray(timeline?.edges) ? timeline.edges : [])
    .map((e) => parseTimelineNode(e.node ?? {}))
    .filter((p): p is PostSummary => p !== null)
    .sort((a, b) => b.ts - a.ts);

  const externalUrlRaw = String(user.external_url ?? "");
  const externalUrl = /^https?:\/\//i.test(externalUrlRaw) ? externalUrlRaw : "";

  return {
    username: String(user.username ?? fallbackUsername),
    fullName: String(user.full_name ?? ""),
    bio: String(user.biography ?? ""),
    isPrivate: typeof user.is_private === "boolean" ? user.is_private : null,
    isVerified: Boolean(user.is_verified),
    followers: user.edge_followed_by
      ? safeNumber((user.edge_followed_by as { count?: number }).count)
      : null,
    following: user.edge_follow
      ? safeNumber((user.edge_follow as { count?: number }).count)
      : null,
    posts: timeline ? safeNumber(timeline.count) : null,
    externalUrl,
    category: String(user.category_name ?? user.category ?? ""),
    source,
    basicOnly: postsAnalyzed.length === 0,
    postsAnalyzed,
  };
}

export function parsePastedProfileText(
  rawText: string,
  usernameHint: string
): PublicProfileData {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error("Paste some JSON or profile HTML/text first.");
  }

  if (trimmed.startsWith("{")) {
    const parsed = JSON.parse(trimmed);
    return parseProfileJson(
      parsed,
      usernameHint || "instagram_user",
      "Pasted JSON"
    );
  }

  const counts = parseMetaCounts(trimmed);
  const titleMatch = trimmed.match(/<title>([^<]+)<\/title>/i);
  const fullName = titleMatch ? titleMatch[1].split("(")[0].trim() : "";

  if (
    counts.followers === null &&
    counts.following === null &&
    counts.posts === null
  ) {
    throw new Error(
      "Could not find profile JSON or follower/following counts in the pasted text."
    );
  }

  return {
    username: normalizeUsername(usernameHint) || "instagram_user",
    fullName,
    bio: "",
    isPrivate: null,
    isVerified: false,
    followers: counts.followers,
    following: counts.following,
    posts: counts.posts,
    externalUrl: "",
    category: "",
    source: "Pasted HTML / Text",
    basicOnly: true,
    postsAnalyzed: [],
  };
}

export async function lookupPublicProfile(
  rawUsername: string,
  onStatus?: (msg: string) => void
): Promise<PublicProfileData> {
  const username = normalizeUsername(rawUsername);
  if (!username) {
    throw new Error("Please enter a valid Instagram username.");
  }

  const targetApi = `https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(
    username
  )}`;
  const targetPage = `https://www.instagram.com/${encodeURIComponent(username)}/`;

  const routes: Array<{ name: string; run: () => Promise<PublicProfileData> }> = [
    {
      name: "Local API Route",
      run: async () => {
        const res = await fetchWithTimeout(
          `/api/profile?username=${encodeURIComponent(username)}`
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as PublicProfileData;
      },
    },
    {
      name: "AllOrigins JSON Proxy",
      run: async () => {
        const res = await fetchWithTimeout(
          `https://api.allorigins.win/raw?url=${encodeURIComponent(targetApi)}`
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        return parseProfileJson(json, username, "AllOrigins JSON");
      },
    },
    {
      name: "CorsProxy.io",
      run: async () => {
        const res = await fetchWithTimeout(
          `https://corsproxy.io/?${encodeURIComponent(targetApi)}`
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        return parseProfileJson(json, username, "CorsProxy.io");
      },
    },
    {
      name: "Jina Reader Page Summary",
      run: async () => {
        const res = await fetchWithTimeout(`https://r.jina.ai/${targetPage}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        const counts = parseMetaCounts(text);
        if (counts.followers === null && counts.posts === null) {
          throw new Error("No public counts returned");
        }
        return {
          username,
          fullName: "",
          bio: "",
          isPrivate: null,
          isVerified: false,
          followers: counts.followers,
          following: counts.following,
          posts: counts.posts,
          externalUrl: "",
          category: "",
          source: "Jina Reader",
          basicOnly: true,
          postsAnalyzed: [],
        };
      },
    },
  ];

  const errors: string[] = [];
  for (const route of routes) {
    onStatus?.(`Trying ${route.name}...`);
    try {
      return await route.run();
    } catch (err) {
      errors.push(
        `${route.name}: ${err instanceof Error ? err.message : "Failed"}`
      );
    }
  }

  throw new Error(
    `All public lookup routes were blocked or rate-limited by Instagram (${errors.join(
      " | "
    )}). Use the Paste Fallback or upload your Export ZIP.`
  );
}
