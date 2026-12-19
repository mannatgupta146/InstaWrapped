import { fetchWithTimeout } from "../client";
import { parseHtmlProfile, parseProfileJson } from "../normalizer";
import type { InstagramProvider, ProviderResult } from "./types";

const BROWSER_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const publicMetadataProvider: InstagramProvider = {
  name: "public_metadata",
  async fetchProfile(username: string): Promise<ProviderResult> {
    const apiRes = await fetchWithTimeout(
      `https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(
        username
      )}`,
      8000,
      {
        headers: {
          "User-Agent": BROWSER_UA,
          Accept: "*/*",
          "Accept-Language": "en-US,en;q=0.9",
          "X-IG-App-ID": "936619743392459",
          Referer: `https://www.instagram.com/${encodeURIComponent(username)}/`,
        },
        cache: "no-store",
      }
    );

    if (apiRes.ok) {
      const json = await apiRes.json();
      try {
        const data = parseProfileJson(json, username, "Instagram Public");
        return { ok: true, status: 200, data };
      } catch {
        // Fall through to HTML check
      }
    }

    if (apiRes.status === 429) {
      return {
        ok: false,
        status: 429,
        code: "RATE_LIMITED",
        detail: "Instagram rate-limited web_profile_info",
      };
    }

    const pageRes = await fetchWithTimeout(
      `https://www.instagram.com/${encodeURIComponent(username)}/`,
      8000,
      {
        headers: {
          "User-Agent": BROWSER_UA,
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": "en-US,en;q=0.9",
        },
        cache: "no-store",
      }
    );

    if (pageRes.status === 429) {
      return {
        ok: false,
        status: 429,
        code: "RATE_LIMITED",
        detail: "Instagram rate-limited public profile page",
      };
    }

    if (pageRes.ok) {
      const html = await pageRes.text();
      if (
        /Sorry, this page isn&#39;t available|Page Not Found/i.test(html)
      ) {
        return {
          ok: false,
          status: 404,
          code: "NOT_FOUND",
          detail: "Account confirmed not found",
        };
      }
      try {
        const data = parseHtmlProfile(html, username, "Instagram Public");
        return { ok: true, status: 200, data };
      } catch {
        return {
          ok: false,
          status: 503,
          code: "BLOCKED",
          detail: "Instagram served a login gate without public metadata",
        };
      }
    }

    if (pageRes.status === 404) {
      return {
        ok: false,
        status: 404,
        code: "NOT_FOUND",
        detail: "Instagram returned 404 on public page",
      };
    }

    return {
      ok: false,
      status: 503,
      code: "BLOCKED",
      detail: `Instagram returned HTTP ${apiRes.status} / ${pageRes.status}`,
    };
  },
};
