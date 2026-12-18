import JSZip from "jszip";
import { computePersona, toRankedList } from "../analytics/summary";
import { normalizeUsername } from "../formatters";
import type { WrappedReportData, ZipParseProgress } from "@/types";
import { countHtmlEntries, extractHandlesFromHtml } from "./htmlParser";
import { safeJsonParse } from "./jsonParser";
import {
  extractEntries,
  extractHandle,
  fixInstagramEncoding,
  isMediaFile,
} from "./normalizer";

export async function parseInstagramZip(
  file: File,
  onProgress?: (progress: ZipParseProgress) => void
): Promise<WrappedReportData> {
  onProgress?.({ percent: 5, stage: "Opening ZIP archive..." });
  const zip = await JSZip.loadAsync(file);

  const allEntries = Object.values(zip.files).filter((entry) => !entry.dir);
  const dataEntries = allEntries.filter(
    (entry) =>
      !isMediaFile(entry.name) &&
      (entry.name.toLowerCase().endsWith(".json") ||
        entry.name.toLowerCase().endsWith(".html"))
  );
  const mediaSkipped = allEntries.length - dataEntries.length;

  let username = "your_account";
  let fullName = "";

  const followersSet = new Set<string>();
  const followingSet = new Set<string>();

  let likesCount = 0;
  let savedCount = 0;
  let commentsCount = 0;
  let messagesCount = 0;
  let searchesCount = 0;
  let storyInteractionsCount = 0;

  const likedCreators = new Map<string, number>();
  const savedCreators = new Map<string, number>();
  const commentedCreators = new Map<string, number>();
  const conversations = new Map<string, number>();
  const searches = new Map<string, number>();

  let earliestYear: number | undefined;
  let latestYear: number | undefined;

  const trackTimestamp = (ts?: number) => {
    if (!ts || !Number.isFinite(ts)) return;
    const ms = ts > 1e12 ? ts : ts * 1000;
    const year = new Date(ms).getFullYear();
    if (year >= 2010 && year <= new Date().getFullYear() + 1) {
      earliestYear = earliestYear ? Math.min(earliestYear, year) : year;
      latestYear = latestYear ? Math.max(latestYear, year) : year;
    }
  };

  const bump = (map: Map<string, number>, key: string, amount = 1) => {
    const clean = key.trim();
    if (!clean) return;
    map.set(clean, (map.get(clean) ?? 0) + amount);
  };

  for (let i = 0; i < dataEntries.length; i++) {
    const entry = dataEntries[i];
    const lower = entry.name.toLowerCase();

    if (i % 10 === 0 || i === dataEntries.length - 1) {
      const pct = 10 + Math.round(((i + 1) / Math.max(1, dataEntries.length)) * 85);
      onProgress?.({
        percent: pct,
        stage: `Parsing ${entry.name.split("/").pop() ?? "files"} (${i + 1}/${dataEntries.length})`,
      });
    }

    const text = await entry.async("string");

    if (lower.endsWith(".html")) {
      if (lower.includes("followers") && !lower.includes("following")) {
        extractHandlesFromHtml(text).forEach((h) => followersSet.add(h));
      } else if (lower.includes("following")) {
        extractHandlesFromHtml(text).forEach((h) => followingSet.add(h));
      } else if (lower.includes("liked_posts")) {
        likesCount += countHtmlEntries(text);
      } else if (lower.includes("saved_posts")) {
        savedCount += countHtmlEntries(text);
      } else if (lower.includes("comments")) {
        commentsCount += countHtmlEntries(text);
      } else if (lower.includes("message_")) {
        messagesCount += countHtmlEntries(text);
      }
      continue;
    }

    const json = safeJsonParse(text);
    if (!json) continue;

    if (
      lower.includes("personal_information/personal_information.json") ||
      lower.includes("profile_information")
    ) {
      const rec = json as Record<string, unknown>;
      const profileList = extractEntries(rec, "profile_user");
      const first = profileList[0] as unknown as {
        string_map_data?: Record<string, { value?: string }>;
      };
      const mapData = first?.string_map_data;
      if (mapData?.Username?.value) {
        username = normalizeUsername(mapData.Username.value);
      }
      if (mapData?.Name?.value) {
        fullName = fixInstagramEncoding(mapData.Name.value);
      }
    }

    if (
      lower.includes("followers_and_following/followers") ||
      /\/followers(_\d+)?\.json$/.test(lower)
    ) {
      const entries = extractEntries(json, "relationships_followers");
      for (const item of entries) {
        const handle = extractHandle(item);
        if (handle) followersSet.add(handle);
        trackTimestamp(item.string_list_data?.[0]?.timestamp);
      }
    }

    if (
      lower.includes("followers_and_following/following") ||
      /\/following(_\d+)?\.json$/.test(lower)
    ) {
      const entries = extractEntries(json, "relationships_following");
      for (const item of entries) {
        const handle = extractHandle(item);
        if (handle) followingSet.add(handle);
        trackTimestamp(item.string_list_data?.[0]?.timestamp);
      }
    }

    if (lower.includes("likes/liked_posts") || lower.includes("likes/liked_comments")) {
      const entries = extractEntries(json, "likes_media_likes", "likes_comment_likes");
      likesCount += entries.length;
      for (const item of entries) {
        const creator = extractHandle(item);
        if (creator) bump(likedCreators, `@${creator}`);
        trackTimestamp(item.string_list_data?.[0]?.timestamp);
      }
    }

    if (lower.includes("saved/saved_posts") || lower.includes("saved_collections")) {
      const entries = extractEntries(json, "saved_saved_media", "saved_saved_collections");
      savedCount += entries.length;
      for (const item of entries) {
        const creator = extractHandle(item);
        if (creator) bump(savedCreators, `@${creator}`);
        trackTimestamp(item.string_list_data?.[0]?.timestamp);
      }
    }

    if (lower.includes("comments/") && lower.endsWith(".json")) {
      const entries = extractEntries(json, "comments_media_comments", "comments_reels_comments");
      commentsCount += entries.length;
      for (const item of entries) {
        const creator = extractHandle(item);
        if (creator) bump(commentedCreators, `@${creator}`);
        trackTimestamp(item.string_list_data?.[0]?.timestamp);
      }
    }

    if (lower.includes("messages/inbox/") && /message_\d+\.json$/.test(lower)) {
      const thread = json as {
        title?: string;
        messages?: Array<{ timestamp_ms?: number }>;
      };
      const msgs = Array.isArray(thread.messages) ? thread.messages : [];
      messagesCount += msgs.length;
      const threadName = thread.title
        ? fixInstagramEncoding(thread.title)
        : entry.name.split("/").slice(-2, -1)[0] ?? "Conversation";
      if (msgs.length > 0) {
        bump(conversations, threadName, msgs.length);
        trackTimestamp(msgs[0]?.timestamp_ms);
      }
    }

    if (lower.includes("recent_searches/")) {
      const entries = extractEntries(
        json,
        "searches_word",
        "searches_user",
        "searches_keyword"
      );
      searchesCount += entries.length;
      for (const item of entries) {
        const q = item.string_list_data?.[0]?.value ?? item.title ?? "";
        if (q) bump(searches, fixInstagramEncoding(q));
        trackTimestamp(item.string_list_data?.[0]?.timestamp);
      }
    }

    if (lower.includes("story_interactions/")) {
      const entries = extractEntries(
        json,
        "story_activities_story_likes",
        "story_activities_polls",
        "story_activities_quizzes",
        "story_activities_emoji_sliders",
        "story_activities_questions"
      );
      storyInteractionsCount += entries.length;
    }
  }

  onProgress?.({ percent: 98, stage: "Building your Wrapped..." });

  const notFollowingBack = Array.from(followingSet)
    .filter((u) => !followersSet.has(u))
    .sort();
  const fans = Array.from(followersSet)
    .filter((u) => !followingSet.has(u))
    .sort();
  const mutualsCount = Array.from(followingSet).filter((u) =>
    followersSet.has(u)
  ).length;

  const baseData: Omit<WrappedReportData, "persona"> = {
    mode: "export",
    username,
    fullName: fullName || undefined,
    followersCount: followersSet.size,
    followingCount: followingSet.size,
    mutualsCount,
    notFollowingBack,
    fans,
    likesCount,
    savedCount,
    commentsCount,
    messagesCount,
    searchesCount,
    storyInteractionsCount,
    topLikedCreators: toRankedList(likedCreators, 8),
    topSavedCreators: toRankedList(savedCreators, 8),
    topCommentedCreators: toRankedList(commentedCreators, 8),
    topConversations: toRankedList(conversations, 8),
    topSearches: toRankedList(searches, 8),
    filesParsed: dataEntries.length,
    mediaSkipped,
    earliestYear,
    latestYear,
  };

  onProgress?.({ percent: 100, stage: "Done!" });

  return {
    ...baseData,
    persona: computePersona(baseData),
  };
}

export function createDemoWrappedData(): WrappedReportData {
  const baseData: Omit<WrappedReportData, "persona"> = {
    mode: "export",
    username: "alex_creates",
    fullName: "Alex Rivera",
    followersCount: 1482,
    followingCount: 643,
    mutualsCount: 581,
    notFollowingBack: [
      "natgeo",
      "nike",
      "mkbhd",
      "vercel",
      "awwwards",
      "figma",
    ],
    fans: ["fan_account_01", "design_daily_hub", "photo_enthusiast"],
    likesCount: 8420,
    savedCount: 1294,
    commentsCount: 312,
    messagesCount: 4890,
    searchesCount: 640,
    storyInteractionsCount: 418,
    topLikedCreators: [
      { label: "@mkbhd", count: 214 },
      { label: "@natgeo", count: 189 },
      { label: "@design.gems", count: 142 },
      { label: "@minimalsetups", count: 118 },
      { label: "@streetwear.archive", count: 95 },
    ],
    topSavedCreators: [
      { label: "@minimalsetups", count: 84 },
      { label: "@design.gems", count: 67 },
      { label: "@tokyo.frames", count: 52 },
      { label: "@pasta.grammar", count: 41 },
    ],
    topCommentedCreators: [
      { label: "@sam.kolder", count: 29 },
      { label: "@sarah_ui", count: 24 },
      { label: "@dev_memes", count: 19 },
    ],
    topConversations: [
      { label: "Weekend Squad 🔥", count: 1840 },
      { label: "Maya Lin", count: 980 },
      { label: "Design Critiques", count: 615 },
      { label: "Jordan P.", count: 412 },
    ],
    topSearches: [
      { label: "minimal desk setup", count: 28 },
      { label: "kyoto cafes", count: 19 },
      { label: "nextjs animations", count: 15 },
      { label: "film photography", count: 12 },
    ],
    filesParsed: 42,
    mediaSkipped: 1380,
    earliestYear: 2024,
    latestYear: 2026,
  };

  return {
    ...baseData,
    persona: computePersona(baseData),
  };
}
