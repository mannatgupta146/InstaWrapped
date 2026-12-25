import { NextResponse } from "next/server";
import { z } from "zod";
import type { CardRatio, VideoDesignId } from "@/lib/export/mediaExport";
import {
  DuplicateReelError,
  addCommunityReel,
  deleteCommunityReelByUsername,
  hasPublishedReelForUsername,
  listCommunityReels,
} from "@/lib/reels/store";
import type { RankedItem, WrappedReportData } from "@/types";

const VALID_DESIGNS = new Set<VideoDesignId>([
  "editorial",
  "captured",
  "mercury",
  "abyss",
  "velocity",
]);
const VALID_RATIOS = new Set<CardRatio>(["wide", "9:16", "4:5", "1:1"]);
const MAX_PAYLOAD_BYTES = 256 * 1024; // 256 KB
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const RATE_LIMIT_MAX_REQUESTS = 5;

const publishHits = new Map<string, number[]>();

const RankedItemSchema = z.object({
  label: z.string().min(1).max(80),
  count: z.number().finite().min(0).max(100_000_000),
});

const PostReelSchema = z.object({
  designId: z.enum(["editorial", "captured", "mercury", "abyss", "velocity"]).optional(),
  ratio: z.enum(["wide", "9:16", "4:5", "1:1"]).optional(),
  hideNamesInVideo: z.boolean().optional(),
  report: z.object({
    username: z.string().min(1).max(64).optional(),
    fullName: z.string().max(64).optional(),
    latestYear: z.number().int().min(2010).max(2030).optional(),
    filesParsed: z.number().finite().min(0).max(1_000_000).optional(),
    mediaSkipped: z.number().finite().min(0).max(1_000_000).optional(),
    followersCount: z.number().finite().min(0).max(100_000_000),
    followingCount: z.number().finite().min(0).max(100_000_000).optional(),
    mutualsCount: z.number().finite().min(0).max(100_000_000).optional(),
    notFollowingBack: z.array(z.string().max(64)).max(50).optional(),
    notFollowingBackCount: z.number().finite().min(0).max(100_000_000).optional(),
    fans: z.array(z.string().max(64)).max(50).optional(),
    fansCount: z.number().finite().min(0).max(100_000_000).optional(),
    likesCount: z.number().finite().min(0).max(100_000_000),
    postLikesCount: z.number().finite().min(0).max(100_000_000).optional(),
    commentLikesCount: z.number().finite().min(0).max(100_000_000).optional(),
    savedCount: z.number().finite().min(0).max(100_000_000).optional(),
    commentsCount: z.number().finite().min(0).max(100_000_000).optional(),
    storyInteractionsCount: z.number().finite().min(0).max(100_000_000).optional(),
    messagesCount: z.number().finite().min(0).max(100_000_000).optional(),
    messagesSent: z.number().finite().min(0).max(100_000_000).optional(),
    messagesReceived: z.number().finite().min(0).max(100_000_000).optional(),
    conversationsCount: z.number().finite().min(0).max(100_000_000).optional(),
    searchesCount: z.number().finite().min(0).max(100_000_000).optional(),
    accountSearchesCount: z.number().finite().min(0).max(100_000_000).optional(),
    keywordSearchesCount: z.number().finite().min(0).max(100_000_000).optional(),
    topLikedCreators: z.array(RankedItemSchema).max(15).optional(),
    topCommentedCreators: z.array(RankedItemSchema).max(15).optional(),
    topSavedCreators: z.array(RankedItemSchema).max(15).optional(),
    topConversations: z.array(RankedItemSchema).max(15).optional(),
    topSearches: z.array(RankedItemSchema).max(15).optional(),
    persona: z.object({
      title: z.string().min(1).max(80),
      emoji: z.string().max(16).optional(),
      description: z.string().max(260).optional(),
    }),
  }),
});

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const recent = (publishHits.get(ip) ?? []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS
  );
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((RATE_LIMIT_WINDOW_MS - (now - oldest)) / 1000)
    );
    publishHits.set(ip, recent);
    return { allowed: false, retryAfterSec };
  }
  recent.push(now);
  publishHits.set(ip, recent);
  return { allowed: true, retryAfterSec: 0 };
}

function cleanStr(val: unknown, maxLen: number, fallback = ""): string {
  if (typeof val !== "string") return fallback;
  return val.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, maxLen) || fallback;
}

function cleanCount(val: unknown): number {
  if (typeof val !== "number" || !Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(100_000_000, Math.round(val)));
}

function cleanRanked(val: unknown, maxItems = 15): RankedItem[] {
  if (!Array.isArray(val)) return [];
  const out: RankedItem[] = [];
  for (const item of val.slice(0, maxItems)) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const label = cleanStr(rec.label, 80);
    if (!label) continue;
    out.push({ label, count: cleanCount(rec.count) });
  }
  return out;
}

function sanitizeReportPayload(raw: z.infer<typeof PostReelSchema>["report"]): WrappedReportData {
  const username = cleanStr(raw.username, 64, "user");
  return {
    mode: "export",
    username,
    fullName: cleanStr(raw.fullName, 64, username),
    latestYear: raw.latestYear ?? 2026,
    filesParsed: cleanCount(raw.filesParsed),
    mediaSkipped: cleanCount(raw.mediaSkipped),
    followersCount: cleanCount(raw.followersCount),
    followingCount: cleanCount(raw.followingCount),
    mutualsCount: cleanCount(raw.mutualsCount),
    notFollowingBack: (raw.notFollowingBack ?? [])
      .map((u) => cleanStr(u, 64))
      .filter(Boolean),
    notFollowingBackCount:
      raw.notFollowingBackCount !== undefined
        ? cleanCount(raw.notFollowingBackCount)
        : undefined,
    fans: (raw.fans ?? []).map((u) => cleanStr(u, 64)).filter(Boolean),
    fansCount:
      raw.fansCount !== undefined ? cleanCount(raw.fansCount) : undefined,
    likesCount: cleanCount(raw.likesCount),
    postLikesCount: cleanCount(raw.postLikesCount),
    commentLikesCount: cleanCount(raw.commentLikesCount),
    savedCount: cleanCount(raw.savedCount),
    commentsCount: cleanCount(raw.commentsCount),
    storyInteractionsCount: cleanCount(raw.storyInteractionsCount),
    messagesCount: cleanCount(raw.messagesCount),
    messagesSent: cleanCount(raw.messagesSent),
    messagesReceived: cleanCount(raw.messagesReceived),
    conversationsCount: cleanCount(raw.conversationsCount),
    searchesCount: cleanCount(raw.searchesCount),
    accountSearchesCount: cleanCount(raw.accountSearchesCount),
    keywordSearchesCount: cleanCount(raw.keywordSearchesCount),
    topLikedCreators: cleanRanked(raw.topLikedCreators),
    topCommentedCreators: cleanRanked(raw.topCommentedCreators),
    topSavedCreators: cleanRanked(raw.topSavedCreators),
    topConversations: cleanRanked(raw.topConversations),
    topSearches: cleanRanked(raw.topSearches),
    activityByMonth: [],
    activityByHour: [],
    savedByMonth: [],
    persona: {
      title: cleanStr(raw.persona.title, 80, "Instagram Explorer"),
      emoji: "IG",
      description: cleanStr(raw.persona.description, 260, ""),
    },
  };
}

/** Stream request body with an early abort if byte length exceeds maxBytes. */
async function readBoundedText(
  request: Request,
  maxBytes: number
): Promise<string | null> {
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const declared = Number(contentLengthHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      return null;
    }
  }

  if (!request.body) {
    const text = await request.text();
    return new TextEncoder().encode(text).byteLength > maxBytes ? null : text;
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.byteLength;
  }
  return new TextDecoder().decode(merged);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const checkUsername = searchParams.get("checkUsername");
  if (checkUsername) {
    const exists = await hasPublishedReelForUsername(checkUsername);
    return NextResponse.json(
      { exists },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const rawDesign = searchParams.get("designId");
  const filter: VideoDesignId | "all" =
    rawDesign && VALID_DESIGNS.has(rawDesign as VideoDesignId)
      ? (rawDesign as VideoDesignId)
      : "all";

  const rawOffset = Number(searchParams.get("offset"));
  const rawLimit = Number(searchParams.get("limit"));
  const offset = Number.isFinite(rawOffset) && rawOffset >= 0 ? rawOffset : 0;
  const limit =
    Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(50, rawLimit) : undefined;

  const result = await listCommunityReels(filter, { offset, limit });
  return NextResponse.json(result, {
    headers: {
      "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
    },
  });
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(ip);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many Reel publishes. Please wait a few minutes and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      }
    );
  }

  try {
    const rawText = await readBoundedText(request, MAX_PAYLOAD_BYTES);
    if (rawText === null) {
      return NextResponse.json({ error: "Payload too large." }, { status: 413 });
    }

    const parsedJson: unknown = JSON.parse(rawText);
    const validated = PostReelSchema.safeParse(parsedJson);
    if (!validated.success) {
      return NextResponse.json(
        { error: "Invalid Wrapped report payload." },
        { status: 400 }
      );
    }

    const body = validated.data;
    const designId: VideoDesignId =
      body.designId && VALID_DESIGNS.has(body.designId)
        ? body.designId
        : "abyss";
    const ratio: CardRatio =
      body.ratio && VALID_RATIOS.has(body.ratio) ? body.ratio : "9:16";

    const result = await addCommunityReel({
      designId,
      ratio,
      hideNamesInVideo: Boolean(body.hideNamesInVideo),
      report: sanitizeReportPayload(body.report),
    });
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof DuplicateReelError) {
      return NextResponse.json(
        { error: err.message, code: "ALREADY_PUBLISHED" },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Could not save anonymized Reel." },
      { status: 400 }
    );
  }
}

const DeleteReelSchema = z.object({
  username: z.string().min(1).max(64),
  deleteToken: z.string().min(16).max(128),
});

export async function DELETE(request: Request) {
  try {
    const rawText = await readBoundedText(request, 8 * 1024);
    if (rawText === null) {
      return NextResponse.json({ error: "Payload too large." }, { status: 413 });
    }
    const parsed: unknown = JSON.parse(rawText);
    const validated = DeleteReelSchema.safeParse(parsed);
    if (!validated.success) {
      return NextResponse.json(
        { error: "Invalid unpublish request." },
        { status: 400 }
      );
    }

    const status = await deleteCommunityReelByUsername(
      validated.data.username,
      validated.data.deleteToken
    );
    if (status === "not_found") {
      return NextResponse.json({ error: "Reel not found." }, { status: 404 });
    }
    if (status === "unauthorized") {
      return NextResponse.json(
        { error: "Not authorized to unpublish this Reel." },
        { status: 403 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Could not unpublish Reel." },
      { status: 400 }
    );
  }
}
