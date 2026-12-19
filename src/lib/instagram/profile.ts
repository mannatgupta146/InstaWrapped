import type { PublicProfileData } from "@/types";
import { normalizeUsername } from "../formatters";
import { fetchWithTimeout } from "./client";
import { parseHtmlProfile, parseProfileJson } from "./normalizer";

export { parseHtmlProfile, parseProfileJson };

/**
 * Client-side lookup helper that calls `/api/profile` (server-side provider
 * engine) and distinguishes 400, 404, 429, and 502/503 responses with clean,
 * non-technical user messages.
 */
export async function lookupPublicProfile(
  rawUsername: string,
  onStatus?: (msg: string) => void
): Promise<PublicProfileData> {
  const username = normalizeUsername(rawUsername);
  if (!username) {
    throw new Error("Please enter a valid Instagram username.");
  }

  onStatus?.(`Looking up @${username}...`);

  const res = await fetchWithTimeout(
    `/api/profile?username=${encodeURIComponent(username)}`,
    32000
  );

  if (res.ok) {
    return (await res.json()) as PublicProfileData;
  }

  if (res.status === 400) {
    throw new Error("Please enter a valid Instagram username.");
  }
  if (res.status === 404) {
    throw new Error(`No Instagram account was found for @${username}.`);
  }
  if (res.status === 429) {
    throw new Error(
      "Too many lookups right now. Please wait a moment and try again."
    );
  }

  throw new Error(
    "Instagram blocked the public lookup right now. Upload your Instagram export ZIP for your full Wrapped."
  );
}
