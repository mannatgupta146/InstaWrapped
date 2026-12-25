import { BlobReader, BlobWriter, ZipReader, type FileEntry } from "@zip.js/zip.js";
import { computePersona, toRankedList } from "../analytics/summary";
import { formatUnixDate, normalizeUsername } from "../formatters";
import type { WrappedReportData, ZipParseProgress } from "@/types";
import { countHtmlEntries, extractHandlesFromHtml } from "./htmlParser";
import { safeJsonParse } from "./jsonParser";
import {
  extractEntries,
  extractHandle,
  fixInstagramEncoding,
  isMediaFile,
} from "./normalizer";

interface RawDataEntry {
  name: string;
  readText: () => Promise<string>;
}

function getEntryTimestamp(item: unknown): number | undefined {
  if (!item || typeof item !== "object") return undefined;
  const rec = item as Record<string, unknown>;
  if (typeof rec.timestamp === "number" && Number.isFinite(rec.timestamp)) {
    return rec.timestamp;
  }
  if (
    typeof rec.creation_timestamp === "number" &&
    Number.isFinite(rec.creation_timestamp)
  ) {
    return rec.creation_timestamp;
  }
  if (typeof rec.timestamp_ms === "number" && Number.isFinite(rec.timestamp_ms)) {
    return rec.timestamp_ms;
  }
  if (Array.isArray(rec.string_list_data)) {
    for (const s of rec.string_list_data) {
      if (s && typeof s === "object") {
        const ts = (s as Record<string, unknown>).timestamp;
        if (typeof ts === "number" && Number.isFinite(ts)) return ts;
      }
    }
  }
  if (rec.string_map_data && typeof rec.string_map_data === "object") {
    for (const v of Object.values(rec.string_map_data as Record<string, unknown>)) {
      if (v && typeof v === "object") {
        const ts = (v as Record<string, unknown>).timestamp;
        if (typeof ts === "number" && Number.isFinite(ts)) return ts;
      }
    }
  }
  if (Array.isArray(rec.media)) {
    for (const m of rec.media) {
      if (m && typeof m === "object") {
        const ts = (m as Record<string, unknown>).creation_timestamp;
        if (typeof ts === "number" && Number.isFinite(ts)) return ts;
      }
    }
  }
  return undefined;
}

function countAllArraysFiltered(
  json: unknown,
  matchesYear: (ts?: number) => boolean
): number {
  if (Array.isArray(json)) {
    let total = 0;
    for (const item of json) {
      if (matchesYear(getEntryTimestamp(item))) total += 1;
    }
    return total;
  }
  if (json && typeof json === "object") {
    let total = 0;
    for (const val of Object.values(json as Record<string, unknown>)) {
      if (Array.isArray(val)) {
        for (const item of val) {
          if (matchesYear(getEntryTimestamp(item))) total += 1;
        }
      }
    }
    return total;
  }
  return 0;
}

function countAllArrays(json: unknown): number {
  if (Array.isArray(json)) return json.length;
  if (json && typeof json === "object") {
    let total = 0;
    for (const val of Object.values(json as Record<string, unknown>)) {
      if (Array.isArray(val)) total += val.length;
    }
    return total;
  }
  return 0;
}

async function blobToSmallAvatarDataUrl(blob: Blob): Promise<string | undefined> {
  if (typeof document === "undefined") return undefined;
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        const size = 128;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(undefined);
          return;
        }
        const minDim = Math.min(img.width, img.height);
        const sx = Math.max(0, (img.width - minDim) / 2);
        const sy = Math.max(0, (img.height - minDim) / 2);
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      } catch {
        resolve(undefined);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(undefined);
    };
    img.src = url;
  });
}

async function processDataEntries(
  allCount: number,
  dataEntries: RawDataEntry[],
  onProgress?: (progress: ZipParseProgress) => void,
  avatarUrl?: string,
  yearFilter?: string,
  signal?: AbortSignal
): Promise<WrappedReportData> {
  const mediaSkipped = allCount - dataEntries.length;
  const targetYear =
    yearFilter && /^\d{4}$/.test(yearFilter) ? Number(yearFilter) : null;
  const trackArchiveYear = (ts?: number) => {
    if (!ts || !Number.isFinite(ts)) return;
    const ms = ts > 1e12 ? ts : ts * 1000;
    const year = new Date(ms).getFullYear();
    if (year < 2010 || year > new Date().getFullYear() + 1) return;
    earliestYear = earliestYear ? Math.min(earliestYear, year) : year;
    latestYear = latestYear ? Math.max(latestYear, year) : year;
  };

  const matchesYear = (ts?: number): boolean => {
    trackArchiveYear(ts);
    if (!targetYear) return true;
    if (!ts || !Number.isFinite(ts)) return false;
    const ms = ts > 1e12 ? ts : ts * 1000;
    return new Date(ms).getFullYear() === targetYear;
  };

  let username = "your_account";
  let fullName = "";

  const followersSet = new Set<string>();
  const followerTimestamps = new Map<string, number>();
  const followingSet = new Set<string>();
  const followingTimestamps = new Map<string, number>();
  let newestFollower: { handle: string; ts: number } | null = null;
  let newestFollowing: { handle: string; ts: number } | null = null;

  let postLikesCount = 0;
  let commentLikesCount = 0;
  let savedCount = 0;
  let commentsCount = 0;
  let messagesCount = 0;
  let messagesSent = 0;
  let messagesReceived = 0;
  const conversationThreads = new Set<string>();

  let accountSearchesCount = 0;
  let keywordSearchesCount = 0;

  let storyLikes = 0;
  let storyPolls = 0;
  let storySliders = 0;
  let storyQuestions = 0;
  let storyReactions = 0;
  let storyOther = 0;

  let loginActivityCount = 0;
  let latestLoginTs = 0;
  let adsTopicsCount = 0;
  let adClicksCount = 0;

  let contentPostsCount = 0;
  let contentReelsCount = 0;
  let contentStoriesCount = 0;

  const likedCreators = new Map<string, number>();
  const likedCreatorsTs = new Map<string, number>();
  const savedCreators = new Map<string, number>();
  const savedCreatorsTs = new Map<string, number>();
  const commentedCreators = new Map<string, number>();
  const commentedCreatorsTs = new Map<string, number>();
  const conversations = new Map<string, number>();
  const conversationsTs = new Map<string, number>();
  const searches = new Map<string, number>();
  const searchesTs = new Map<string, number>();
  const keywordSearchesSet = new Set<string>();
  const recentCommentsRaw: Array<{ target: string; text?: string; ts: number }> = [];
  const messageReactionsMap = new Map<string, number>();
  let totalMessageReactions = 0;
  const threadSplitMap = new Map<string, { sent: number; received: number }>();

  const activityMonthMap = new Map<string, number>();
  const savedMonthMap = new Map<string, number>();
  const activityDayMap = new Map<string, number>();
  const activityHourCounts = new Array<number>(24).fill(0);
  const messageHourCounts = new Array<number>(24).fill(0);
  let weekendActions = 0;
  let weekdayActions = 0;

  let earliestYear: number | undefined;
  let latestYear: number | undefined;

  const trackTimestamp = (
    ts?: number,
    kind?: "activity" | "saved" | "message"
  ) => {
    if (!ts || !Number.isFinite(ts)) return;
    const ms = ts > 1e12 ? ts : ts * 1000;
    const d = new Date(ms);
    const year = d.getFullYear();
    if (year < 2010 || year > new Date().getFullYear() + 1) return;
    earliestYear = earliestYear ? Math.min(earliestYear, year) : year;
    latestYear = latestYear ? Math.max(latestYear, year) : year;

    if (!kind) return;
    const monthKey = `${year}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const dayKey = `${monthKey}-${String(d.getDate()).padStart(2, "0")}`;
    const hour = d.getHours();
    const dayOfWeek = d.getDay();

    activityMonthMap.set(monthKey, (activityMonthMap.get(monthKey) ?? 0) + 1);
    activityDayMap.set(dayKey, (activityDayMap.get(dayKey) ?? 0) + 1);
    activityHourCounts[hour] = (activityHourCounts[hour] ?? 0) + 1;

    if (dayOfWeek === 0 || dayOfWeek === 6) {
      weekendActions += 1;
    } else {
      weekdayActions += 1;
    }

    if (kind === "saved") {
      savedMonthMap.set(monthKey, (savedMonthMap.get(monthKey) ?? 0) + 1);
    } else if (kind === "message") {
      messageHourCounts[hour] = (messageHourCounts[hour] ?? 0) + 1;
    }
  };

  const bump = (
    map: Map<string, number>,
    key: string,
    amount = 1,
    tsMap?: Map<string, number>,
    ts?: number
  ) => {
    const clean = key.trim();
    if (!clean) return;
    map.set(clean, (map.get(clean) ?? 0) + amount);
    if (tsMap && ts && Number.isFinite(ts) && ts > (tsMap.get(clean) ?? 0)) {
      tsMap.set(clean, ts);
    }
  };

  for (let i = 0; i < dataEntries.length; i++) {
    if (signal?.aborted) {
      throw new DOMException("Archive parsing cancelled.", "AbortError");
    }
    const entry = dataEntries[i];
    const lower = entry.name.toLowerCase();

    if (i % 10 === 0 || i === dataEntries.length - 1) {
      const pct = 10 + Math.round(((i + 1) / Math.max(1, dataEntries.length)) * 85);
      onProgress?.({
        percent: pct,
        stage: `Parsing ${entry.name.split("/").pop() ?? "files"} (${i + 1}/${dataEntries.length})`,
        processedFiles: i + 1,
        totalFiles: dataEntries.length,
      });
    }

    const text = await entry.readText();

    if (lower.endsWith(".html")) {
      if (lower.includes("followers") && !lower.includes("following")) {
        extractHandlesFromHtml(text).forEach((h) => followersSet.add(h));
      } else if (lower.includes("following")) {
        extractHandlesFromHtml(text).forEach((h) => followingSet.add(h));
      } else if (lower.includes("liked_posts")) {
        postLikesCount += countHtmlEntries(text);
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

    // Profile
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

    // Followers (strictly followers.json or followers_1.json, excluding hashtags/requests)
    if (/(?:^|\/)followers(_\d+)?\.json$/.test(lower)) {
      const entries = extractEntries(json, "relationships_followers");
      for (const item of entries) {
        const handle = extractHandle(item);
        const ts = item.string_list_data?.[0]?.timestamp ?? 0;
        if (handle && !handle.startsWith("__deleted__")) {
          followersSet.add(handle);
          if (ts > 0) followerTimestamps.set(handle, ts);
          if (!newestFollower || ts > newestFollower.ts) {
            newestFollower = { handle, ts };
          }
        }
        trackTimestamp(ts);
      }
    }

    // Following (strictly following.json or following_1.json, excluding following_hashtags.json)
    if (/(?:^|\/)following(_\d+)?\.json$/.test(lower)) {
      const entries = extractEntries(json, "relationships_following");
      for (const item of entries) {
        const handle = extractHandle(item);
        const ts = item.string_list_data?.[0]?.timestamp ?? 0;
        if (handle && !handle.startsWith("__deleted__")) {
          followingSet.add(handle);
          if (ts > 0) followingTimestamps.set(handle, ts);
          if (!newestFollowing || ts > newestFollowing.ts) {
            newestFollowing = { handle, ts };
          }
        }
        trackTimestamp(ts);
      }
    }

    // Likes (posts + comments)
    if (lower.includes("likes/liked_posts")) {
      const entries = extractEntries(json, "likes_media_likes");
      for (const item of entries) {
        const ts = getEntryTimestamp(item);
        if (!matchesYear(ts)) continue;
        postLikesCount += 1;
        const creator = extractHandle(item);
        if (creator) bump(likedCreators, `@${creator}`, 1, likedCreatorsTs, ts);
        trackTimestamp(ts, "activity");
      }
    } else if (lower.includes("likes/liked_comments")) {
      const entries = extractEntries(json, "likes_comment_likes");
      for (const item of entries) {
        const ts = getEntryTimestamp(item);
        if (!matchesYear(ts)) continue;
        commentLikesCount += 1;
        const creator = extractHandle(item);
        if (creator) bump(likedCreators, `@${creator}`, 1, likedCreatorsTs, ts);
        trackTimestamp(ts, "activity");
      }
    }

    // Saved
    if (lower.includes("saved/saved_posts") || lower.includes("saved_collections")) {
      const entries = extractEntries(json, "saved_saved_media", "saved_saved_collections");
      for (const item of entries) {
        const mapData = (item as unknown as {
          string_map_data?: Record<string, { value?: string; timestamp?: number }>;
        }).string_map_data;
        const ts = getEntryTimestamp(item);
        if (!matchesYear(ts)) continue;
        savedCount += 1;
        const creator =
          extractHandle(item) ||
          normalizeUsername(
            mapData?.["Media Owner"]?.value ?? mapData?.["Shared by"]?.value ?? ""
          );
        if (creator) bump(savedCreators, `@${creator}`, 1, savedCreatorsTs, ts);
        trackTimestamp(ts, "saved");
      }
    }

    // Comments
    if (lower.includes("comments/") && lower.endsWith(".json")) {
      const entries = extractEntries(json, "comments_media_comments", "comments_reels_comments");
      for (const item of entries) {
        const rawItem = item as unknown as {
          value?: string;
          string_map_data?: Record<string, { value?: string; timestamp?: number }>;
        };
        const mapData = rawItem.string_map_data;
        const ts = getEntryTimestamp(item);
        if (!matchesYear(ts)) continue;
        commentsCount += 1;
        const creator =
          extractHandle(item) ||
          normalizeUsername(mapData?.["Media Owner"]?.value ?? "");
        const commentText =
          mapData?.Comment?.value ??
          mapData?.comment?.value ??
          mapData?.Text?.value ??
          mapData?.Message?.value ??
          item.string_list_data?.[0]?.value ??
          rawItem.value ??
          "";
        if (creator) {
          bump(commentedCreators, `@${creator}`, 1, commentedCreatorsTs, ts);
          if (ts) {
            recentCommentsRaw.push({
              target: creator,
              text: commentText ? fixInstagramEncoding(commentText) : undefined,
              ts,
            });
          }
        }
        trackTimestamp(ts, "activity");
      }
    }

    // Content Types (posts, reels, stories)
    if (lower.includes("media/posts") || /\/posts(_\d+)?\.json$/.test(lower)) {
      contentPostsCount += countAllArraysFiltered(json, matchesYear);
    } else if (lower.includes("media/reels") || /\/reels\.json$/.test(lower)) {
      contentReelsCount += countAllArraysFiltered(json, matchesYear);
    } else if (lower.includes("media/stories") || /\/stories\.json$/.test(lower)) {
      contentStoriesCount += countAllArraysFiltered(json, matchesYear);
    }

    // Messages
    if (lower.includes("messages/inbox/") && /message_\d+\.json$/.test(lower)) {
      const thread = json as {
        title?: string;
        messages?: Array<{
          sender_name?: string;
          timestamp_ms?: number;
          reactions?: Array<{ reaction?: string }>;
        }>;
      };
      const msgs = (Array.isArray(thread.messages) ? thread.messages : []).filter(
        (m) => {
          trackArchiveYear(m.timestamp_ms);
          return matchesYear(m.timestamp_ms);
        }
      );
      const threadFolder = entry.name.split("/").slice(-2, -1)[0] ?? "Conversation";
      if (msgs.length > 0) {
        conversationThreads.add(threadFolder);
        messagesCount += msgs.length;
        const threadName = thread.title ? fixInstagramEncoding(thread.title) : threadFolder;
        bump(conversations, threadName, msgs.length, conversationsTs, msgs[0]?.timestamp_ms);

        const split = threadSplitMap.get(threadName) ?? { sent: 0, received: 0 };
        const meNorm = normalizeUsername(fullName || username);
        for (const m of msgs) {
          const sender = m.sender_name ? normalizeUsername(fixInstagramEncoding(m.sender_name)) : "";
          if (sender && meNorm && sender === meNorm) {
            messagesSent += 1;
            split.sent += 1;
          } else {
            messagesReceived += 1;
            split.received += 1;
          }
          if (Array.isArray(m.reactions)) {
            for (const r of m.reactions) {
              if (r.reaction) {
                const em = fixInstagramEncoding(r.reaction);
                messageReactionsMap.set(em, (messageReactionsMap.get(em) ?? 0) + 1);
                totalMessageReactions += 1;
              }
            }
          }
          trackTimestamp(m.timestamp_ms, "message");
        }
        threadSplitMap.set(threadName, split);
      }
    }

    // Searches
    if (lower.includes("recent_searches/")) {
      const isProfileSearch = lower.includes("profile_searches");
      const entries = extractEntries(
        json,
        "searches_word",
        "searches_user",
        "searches_keyword"
      );
      for (const item of entries) {
        const ts = getEntryTimestamp(item);
        if (!matchesYear(ts)) continue;
        if (isProfileSearch) {
          accountSearchesCount += 1;
        } else {
          keywordSearchesCount += 1;
        }
        const q = item.string_list_data?.[0]?.value ?? item.title ?? "";
        if (q) {
          const cleanQ = fixInstagramEncoding(q);
          bump(searches, cleanQ, 1, searchesTs, ts);
          if (!isProfileSearch) keywordSearchesSet.add(cleanQ);
        }
        trackTimestamp(ts, "activity");
      }
    }

    // Story Interactions
    if (lower.includes("story_interactions/")) {
      const count = countAllArraysFiltered(json, matchesYear);
      if (lower.includes("story_likes")) storyLikes += count;
      else if (lower.includes("polls")) storyPolls += count;
      else if (lower.includes("emoji_sliders")) storySliders += count;
      else if (lower.includes("questions")) storyQuestions += count;
      else if (lower.includes("emoji_story_reactions")) storyReactions += count;
      else storyOther += count;
    }

    // Login Activity
    if (lower.includes("login_activity")) {
      const entries = extractEntries(json, "account_history_login_history");
      for (const item of entries) {
        const ts = getEntryTimestamp(item);
        if (!matchesYear(ts)) continue;
        loginActivityCount += 1;
        if (ts && ts > latestLoginTs) latestLoginTs = ts;
      }
    }

    // Ads & Topics
    if (lower.includes("your_topics") || lower.includes("ads_and_topics")) {
      if (lower.includes("ads_clicked") || lower.includes("ads_viewed")) {
        adClicksCount += countAllArraysFiltered(json, matchesYear);
      } else {
        adsTopicsCount += countAllArrays(json);
      }
    }
  }

  onProgress?.({ percent: 98, stage: "Building your Wrapped..." });

  const notFollowingBack = Array.from(followingSet)
    .filter((u) => !followersSet.has(u))
    .sort();
  const notFollowingBackDetails = notFollowingBack.map((u) => {
    const ts = followingTimestamps.get(u);
    return {
      username: u,
      ts,
      followedAt: ts ? formatUnixDate(ts) : undefined,
    };
  });
  const fans = Array.from(followersSet)
    .filter((u) => !followingSet.has(u))
    .sort();
  const mutualsCount = Array.from(followingSet).filter((u) =>
    followersSet.has(u)
  ).length;

  const likesCount = postLikesCount + commentLikesCount;
  const searchesCount = accountSearchesCount + keywordSearchesCount;
  const storyInteractionsCount =
    storyLikes + storyPolls + storySliders + storyQuestions + storyReactions + storyOther;

  // Exclude the account owner's own handle from creator leaderboards
  const selfHandle = username !== "your_account" ? `@${username.toLowerCase()}` : "";
  if (selfHandle) {
    for (const map of [likedCreators, savedCreators, commentedCreators]) {
      for (const key of Array.from(map.keys())) {
        if (key.toLowerCase() === selfHandle) {
          map.delete(key);
        }
      }
    }
  }

  const formatMonthLabel = (ym: string) => {
    const [y, m] = ym.split("-");
    const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const idx = Math.max(0, Math.min(11, Number(m) - 1));
    return `${names[idx]} ${y}`;
  };

  const toSortedMonthly = (map: Map<string, number>) =>
    Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-24)
      .map(([ym, count]) => ({ label: formatMonthLabel(ym), count }));

  const activityByMonth = toSortedMonthly(activityMonthMap);
  const savedByMonth = toSortedMonthly(savedMonthMap);

  let mostActiveDay: { date: string; count: number } | undefined;
  for (const [dayKey, count] of activityDayMap.entries()) {
    if (!mostActiveDay || count > mostActiveDay.count) {
      const [y, m, d] = dayKey.split("-").map(Number);
      const sec = Math.floor(new Date(y, m - 1, d).getTime() / 1000);
      mostActiveDay = { date: formatUnixDate(sec), count };
    }
  }

  let mostActiveMonth: { label: string; count: number } | undefined;
  for (const [ym, count] of activityMonthMap.entries()) {
    if (!mostActiveMonth || count > mostActiveMonth.count) {
      mostActiveMonth = { label: formatMonthLabel(ym), count };
    }
  }

  const totalWeekActions = weekendActions + weekdayActions;
  const weekendActivityPct =
    totalWeekActions > 0 ? Math.round((weekendActions / totalWeekActions) * 100) : undefined;
  const weekdayActivityPct =
    weekendActivityPct !== undefined ? 100 - weekendActivityPct : undefined;

  const topMessageReactions = Array.from(messageReactionsMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([emoji, count]) => ({ emoji, count }));

  const topConversationsList = toRankedList(conversations, 50, conversationsTs, messagesCount);
  const topConvName = topConversationsList[0]?.label;
  const topConvSplit = topConvName ? threadSplitMap.get(topConvName) : undefined;
  const mostMessagedDetail =
    topConvName && topConversationsList[0] && topConvSplit
      ? {
          name: topConvName,
          total: topConversationsList[0].count,
          sent: topConvSplit.sent,
          received: topConvSplit.received,
        }
      : undefined;

  const sortedFollowersDesc = Array.from(followersSet)
    .map((u) => {
      const ts = followerTimestamps.get(u) ?? 0;
      return {
        username: u,
        ts,
        followedAt: ts > 0 ? formatUnixDate(ts) : undefined,
      };
    })
    .sort((a, b) => b.ts - a.ts);

  const newestFollowers = sortedFollowersDesc;
  const oldestFollowers = [...sortedFollowersDesc].reverse();
  const newestFollowingList = Array.from(followingSet)
    .map((u) => {
      const ts = followingTimestamps.get(u) ?? 0;
      return {
        username: u,
        ts,
        followedAt: ts > 0 ? formatUnixDate(ts) : undefined,
      };
    })
    .sort((a, b) => b.ts - a.ts);

  const recentComments = recentCommentsRaw
    .sort((a, b) => b.ts - a.ts)
    .map((c) => ({
      target: c.target,
      text: c.text,
      date: formatUnixDate(c.ts),
    }));

  const baseData: Omit<WrappedReportData, "persona"> = {
    mode: "export",
    username,
    fullName: fullName || undefined,
    avatarUrl,
    followersCount: followersSet.size,
    followingCount: followingSet.size,
    mutualsCount,
    notFollowingBack,
    notFollowingBackDetails,
    fans,
    likesCount,
    savedCount,
    commentsCount,
    messagesCount,
    searchesCount,
    storyInteractionsCount,
    topLikedCreators: toRankedList(likedCreators, 50, likedCreatorsTs, likesCount),
    topSavedCreators: toRankedList(savedCreators, 50, savedCreatorsTs, savedCount),
    topCommentedCreators: toRankedList(commentedCreators, 50, commentedCreatorsTs, commentsCount),
    topConversations: topConversationsList,
    topSearches: toRankedList(searches, 50, searchesTs, searchesCount),
    activityByMonth,
    savedByMonth,
    activityByHour: activityHourCounts,
    messagesByHour: messageHourCounts,
    weekendActivityPct,
    weekdayActivityPct,
    mostActiveDay,
    mostActiveMonth,
    topMessageReactions: topMessageReactions.length > 0 ? topMessageReactions : undefined,
    totalMessageReactions: totalMessageReactions > 0 ? totalMessageReactions : undefined,
    mostMessagedDetail,
    newestFollowers: newestFollowers.length > 0 ? newestFollowers : undefined,
    oldestFollowers: oldestFollowers.length > 0 ? oldestFollowers : undefined,
    newestFollowingList: newestFollowingList.length > 0 ? newestFollowingList : undefined,
    keywordSearches: Array.from(keywordSearchesSet).slice(0, 20),
    recentComments: recentComments.length > 0 ? recentComments : undefined,
    filesScanned: allCount,
    filesParsed: dataEntries.length,
    mediaSkipped,
    earliestYear,
    latestYear:
      targetYear &&
      likesCount + savedCount + commentsCount + messagesCount + searchesCount > 0
        ? targetYear
        : latestYear,
    newestFollower: newestFollower?.handle,
    newestFollowing: newestFollowing?.handle,
    postLikesCount,
    commentLikesCount,
    conversationsCount: conversationThreads.size,
    messagesSent,
    messagesReceived,
    accountSearchesCount,
    keywordSearchesCount,
    loginActivityCount,
    latestLoginDate: latestLoginTs ? formatUnixDate(latestLoginTs) : undefined,
    adsTopicsCount,
    adClicksCount,
    contentPostsCount,
    contentReelsCount,
    contentStoriesCount,
    storyBreakdown: {
      likes: storyLikes,
      polls: storyPolls,
      sliders: storySliders,
      questions: storyQuestions,
      reactions: storyReactions,
      other: storyOther,
    },
  };

  onProgress?.({ percent: 100, stage: "Done!" });

  return {
    ...baseData,
    persona: computePersona(baseData),
  };
}

export interface ArchiveLimits {
  maxZipBytes: number;
  maxEntries: number;
  maxEntryDecompressedBytes: number;
  maxTotalDecompressedBytes: number;
}

export const DEFAULT_ARCHIVE_LIMITS: ArchiveLimits = {
  maxZipBytes: 10 * 1024 * 1024 * 1024, // 10 GB compressed archive limit
  maxEntries: 250_000,
  maxEntryDecompressedBytes: 1024 * 1024 * 1024, // 1 GB per activity file (all-time exports)
  maxTotalDecompressedBytes: 4 * 1024 * 1024 * 1024, // 4 GB total processed text
};

export interface ParseArchiveOptions {
  limits?: Partial<ArchiveLimits>;
  signal?: AbortSignal;
}

async function readZipEntryTextBounded(
  entry: FileEntry,
  limits: ArchiveLimits,
  getTotalBytes: () => number,
  addTotalBytes: (delta: number) => void,
  signal?: AbortSignal
): Promise<string> {
  if (signal?.aborted) {
    throw new DOMException("Archive parsing cancelled.", "AbortError");
  }
  if (entry.encrypted) {
    throw new Error(
      `Encrypted ZIP entry "${entry.filename}" is not supported. Please export an unencrypted Instagram archive.`
    );
  }
  if (entry.uncompressedSize > limits.maxEntryDecompressedBytes) {
    throw new Error(
      `File "${entry.filename}" exceeds the ${Math.round(
        limits.maxEntryDecompressedBytes / (1024 * 1024)
      )} MB per-file safety limit.`
    );
  }
  if (!entry.getData) {
    throw new Error(`Cannot read ZIP entry "${entry.filename}".`);
  }

  let entryBytes = 0;
  const chunks: Uint8Array[] = [];

  const writable = new WritableStream<Uint8Array>({
    write(chunk) {
      if (signal?.aborted) {
        throw new DOMException("Archive parsing cancelled.", "AbortError");
      }
      entryBytes += chunk.byteLength;
      if (entryBytes > limits.maxEntryDecompressedBytes) {
        throw new Error(
          `File "${entry.filename}" exceeded the ${Math.round(
            limits.maxEntryDecompressedBytes / (1024 * 1024)
          )} MB safety limit during extraction.`
        );
      }
      if (getTotalBytes() + chunk.byteLength > limits.maxTotalDecompressedBytes) {
        throw new Error(
          `Decompressed activity data exceeded the ${Math.round(
            limits.maxTotalDecompressedBytes / (1024 * 1024)
          )} MB safety limit.`
        );
      }
      addTotalBytes(chunk.byteLength);
      chunks.push(chunk);
    },
  });

  await entry.getData(writable, { signal });

  const merged = new Uint8Array(entryBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(merged);
}

export async function parseInstagramZip(
  file: Blob,
  onProgress?: (progress: ZipParseProgress) => void,
  yearFilter?: string,
  options?: ParseArchiveOptions
): Promise<WrappedReportData> {
  const limits: ArchiveLimits = {
    ...DEFAULT_ARCHIVE_LIMITS,
    ...options?.limits,
  };
  const signal = options?.signal;

  if (signal?.aborted) {
    throw new DOMException("Archive parsing cancelled.", "AbortError");
  }
  if (file.size > limits.maxZipBytes) {
    throw new Error(
      `Archive size exceeds the ${Math.round(
        limits.maxZipBytes / (1024 * 1024 * 1024)
      )} GB safety limit.`
    );
  }

  onProgress?.({ percent: 3, stage: "Scanning archive directory..." });
  const zipReader = new ZipReader(new BlobReader(file), {
    useWebWorkers: false,
  });

  try {
    const entries = await zipReader.getEntries();
    if (signal?.aborted) {
      throw new DOMException("Archive parsing cancelled.", "AbortError");
    }

    const allEntries = entries.filter(
      (entry): entry is FileEntry => !entry.directory
    );
    if (allEntries.length > limits.maxEntries) {
      throw new Error(
        `Archive contains too many files (${allEntries.length.toLocaleString()}). Maximum supported is ${limits.maxEntries.toLocaleString()}.`
      );
    }

    const encryptedEntry = allEntries.find((e) => e.encrypted);
    if (encryptedEntry) {
      throw new Error(
        "This ZIP archive is password-protected or encrypted, which is not supported."
      );
    }

    // Deduplicate identical paths if a split/merged export includes duplicates
    const seenPaths = new Set<string>();
    const relevantEntries: FileEntry[] = [];
    for (const entry of allEntries) {
      const lower = entry.filename.toLowerCase();
      if (
        !isMediaFile(lower) &&
        (lower.endsWith(".json") || lower.endsWith(".html"))
      ) {
        const normalized = lower.replace(/^\.?\//, "");
        if (!seenPaths.has(normalized)) {
          seenPaths.add(normalized);
          relevantEntries.push(entry);
        }
      }
    }

    let totalDecompressedBytes = 0;
    const dataEntries: RawDataEntry[] = relevantEntries.map((entry) => ({
      name: entry.filename,
      readText: () =>
        readZipEntryTextBounded(
          entry,
          limits,
          () => totalDecompressedBytes,
          (delta) => {
            totalDecompressedBytes += delta;
          },
          signal
        ),
    }));

    const profileImgEntry = allEntries.find(
      (entry) =>
        entry.filename.toLowerCase().includes("media/profile/") &&
        /\.(jpg|jpeg|png|webp)$/i.test(entry.filename) &&
        entry.uncompressedSize <= 15 * 1024 * 1024
    );
    let avatarUrl: string | undefined;
    if (profileImgEntry?.getData && typeof document !== "undefined") {
      try {
        const blob = await profileImgEntry.getData(new BlobWriter(), { signal });
        avatarUrl = await blobToSmallAvatarDataUrl(blob);
      } catch {
        avatarUrl = undefined;
      }
    }

    onProgress?.({
      percent: 8,
      stage: `Found ${dataEntries.length.toLocaleString()} activity files (skipped ${(
        allEntries.length - dataEntries.length
      ).toLocaleString()} media files)`,
      processedFiles: 0,
      totalFiles: dataEntries.length,
    });

    return await processDataEntries(
      allEntries.length,
      dataEntries,
      onProgress,
      avatarUrl,
      yearFilter,
      signal
    );
  } finally {
    await zipReader.close().catch(() => {});
  }
}

export async function parseInstagramFileList(
  files: FileList | File[],
  onProgress?: (progress: ZipParseProgress) => void,
  yearFilter?: string
): Promise<WrappedReportData> {
  const list = Array.from(files);
  const dataEntries: RawDataEntry[] = list
    .filter((f) => {
      const path = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
      const lower = path.toLowerCase();
      return !isMediaFile(lower) && (lower.endsWith(".json") || lower.endsWith(".html"));
    })
    .map((f) => ({
      name: (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name,
      readText: () => f.text(),
    }));

  const profileImgFile = list.find((f) => {
    const path = ((f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name).toLowerCase();
    return path.includes("media/profile/") && /\.(jpg|jpeg|png|webp)$/i.test(path);
  });
  let avatarUrl: string | undefined;
  if (profileImgFile) {
    try {
      avatarUrl = await blobToSmallAvatarDataUrl(profileImgFile);
    } catch {
      avatarUrl = undefined;
    }
  }

  return processDataEntries(list.length, dataEntries, onProgress, avatarUrl, yearFilter);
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
      "arjun.visuals",
      "porsche",
      "f1",
      "leica_camera",
    ],
    fans: ["priya.k", "lucas_m", "tara.frames"],
    likesCount: 8420,
    savedCount: 1294,
    commentsCount: 312,
    messagesCount: 4890,
    searchesCount: 640,
    storyInteractionsCount: 418,
    topLikedCreators: [
      { label: "@arjun.visuals", count: 214 },
      { label: "@natgeo", count: 189 },
      { label: "@sam.kolder", count: 142 },
      { label: "@pete.mckinnon", count: 118 },
      { label: "@streetwear.archive", count: 95 },
    ],
    topSavedCreators: [
      { label: "@tokyo.frames", count: 84 },
      { label: "@architecturaldigest", count: 67 },
      { label: "@pasta.grammar", count: 52 },
      { label: "@minimal.spaces", count: 41 },
    ],
    topCommentedCreators: [
      { label: "@sam.kolder", count: 29 },
      { label: "@maya.lin", count: 24 },
      { label: "@jordan.creates", count: 19 },
    ],
    topConversations: [
      { label: "Late Night Crew", count: 1840 },
      { label: "Maya Lin", count: 980 },
      { label: "Rohan & Kabir", count: 615 },
      { label: "Jordan Patel", count: 412 },
    ],
    topSearches: [
      { label: "sunset viewpoints", count: 28 },
      { label: "kyoto cafes", count: 19 },
      { label: "35mm film presets", count: 15 },
      { label: "weekend roadtrips", count: 12 },
    ],
    filesScanned: 180,
    filesParsed: 42,
    mediaSkipped: 138,
    earliestYear: 2026,
    latestYear: 2026,
    postLikesCount: 8100,
    commentLikesCount: 320,
    conversationsCount: 48,
    messagesSent: 2150,
    messagesReceived: 2740,
    accountSearchesCount: 240,
    keywordSearchesCount: 400,
    loginActivityCount: 12,
    adsTopicsCount: 18,
    adClicksCount: 5,
    contentPostsCount: 34,
    contentReelsCount: 19,
    contentStoriesCount: 142,
    storyBreakdown: {
      likes: 210,
      polls: 124,
      sliders: 42,
      questions: 18,
      reactions: 24,
      other: 0,
    },
    activityByMonth: [
      { label: "Jan 2026", count: 620 },
      { label: "Feb 2026", count: 540 },
      { label: "Mar 2026", count: 780 },
      { label: "Apr 2026", count: 690 },
      { label: "May 2026", count: 910 },
      { label: "Jun 2026", count: 1120 },
      { label: "Jul 2026", count: 860 },
      { label: "Aug 2026", count: 990 },
      { label: "Sep 2026", count: 740 },
      { label: "Oct 2026", count: 1050 },
      { label: "Nov 2026", count: 1280 },
      { label: "Dec 2026", count: 940 },
    ],
    savedByMonth: [
      { label: "Jan 2026", count: 64 },
      { label: "Feb 2026", count: 88 },
      { label: "Mar 2026", count: 112 },
      { label: "Apr 2026", count: 95 },
      { label: "May 2026", count: 130 },
      { label: "Jun 2026", count: 146 },
      { label: "Jul 2026", count: 104 },
      { label: "Aug 2026", count: 118 },
      { label: "Sep 2026", count: 92 },
      { label: "Oct 2026", count: 124 },
      { label: "Nov 2026", count: 139 },
      { label: "Dec 2026", count: 82 },
    ],
    activityByHour: [
      120, 65, 30, 15, 10, 18, 45, 110, 220, 310, 390, 420, 480, 510, 460, 440,
      520, 590, 680, 740, 820, 910, 980, 540,
    ],
    messagesByHour: [
      85, 42, 18, 6, 4, 8, 15, 45, 95, 140, 190, 210, 240, 260, 220, 215, 270,
      310, 380, 420, 490, 560, 610, 340,
    ],
    weekendActivityPct: 31,
    weekdayActivityPct: 69,
    mostActiveDay: { date: "Nov 18, 2026", count: 248 },
    mostActiveMonth: { label: "Nov 2026", count: 1280 },
    topMessageReactions: [
      { emoji: "😂", count: 412 },
      { emoji: "❤️", count: 289 },
      { emoji: "🔥", count: 146 },
      { emoji: "😮", count: 74 },
      { emoji: "🙌", count: 52 },
    ],
    totalMessageReactions: 973,
    mostMessagedDetail: {
      name: "Late Night Crew",
      total: 1840,
      sent: 890,
      received: 950,
    },
    keywordSearches: ["sunset viewpoints", "kyoto cafes", "35mm film presets", "weekend roadtrips"],
    recentComments: [
      { target: "sam.kolder", text: "That transition is unreal", date: "Dec 12, 2026" },
      { target: "maya.lin", text: "Need to visit this spot", date: "Dec 8, 2026" },
      { target: "jordan.creates", text: "Color grading is so clean", date: "Nov 29, 2026" },
    ],
  };

  return {
    ...baseData,
    persona: computePersona(baseData),
  };
}
