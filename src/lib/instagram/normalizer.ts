import type { PostSummary, PublicProfileData } from "@/types";
import {
  formatUnixDate,
  normalizeUsername,
  parseCompactNumberString,
  safeNumber,
} from "../formatters";

export function parseMetaCounts(text: string) {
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

export function parseHtmlProfile(
  html: string,
  usernameHint: string,
  source = "Instagram Public"
): PublicProfileData {
  const counts = parseMetaCounts(html);
  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  const fullName = titleMatch ? titleMatch[1].split("(")[0].trim() : "";

  if (
    counts.followers === null &&
    counts.following === null &&
    counts.posts === null
  ) {
    throw new Error("Profile metadata not present in HTML");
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
    source,
    basicOnly: true,
    postsAnalyzed: [],
  };
}
