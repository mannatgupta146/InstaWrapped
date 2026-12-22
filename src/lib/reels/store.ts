import crypto from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { anonymizeReportData } from "@/lib/analytics/anonymize";
import { getMongoDb } from "@/lib/db/mongodb";
import type { CardRatio, VideoDesignId } from "@/lib/export/mediaExport";
import type { WrappedReportData } from "@/types";
import type { CommunityReel } from "./types";

const STORE_DIR = path.join(process.cwd(), ".data");
const STORE_PATH = path.join(STORE_DIR, "reels.json");

let memoryReels: CommunityReel[] | null = null;

async function readStore(): Promise<CommunityReel[]> {
  if (memoryReels) return memoryReels;
  try {
    const raw = await fs.readFile(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as CommunityReel[];
    if (Array.isArray(parsed)) {
      memoryReels = parsed;
      return memoryReels;
    }
  } catch {
    // First run or read-only filesystem
  }
  memoryReels = [];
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

function hashDeleteToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

type StoredReelRecord = CommunityReel & {
  usernameLower?: string;
  deleteTokenHash?: string;
};

let mongoIndexed = false;

async function getReelsCollection() {
  const db = await getMongoDb();
  if (!db) return null;
  const col = db.collection<StoredReelRecord>("community_reels");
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
        .find(query, { projection: { _id: 0, deleteTokenHash: 0, usernameLower: 0 } })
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
  const publicAll: CommunityReel[] = all.map(
    ({ ...r }) => {
      const rec = r as StoredReelRecord;
      const clean = { ...rec };
      delete clean.deleteTokenHash;
      delete clean.usernameLower;
      return clean;
    }
  );
  const filtered =
    designFilter && designFilter !== "all"
      ? publicAll.filter((r) => r.designId === designFilter)
      : publicAll;

  const limit =
    options?.limit !== undefined
      ? Math.max(1, Math.min(50, options.limit))
      : filtered.length || 10;
  const paged = filtered.slice(offset, offset + limit);
  const nextOffset = offset + paged.length;
  const hasMore = nextOffset < filtered.length;

  return {
    items: paged,
    totalCount: publicAll.length,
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
}): Promise<{ item: CommunityReel; totalCount: number; deleteToken: string }> {
  const publicUsername =
    (input.report.username || "user").trim().replace(/^@+/, "") || "user";
  const usernameLower = normalizeHandle(publicUsername);

  const alreadyExists = await hasPublishedReelForUsername(publicUsername);
  if (alreadyExists) {
    throw new DuplicateReelError(publicUsername);
  }

  const deleteToken = crypto.randomBytes(24).toString("hex");
  const deleteTokenHash = hashDeleteToken(deleteToken);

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
        await col.insertOne({ ...item, usernameLower, deleteTokenHash });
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
      return { item, totalCount, deleteToken };
    }
  } catch (err) {
    if (err instanceof DuplicateReelError) throw err;
    // Fall back to local store if MongoDB is unreachable
  }

  const all = (await readStore()) as StoredReelRecord[];
  if (all.some((r) => normalizeHandle(r.username) === usernameLower)) {
    throw new DuplicateReelError(publicUsername);
  }
  const next: StoredReelRecord[] = [
    { ...item, usernameLower, deleteTokenHash },
    ...all,
  ].slice(0, 60);
  await writeStore(next);
  return { item, totalCount: next.length, deleteToken };
}

export async function deleteCommunityReelByUsername(
  username: string,
  deleteToken: string
): Promise<"deleted" | "not_found" | "unauthorized"> {
  const clean = normalizeHandle(username);
  if (!clean || !deleteToken) return "unauthorized";
  const tokenHash = hashDeleteToken(deleteToken);

  try {
    const col = await getReelsCollection();
    if (col) {
      const doc = await col.findOne({
        $or: [
          { usernameLower: clean },
          { username: { $regex: `^@?${escapeRegex(clean)}$`, $options: "i" } },
        ],
      });
      if (!doc) return "not_found";
      if (!doc.deleteTokenHash || doc.deleteTokenHash !== tokenHash) {
        return "unauthorized";
      }
      await col.deleteOne({ id: doc.id });
      return "deleted";
    }
  } catch {
    // Fall back to local store if MongoDB is unreachable
  }

  const all = (await readStore()) as StoredReelRecord[];
  const idx = all.findIndex((r) => normalizeHandle(r.username) === clean);
  if (idx === -1) return "not_found";
  const target = all[idx];
  if (!target.deleteTokenHash || target.deleteTokenHash !== tokenHash) {
    return "unauthorized";
  }
  const next = [...all.slice(0, idx), ...all.slice(idx + 1)];
  await writeStore(next);
  return "deleted";
}
