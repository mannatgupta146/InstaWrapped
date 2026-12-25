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

const CACHE_TTL_MS = 60_000; // 60s client SWR window
const USERNAME_CHECK_TTL_MS = 120_000; // 2m client cache for publish status
const STORAGE_CACHE_KEY = "instawrapped_reels_cache_v1";
const STORAGE_VIEW_KEY = "instawrapped_reels_view_v1";
const STORAGE_USER_CHECK_KEY = "instawrapped_reels_user_check_v1";
const STORAGE_DIRTY_UNTIL_KEY = "instawrapped_reels_dirty_until_v1";

const reelsFeedCache = new Map<ReelsFilterKey, ReelsCacheEntry>();
const inFlightFeedRequests = new Map<
  string,
  Promise<{
    items: CommunityReel[];
    totalCount: number;
    hasMore: boolean;
    nextOffset: number | null;
  }>
>();

const usernameCheckCache = new Map<string, { exists: boolean; fetchedAt: number }>();
const inFlightUsernameChecks = new Map<string, Promise<boolean>>();

let lastFilter: ReelsFilterKey = "all";
let lastActiveIndex = 0;
let hydratedFromStorage = false;
let cdnBypassUntil = 0;

function hydrateFromSessionStorage(): void {
  if (hydratedFromStorage || typeof window === "undefined") return;
  hydratedFromStorage = true;
  try {
    const rawCache = window.sessionStorage.getItem(STORAGE_CACHE_KEY);
    if (rawCache) {
      const parsed = JSON.parse(rawCache) as Record<string, ReelsCacheEntry>;
      for (const [key, val] of Object.entries(parsed)) {
        if (val && Array.isArray(val.items)) {
          reelsFeedCache.set(key as ReelsFilterKey, val);
        }
      }
    }
    const rawView = window.sessionStorage.getItem(STORAGE_VIEW_KEY);
    if (rawView) {
      const parsedView = JSON.parse(rawView) as {
        filter?: ReelsFilterKey;
        activeIndex?: number;
      };
      if (parsedView.filter) lastFilter = parsedView.filter;
      if (typeof parsedView.activeIndex === "number") {
        lastActiveIndex = Math.max(0, parsedView.activeIndex);
      }
    }
    const rawChecks = window.sessionStorage.getItem(STORAGE_USER_CHECK_KEY);
    if (rawChecks) {
      const parsedChecks = JSON.parse(rawChecks) as Record<
        string,
        { exists: boolean; fetchedAt: number }
      >;
      for (const [k, v] of Object.entries(parsedChecks)) {
        if (v && typeof v.exists === "boolean" && typeof v.fetchedAt === "number") {
          usernameCheckCache.set(k, v);
        }
      }
    }
    const rawDirty = window.sessionStorage.getItem(STORAGE_DIRTY_UNTIL_KEY);
    if (rawDirty) {
      const parsedDirty = Number(rawDirty);
      if (Number.isFinite(parsedDirty)) cdnBypassUntil = parsedDirty;
    }
  } catch {
    // Ignore storage read errors in restricted contexts
  }
}

function persistCacheToSessionStorage(): void {
  if (typeof window === "undefined") return;
  try {
    const obj: Record<string, ReelsCacheEntry> = {};
    reelsFeedCache.forEach((val, key) => {
      obj[key] = val;
    });
    window.sessionStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify(obj));
  } catch {
    // Ignore quota or storage errors
  }
}

function persistUsernameChecks(): void {
  if (typeof window === "undefined") return;
  try {
    const obj: Record<string, { exists: boolean; fetchedAt: number }> = {};
    usernameCheckCache.forEach((val, key) => {
      obj[key] = val;
    });
    window.sessionStorage.setItem(STORAGE_USER_CHECK_KEY, JSON.stringify(obj));
  } catch {
    // Ignore storage errors
  }
}

export function getReelsCacheEntry(filter: ReelsFilterKey): ReelsCacheEntry | null {
  hydrateFromSessionStorage();
  return reelsFeedCache.get(filter) ?? null;
}

export function isReelsCacheStale(entry: ReelsCacheEntry): boolean {
  return Date.now() - entry.fetchedAt > CACHE_TTL_MS;
}

export function setReelsCacheEntry(
  filter: ReelsFilterKey,
  entry: Omit<ReelsCacheEntry, "fetchedAt">
): void {
  hydrateFromSessionStorage();
  reelsFeedCache.set(filter, { ...entry, fetchedAt: Date.now() });
  persistCacheToSessionStorage();
}

export function fetchReelsFeedDeduped(
  filter: ReelsFilterKey,
  limit: number,
  offset: number
): Promise<{
  items: CommunityReel[];
  totalCount: number;
  hasMore: boolean;
  nextOffset: number | null;
}> {
  hydrateFromSessionStorage();
  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });
  if (filter !== "all") params.set("designId", filter);
  const queryKey = params.toString();

  const existing = inFlightFeedRequests.get(queryKey);
  if (existing) return existing;

  const bypassCdn = Date.now() < cdnBypassUntil;
  const fetchUrl = bypassCdn
    ? `/api/reels?${queryKey}&_t=${Date.now()}`
    : `/api/reels?${queryKey}`;

  const req = fetch(fetchUrl)
    .then((res) => res.json())
    .then(
      (data: {
        items?: CommunityReel[];
        totalCount?: number;
        hasMore?: boolean;
        nextOffset?: number | null;
      }) => ({
        items: Array.isArray(data.items) ? data.items : [],
        totalCount: typeof data.totalCount === "number" ? data.totalCount : 0,
        hasMore: Boolean(data.hasMore),
        nextOffset: typeof data.nextOffset === "number" ? data.nextOffset : null,
      })
    )
    .finally(() => {
      inFlightFeedRequests.delete(queryKey);
    });

  inFlightFeedRequests.set(queryKey, req);
  return req;
}

export function checkUsernamePublishedCached(username: string): Promise<boolean> {
  const normalized = username.trim().replace(/^@+/, "").toLowerCase();
  if (!normalized) return Promise.resolve(false);

  hydrateFromSessionStorage();
  const cached = usernameCheckCache.get(normalized);
  if (cached && Date.now() - cached.fetchedAt < USERNAME_CHECK_TTL_MS) {
    return Promise.resolve(cached.exists);
  }

  const inflight = inFlightUsernameChecks.get(normalized);
  if (inflight) return inflight;

  const req = fetch(`/api/reels?checkUsername=${encodeURIComponent(normalized)}`)
    .then((res) => (res.ok ? res.json() : null))
    .then((json: { exists?: boolean } | null) => {
      const exists = Boolean(json?.exists);
      usernameCheckCache.set(normalized, { exists, fetchedAt: Date.now() });
      persistUsernameChecks();
      return exists;
    })
    .finally(() => {
      inFlightUsernameChecks.delete(normalized);
    });

  inFlightUsernameChecks.set(normalized, req);
  return req;
}

export function setUsernamePublishedCache(username: string, exists: boolean): void {
  const normalized = username.trim().replace(/^@+/, "").toLowerCase();
  if (!normalized) return;
  hydrateFromSessionStorage();
  usernameCheckCache.set(normalized, { exists, fetchedAt: Date.now() });
  persistUsernameChecks();
}

export function getLastReelsViewState(): {
  filter: ReelsFilterKey;
  activeIndex: number;
} {
  hydrateFromSessionStorage();
  return { filter: lastFilter, activeIndex: lastActiveIndex };
}

export function setLastReelsViewState(
  filter: ReelsFilterKey,
  activeIndex: number
): void {
  lastFilter = filter;
  lastActiveIndex = activeIndex;
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      STORAGE_VIEW_KEY,
      JSON.stringify({ filter, activeIndex })
    );
  } catch {
    // Ignore storage errors
  }
}

export function invalidateReelsClientCache(): void {
  reelsFeedCache.clear();
  usernameCheckCache.clear();
  cdnBypassUntil = Date.now() + 35_000;
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(STORAGE_CACHE_KEY);
    window.sessionStorage.removeItem(STORAGE_USER_CHECK_KEY);
    window.sessionStorage.setItem(
      STORAGE_DIRTY_UNTIL_KEY,
      String(cdnBypassUntil)
    );
  } catch {
    // Ignore storage errors
  }
}
