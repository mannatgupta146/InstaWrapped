import type { PublicProfileData } from "@/types";

interface CacheEntry {
  data: PublicProfileData;
  expiresAt: number;
}

const CACHE_TTL_MS = 5 * 60 * 1000;
const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX_REQUESTS = 15;

const profileCache = new Map<string, CacheEntry>();
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const inFlightLookups = new Map<string, Promise<PublicProfileData | null>>();

export function getInFlightLookup(
  username: string
): Promise<PublicProfileData | null> | undefined {
  return inFlightLookups.get(username.toLowerCase());
}

export function setInFlightLookup(
  username: string,
  promise: Promise<PublicProfileData | null>
): void {
  const key = username.toLowerCase();
  inFlightLookups.set(key, promise);
  promise.finally(() => {
    if (inFlightLookups.get(key) === promise) {
      inFlightLookups.delete(key);
    }
  });
}

export function getCachedProfile(username: string): PublicProfileData | null {
  const key = username.toLowerCase();
  const entry = profileCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    profileCache.delete(key);
    return null;
  }
  return entry.data;
}

export function setCachedProfile(
  username: string,
  data: PublicProfileData
): void {
  profileCache.set(username.toLowerCase(), {
    data,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

export function checkRateLimit(clientKey: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(clientKey);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(clientKey, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (bucket.count >= RATE_MAX_REQUESTS) {
    return false;
  }
  bucket.count += 1;
  return true;
}
