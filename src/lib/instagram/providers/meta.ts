import { fetchWithTimeout } from "../client";
import type { InstagramProvider, ProviderResult } from "./types";

/**
 * Official Meta Graph API Business Discovery provider.
 * Supports eligible Creator / Business accounts when IG_ACCESS_TOKEN and
 * IG_BUSINESS_ACCOUNT_ID are configured on the server.
 */
export const metaGraphProvider: InstagramProvider = {
  name: "meta_graph_api",
  async fetchProfile(username: string): Promise<ProviderResult> {
    const token = process.env.IG_ACCESS_TOKEN;
    const igAccountId = process.env.IG_BUSINESS_ACCOUNT_ID;
    if (!token || !igAccountId) {
      return {
        ok: false,
        status: 503,
        code: "UNSUPPORTED",
        detail: "Meta Graph API credentials not configured",
      };
    }

    const fields =
      "username,name,biography,followers_count,follows_count,media_count,website";
    const url = `https://graph.facebook.com/v21.0/${encodeURIComponent(
      igAccountId
    )}?fields=business_discovery.username(${encodeURIComponent(
      username
    )}){${fields}}&access_token=${encodeURIComponent(token)}`;

    const res = await fetchWithTimeout(url, 8000);
    if (res.status === 429) {
      return { ok: false, status: 429, code: "RATE_LIMITED" };
    }
    if (!res.ok) {
      return {
        ok: false,
        status: 502,
        code: "UNSUPPORTED",
        detail: `Graph API HTTP ${res.status}`,
      };
    }

    const json = (await res.json()) as {
      business_discovery?: {
        username?: string;
        name?: string;
        biography?: string;
        followers_count?: number;
        follows_count?: number;
        media_count?: number;
        website?: string;
      };
    };
    const bd = json.business_discovery;
    if (!bd?.username) {
      return {
        ok: false,
        status: 404,
        code: "UNSUPPORTED",
        detail: "Account not eligible for Business Discovery",
      };
    }

    return {
      ok: true,
      status: 200,
      data: {
        username: bd.username,
        fullName: bd.name ?? "",
        bio: bd.biography ?? "",
        isPrivate: false,
        isVerified: false,
        followers: bd.followers_count ?? null,
        following: bd.follows_count ?? null,
        posts: bd.media_count ?? null,
        externalUrl: bd.website ?? "",
        category: "",
        source: "Meta Graph API",
        basicOnly: true,
        postsAnalyzed: [],
      },
    };
  },
};
