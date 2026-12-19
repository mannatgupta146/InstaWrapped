import { fetchWithTimeout } from "../client";
import { parseProfileJson } from "../normalizer";
import type { InstagramProvider, ProviderResult } from "./types";

/**
 * Optional server-side third-party RapidAPI provider.
 * Activated only when RAPIDAPI_KEY is configured in environment variables.
 */
export const thirdPartyProvider: InstagramProvider = {
  name: "third_party_api",
  async fetchProfile(username: string): Promise<ProviderResult> {
    const apiKey = process.env.RAPIDAPI_KEY;
    const apiHost =
      process.env.RAPIDAPI_HOST ?? "instagram-scraper-api2.p.rapidapi.com";
    if (!apiKey) {
      return {
        ok: false,
        status: 503,
        code: "UNSUPPORTED",
        detail: "Third-party API key not configured",
      };
    }

    const url = `https://${apiHost}/v1/info?username_or_id_or_url=${encodeURIComponent(
      username
    )}`;
    const res = await fetchWithTimeout(url, 8000, {
      headers: {
        "x-rapidapi-key": apiKey,
        "x-rapidapi-host": apiHost,
      },
    });

    if (res.status === 404) {
      return { ok: false, status: 404, code: "NOT_FOUND" };
    }
    if (res.status === 429) {
      return { ok: false, status: 429, code: "RATE_LIMITED" };
    }
    if (!res.ok) {
      return {
        ok: false,
        status: 502,
        code: "UPSTREAM_ERROR",
        detail: `Third-party HTTP ${res.status}`,
      };
    }

    const json = await res.json();
    try {
      const data = parseProfileJson(json, username, "Third-Party API");
      return { ok: true, status: 200, data };
    } catch {
      return {
        ok: false,
        status: 502,
        code: "UPSTREAM_ERROR",
        detail: "Unrecognized third-party payload",
      };
    }
  },
};
