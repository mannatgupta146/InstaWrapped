import { promises as fs } from "node:fs";
import path from "node:path";
import { anonymizeReportData } from "@/lib/analytics/anonymize";
import { getMongoDb } from "@/lib/db/mongodb";
import type { CardRatio, VideoDesignId } from "@/lib/export/mediaExport";
import type { WrappedReportData } from "@/types";
import type { CommunityReel } from "./types";

const STORE_DIR = path.join(process.cwd(), ".data");
const STORE_PATH = path.join(STORE_DIR, "reels.json");

function makeSeedReport(
  username: string,
  personaTitle: string,
  personaDescription: string,
  hideNamesInVideo: boolean,
  stats: {
    followers: number;
    following: number;
    mutuals: number;
    likes: number;
    saved: number;
    comments: number;
    stories: number;
    messages: number;
    sent: number;
    received: number;
    conversations: number;
    searches: number;
  }
): WrappedReportData {
  const raw: WrappedReportData = {
    mode: "export",
    username,
    fullName: username,
    latestYear: 2026,
    filesParsed: 12,
    mediaSkipped: 0,
    followersCount: stats.followers,
    followingCount: stats.following,
    mutualsCount: stats.mutuals,
    notFollowingBack: Array.from(
      { length: Math.max(0, stats.following - stats.mutuals) },
      (_, i) => `user_${i}`
    ),
    fans: Array.from(
      { length: Math.max(0, stats.followers - stats.mutuals) },
      (_, i) => `fan_${i}`
    ),
    likesCount: stats.likes,
    postLikesCount: Math.round(stats.likes * 0.92),
    commentLikesCount: Math.round(stats.likes * 0.08),
    savedCount: stats.saved,
    commentsCount: stats.comments,
    storyInteractionsCount: stats.stories,
    messagesCount: stats.messages,
    messagesSent: stats.sent,
    messagesReceived: stats.received,
    conversationsCount: stats.conversations,
    searchesCount: stats.searches,
    accountSearchesCount: Math.round(stats.searches * 0.45),
    keywordSearchesCount: Math.round(stats.searches * 0.55),
    topLikedCreators: [
      { label: "@alex.in.frames", count: Math.round(stats.likes * 0.06) },
      { label: "@studio.kora", count: Math.round(stats.likes * 0.04) },
      { label: "@minimal.daily", count: Math.round(stats.likes * 0.03) },
    ],
    topCommentedCreators: [],
    topSavedCreators: [],
    topConversations: [
      { label: "Weekend Squad", count: Math.round(stats.messages * 0.34) },
      { label: "Maya Lin", count: Math.round(stats.messages * 0.2) },
    ],
    topSearches: [
      { label: "film photography", count: Math.round(stats.searches * 0.12) },
      { label: "kyoto cafes", count: Math.round(stats.searches * 0.09) },
    ],
    activityByMonth: [],
    activityByHour: [],
    savedByMonth: [],
    persona: {
      title: personaTitle,
      emoji: "IG",
      description: personaDescription,
    },
  };
  if (hideNamesInVideo) {
    const anon = anonymizeReportData(raw);
    return { ...anon, username, fullName: username };
  }
  return raw;
}

const SEED_REELS: CommunityReel[] = [
  {
    id: "seed-abyss-1",
    createdAt: "2026-12-20T10:15:00.000Z",
    username: "maya.visuals",
    hideNamesInVideo: false,
    designId: "abyss",
    ratio: "9:16",
    year: 2026,
    personaTitle: "The Deep-Sea Curator",
    personaDescription:
      "Quietly saving timeless inspiration and surfacing only for the moments that matter.",
    report: makeSeedReport(
      "maya.visuals",
      "The Deep-Sea Curator",
      "Quietly saving timeless inspiration and surfacing only for the moments that matter.",
      false,
      {
        followers: 1482,
        following: 643,
        mutuals: 581,
        likes: 8420,
        saved: 1294,
        comments: 312,
        stories: 418,
        messages: 4890,
        sent: 2150,
        received: 2740,
        conversations: 48,
        searches: 640,
      }
    ),
  },
  {
    id: "seed-mercury-1",
    createdAt: "2026-12-20T14:30:00.000Z",
    username: "noah.jpg",
    hideNamesInVideo: true,
    designId: "mercury",
    ratio: "4:5",
    year: 2026,
    personaTitle: "The Midnight Conversationalist",
    personaDescription:
      "Always active in group chats, sending reels at 1 AM and keeping the circle alive.",
    report: makeSeedReport(
      "noah.jpg",
      "The Midnight Conversationalist",
      "Always active in group chats, sending reels at 1 AM and keeping the circle alive.",
      true,
      {
        followers: 924,
        following: 510,
        mutuals: 468,
        likes: 12450,
        saved: 740,
        comments: 620,
        stories: 890,
        messages: 18400,
        sent: 9100,
        received: 9300,
        conversations: 72,
        searches: 410,
      }
    ),
  },
];

let memoryReels: CommunityReel[] | null = null;

async function readStore(): Promise<CommunityReel[]> {
  if (memoryReels) return memoryReels;
  try {
    const raw = await fs.readFile(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as CommunityReel[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      memoryReels = parsed;
      return memoryReels;
    }
  } catch {
    // First run or read-only filesystem: seed defaults
  }
  memoryReels = [...SEED_REELS];
  return memoryReels;
}

async function writeStore(items: CommunityReel[]): Promise<void> {
  memoryReels = items;
  try {
    await fs.mkdir(STORE_DIR, { recursive: true });
    await fs.writeFile(STORE_PATH, JSON.stringify(items, null, 2), "utf8");
  } catch {
    // Ignore on read-only serverless environments; memoryReels still holds state
  }
}

export class DuplicateReelError extends Error {
  constructor(username: string) {
    super(`A Wrapped Reel for @${username} is already published.`);
    this.name = "DuplicateReelError";
  }
}

function normalizeHandle(username: string): string {
  return username.trim().replace(/^@+/, "").toLowerCase();
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

let mongoIndexed = false;

async function getReelsCollection() {
  const db = await getMongoDb();
  if (!db) return null;
  const col = db.collection<CommunityReel & { usernameLower?: string }>(
    "community_reels"
  );
  if (!mongoIndexed) {
    mongoIndexed = true;
    await col.createIndex({ createdAt: -1 }).catch(() => {});
    await col.createIndex({ designId: 1, createdAt: -1 }).catch(() => {});
    await col
      .createIndex(
        { usernameLower: 1 },
        { unique: true, sparse: true }
      )
      .catch(() => {});
    const count = await col.estimatedDocumentCount();
    if (count === 0) {
      await col
        .insertMany(
          SEED_REELS.map((r) => ({
            ...r,
            usernameLower: normalizeHandle(r.username),
          }))
        )
        .catch(() => {});
    }
  }
  return col;
}

export async function hasPublishedReelForUsername(
  username: string
): Promise<boolean> {
  const clean = normalizeHandle(username);
  if (!clean) return false;

  try {
    const col = await getReelsCollection();
    if (col) {
      const existing = await col.findOne(
        {
          $or: [
            { usernameLower: clean },
            { username: { $regex: `^@?${escapeRegex(clean)}$`, $options: "i" } },
          ],
        },
        { projection: { _id: 1 } }
      );
      return Boolean(existing);
    }
  } catch {
    // Fall back to local store if MongoDB is unreachable
  }

  const all = await readStore();
  return all.some((r) => normalizeHandle(r.username) === clean);
}

export async function listCommunityReels(
  designFilter?: VideoDesignId | "all",
  options?: { offset?: number; limit?: number }
): Promise<{
  items: CommunityReel[];
  totalCount: number;
  filteredCount: number;
  hasMore: boolean;
  nextOffset: number | null;
}> {
  const offset = Math.max(0, options?.offset ?? 0);
  try {
    const col = await getReelsCollection();

    if (col) {
      const query =
        designFilter && designFilter !== "all" ? { designId: designFilter } : {};
      const [totalCount, filteredCount] = await Promise.all([
        col.countDocuments({}),
        col.countDocuments(query),
      ]);
      const limit =
        options?.limit !== undefined
          ? Math.max(1, Math.min(50, options.limit))
          : filteredCount || 10;
      const docs = await col
        .find(query, { projection: { _id: 0 } })
        .sort({ createdAt: -1 })
        .skip(offset)
        .limit(limit)
        .toArray();
      const nextOffset = offset + docs.length;
      const hasMore = nextOffset < filteredCount;
      return {
        items: docs,
        totalCount,
        filteredCount,
        hasMore,
        nextOffset: hasMore ? nextOffset : null,
      };
    }
  } catch {
    // Fall back to local/seeded Reels if MongoDB is unreachable
  }

  const all = await readStore();
  const filtered =
    designFilter && designFilter !== "all"
      ? all.filter((r) => r.designId === designFilter)
      : all;

  const limit =
    options?.limit !== undefined
      ? Math.max(1, Math.min(50, options.limit))
      : filtered.length || 10;
  const paged = filtered.slice(offset, offset + limit);
  const nextOffset = offset + paged.length;
  const hasMore = nextOffset < filtered.length;

  return {
    items: paged,
    totalCount: all.length,
    filteredCount: filtered.length,
    hasMore,
    nextOffset: hasMore ? nextOffset : null,
  };
}

export async function addCommunityReel(input: {
  designId: VideoDesignId;
  ratio: CardRatio;
  hideNamesInVideo: boolean;
  report: WrappedReportData;
}): Promise<{ item: CommunityReel; totalCount: number }> {
  const publicUsername =
    (input.report.username || "user").trim().replace(/^@+/, "") || "user";
  const usernameLower = normalizeHandle(publicUsername);

  const alreadyExists = await hasPublishedReelForUsername(publicUsername);
  if (alreadyExists) {
    throw new DuplicateReelError(publicUsername);
  }

  const storedReport = input.hideNamesInVideo
    ? {
        ...anonymizeReportData(input.report),
        username: publicUsername,
        fullName: input.report.fullName ?? publicUsername,
      }
    : input.report;
  const item: CommunityReel = {
    id: `reel-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    username: publicUsername,
    hideNamesInVideo: input.hideNamesInVideo,
    designId: input.designId,
    ratio: input.ratio,
    year: storedReport.latestYear ?? new Date().getFullYear(),
    personaTitle: storedReport.persona.title,
    personaDescription: storedReport.persona.description,
    report: storedReport,
  };

  try {
    const col = await getReelsCollection();
    if (col) {
      try {
        await col.insertOne({ ...item, usernameLower });
      } catch (err) {
        if (
          err &&
          typeof err === "object" &&
          "code" in err &&
          (err as { code?: number }).code === 11000
        ) {
          throw new DuplicateReelError(publicUsername);
        }
        throw err;
      }
      const totalCount = await col.countDocuments({});
      return { item, totalCount };
    }
  } catch (err) {
    if (err instanceof DuplicateReelError) throw err;
    // Fall back to local store if MongoDB is unreachable
  }

  const all = await readStore();
  if (all.some((r) => normalizeHandle(r.username) === usernameLower)) {
    throw new DuplicateReelError(publicUsername);
  }
  const next = [item, ...all].slice(0, 60);
  await writeStore(next);
  return { item, totalCount: next.length };
}
