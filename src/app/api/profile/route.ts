import { NextRequest, NextResponse } from "next/server";
import { normalizeUsername } from "@/lib/formatters";
import {
  checkRateLimit,
  getCachedProfile,
  getInFlightLookup,
  setCachedProfile,
  setInFlightLookup,
} from "@/lib/instagram/cache";
import { apifyProvider } from "@/lib/instagram/providers/apify";
import { metaGraphProvider } from "@/lib/instagram/providers/meta";
import { publicMetadataProvider } from "@/lib/instagram/providers/publicMetadata";
import { thirdPartyProvider } from "@/lib/instagram/providers/thirdParty";
import type { ProviderAttempt } from "@/lib/instagram/providers/types";
import { isValidInstagramUsername } from "@/lib/validation/schemas";

const PROVIDERS = [
  metaGraphProvider,
  apifyProvider,
  thirdPartyProvider,
  publicMetadataProvider,
];

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("username") ?? "";
  const username = normalizeUsername(raw);

  if (!username || !isValidInstagramUsername(username)) {
    return NextResponse.json(
      { code: "INVALID_USERNAME", error: "Valid Instagram username is required" },
      { status: 400 }
    );
  }

  const clientKey =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkRateLimit(clientKey)) {
    return NextResponse.json(
      { code: "RATE_LIMITED", error: "Rate limit exceeded" },
      { status: 429 }
    );
  }

  const cached = getCachedProfile(username);
  if (cached) {
    return NextResponse.json(cached, { status: 200 });
  }

  const existing = getInFlightLookup(username);
  if (existing) {
    const shared = await existing;
    if (shared) {
      return NextResponse.json(shared, { status: 200 });
    }
  }

  let resolveInFlight!: (val: ReturnType<typeof getCachedProfile>) => void;
  const inFlightPromise = new Promise<ReturnType<typeof getCachedProfile>>(
    (resolve) => {
      resolveInFlight = resolve;
    }
  );
  setInFlightLookup(username, inFlightPromise);

  const attempts: ProviderAttempt[] = [];
  let confirmedNotFound = false;
  let rateLimited = false;

  for (const provider of PROVIDERS) {
    const start = Date.now();
    try {
      const result = await provider.fetchProfile(username);
      const latencyMs = Date.now() - start;
      attempts.push({
        provider: provider.name,
        ok: result.ok,
        status: result.status,
        code: result.code,
        latencyMs,
        detail: result.detail,
      });

      if (result.ok && result.data) {
        setCachedProfile(username, result.data);
        resolveInFlight(result.data);
        if (process.env.NODE_ENV !== "production") {
          console.info("[api/profile] success", { username, attempts });
        }
        return NextResponse.json(result.data, { status: 200 });
      }

      if (result.code === "NOT_FOUND") confirmedNotFound = true;
      if (result.code === "RATE_LIMITED") rateLimited = true;
    } catch (err) {
      attempts.push({
        provider: provider.name,
        ok: false,
        status: 502,
        code: "UPSTREAM_ERROR",
        latencyMs: Date.now() - start,
        detail: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }

  resolveInFlight(null);

  if (process.env.NODE_ENV !== "production") {
    console.warn("[api/profile] all providers failed", { username, attempts });
  }

  if (confirmedNotFound) {
    return NextResponse.json(
      { code: "NOT_FOUND", error: "Instagram account not found" },
      { status: 404 }
    );
  }

  if (rateLimited) {
    return NextResponse.json(
      { code: "RATE_LIMITED", error: "Instagram rate limit exceeded" },
      { status: 429 }
    );
  }

  return NextResponse.json(
    {
      code: "UNAVAILABLE",
      error: "Profile lookup temporarily unavailable",
    },
    { status: 503 }
  );
}
