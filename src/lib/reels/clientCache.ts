import type { VideoDesignId } from "@/lib/export/mediaExport";
import type { CommunityReel } from "@/lib/reels/types";

export type ReelsFilterKey = VideoDesignId | "all";

export interface ReelsCacheEntry {
  items: CommunityReel[];
  totalCount: number;
  hasMore: boolean;
  nextOffset: number | null;
  fetchedAt: number;
}

const CACHE_TTL_MS = 15_000;
const reelsFeedCache = new Map<ReelsFilterKey, ReelsCacheEntry>();

let lastFilter: ReelsFilterKey = "all";
let lastActiveIndex = 0;

export function getReelsCacheEntry(filter: ReelsFilterKey): ReelsCacheEntry | null {
  return reelsFeedCache.get(filter) ?? null;
}

export function isReelsCacheStale(entry: ReelsCacheEntry): boolean {
  return Date.now() - entry.fetchedAt > CACHE_TTL_MS;
}

export function setReelsCacheEntry(
  filter: ReelsFilterKey,
  entry: Omit<ReelsCacheEntry, "fetchedAt">
): void {
  reelsFeedCache.set(filter, { ...entry, fetchedAt: Date.now() });
}

export function getLastReelsViewState(): {
  filter: ReelsFilterKey;
  activeIndex: number;
} {
  return { filter: lastFilter, activeIndex: lastActiveIndex };
}

export function setLastReelsViewState(
  filter: ReelsFilterKey,
  activeIndex: number
): void {
  lastFilter = filter;
  lastActiveIndex = activeIndex;
}

export function invalidateReelsClientCache(): void {
  reelsFeedCache.clear();
}
