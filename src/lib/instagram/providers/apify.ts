import type { PostSummary } from "@/types";
import { formatUnixDate, safeNumber } from "../../formatters";
import { fetchWithTimeout } from "../client";
import type { InstagramProvider, ProviderResult } from "./types";

interface ApifyLatestPost {
  timestamp?: string;
  type?: string;
  likesCount?: number;
  commentsCount?: number;
  caption?: string;
  displayUrl?: string;
  url?: string;
}

interface ApifyProfileItem {
  username?: string;
  fullName?: string;
  biography?: string;
  externalUrl?: string;
  profilePicUrl?: string;
  profilePicUrlHD?: string;
  followersCount?: number;
  followsCount?: number;
  postsCount?: number;
  private?: boolean;
  isPrivate?: boolean;
  verified?: boolean;
  isVerified?: boolean;
  businessCategoryName?: string | null;
  latestPosts?: ApifyLatestPost[];
  error?: string;
  errorDescription?: string;
}

function mapApifyPosts(posts: ApifyLatestPost[] | undefined): PostSummary[] {
  if (!Array.isArray(posts)) return [];
  const mapped: PostSummary[] = [];
  for (const p of posts) {
    const ms = p.timestamp ? Date.parse(p.timestamp) : NaN;
    if (!Number.isFinite(ms)) continue;
    const ts = Math.floor(ms / 1000);
    const rawType = String(p.type ?? "").toLowerCase();
    const type: PostSummary["type"] = rawType.includes("video")
      ? "Video"
      : rawType.includes("sidecar")
        ? "Carousel"
        : rawType.includes("image")
          ? "Photo"
          : "Post";
    mapped.push({
      date: formatUnixDate(ts),
      ts,
      type,
      likes: safeNumber(p.likesCount),
      comments: safeNumber(p.commentsCount),
      caption: String(p.caption ?? ""),
      thumbnailUrl:
        typeof p.displayUrl === "string" && /^https?:\/\//i.test(p.displayUrl)
          ? p.displayUrl
          : undefined,
      postUrl:
        typeof p.url === "string" && /^https?:\/\//i.test(p.url)
          ? p.url
          : undefined,
    });
  }
  return mapped.sort((a, b) => b.ts - a.ts);
}

/**
 * Server-side Apify `apify/instagram-profile-scraper` provider.
 * Activated when APIFY_TOKEN is configured in `.env.local`.
 */
export const apifyProvider: InstagramProvider = {
  name: "apify_instagram_profile",
  async fetchProfile(username: string): Promise<ProviderResult> {
    const token = process.env.APIFY_TOKEN;
    if (!token) {
      return {
        ok: false,
        status: 503,
        code: "UNSUPPORTED",
        detail: "Apify token not configured",
      };
    }

    const url = `https://api.apify.com/v2/acts/apify~instagram-profile-scraper/run-sync-get-dataset-items?token=${encodeURIComponent(
      token
    )}&timeout=25`;

    const res = await fetchWithTimeout(url, 28000, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usernames: [username] }),
      cache: "no-store",
    });

    if (res.status === 429) {
      return { ok: false, status: 429, code: "RATE_LIMITED" };
    }
    if (!res.ok) {
      return {
        ok: false,
        status: 502,
        code: "UPSTREAM_ERROR",
        detail: `Apify HTTP ${res.status}`,
      };
    }

    const items = (await res.json()) as ApifyProfileItem[];
    const item = Array.isArray(items) ? items[0] : undefined;

    if (!item || item.error === "not_found") {
      return {
        ok: false,
        status: 404,
        code: "NOT_FOUND",
        detail: item?.errorDescription ?? "Profile not found on Apify",
      };
    }

    if (!item.username) {
      return {
        ok: false,
        status: 502,
        code: "UPSTREAM_ERROR",
        detail: item.errorDescription ?? "Apify returned empty profile",
      };
    }

    const postsAnalyzed = mapApifyPosts(item.latestPosts);
    const externalUrlRaw = String(item.externalUrl ?? "");
    const externalUrl = /^https?:\/\//i.test(externalUrlRaw)
      ? externalUrlRaw
      : "";

    return {
      ok: true,
      status: 200,
      data: {
        username: item.username,
        fullName: String(item.fullName ?? ""),
        bio: String(item.biography ?? ""),
        isPrivate:
          typeof item.private === "boolean"
            ? item.private
            : typeof item.isPrivate === "boolean"
              ? item.isPrivate
              : null,
        isVerified: Boolean(item.verified ?? item.isVerified),
        followers:
          typeof item.followersCount === "number" ? item.followersCount : null,
        following:
          typeof item.followsCount === "number" ? item.followsCount : null,
        posts: typeof item.postsCount === "number" ? item.postsCount : null,
        externalUrl,
        category: String(item.businessCategoryName ?? ""),
        profilePicUrl:
          typeof (item.profilePicUrlHD || item.profilePicUrl) === "string" &&
          /^https?:\/\//i.test(String(item.profilePicUrlHD || item.profilePicUrl))
            ? String(item.profilePicUrlHD || item.profilePicUrl)
            : undefined,
        source: "Apify Instagram Scraper",
        basicOnly: postsAnalyzed.length === 0,
        postsAnalyzed,
      },
    };
  },
};
