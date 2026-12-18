import { normalizeUsername } from "../formatters";

export interface InstagramStringListItem {
  href?: string;
  value?: string;
  timestamp?: number;
}

export interface InstagramRelationshipEntry {
  title?: string;
  string_list_data?: InstagramStringListItem[];
}

const MEDIA_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
  ".gif",
  ".webp",
  ".heic",
  ".mp4",
  ".mov",
  ".avi",
  ".mkv",
  ".mp3",
  ".m4a",
  ".wav",
  ".aac",
  ".svg",
  ".pdf",
];

export function isMediaFile(path: string): boolean {
  const lower = path.toLowerCase();
  return MEDIA_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function fixInstagramEncoding(str: string): string {
  try {
    return decodeURIComponent(escape(str));
  } catch {
    return str;
  }
}

export function extractEntries(
  data: unknown,
  ...keys: string[]
): InstagramRelationshipEntry[] {
  if (Array.isArray(data)) return data as InstagramRelationshipEntry[];
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    for (const key of keys) {
      if (Array.isArray(record[key])) {
        return record[key] as InstagramRelationshipEntry[];
      }
    }
    for (const val of Object.values(record)) {
      if (Array.isArray(val)) return val as InstagramRelationshipEntry[];
    }
  }
  return [];
}

export function extractHandle(entry: InstagramRelationshipEntry): string {
  let handle = "";
  if (entry.title && entry.title.trim()) {
    handle = normalizeUsername(entry.title);
  } else {
    const first = entry.string_list_data?.[0];
    if (first?.value) {
      handle = normalizeUsername(first.value);
    } else if (first?.href) {
      const m = first.href.match(/instagram\.com\/(?:_u\/)?([a-zA-Z0-9._]+)/i);
      if (m) handle = normalizeUsername(m[1]);
    }
  }
  if (!handle || handle.includes("__deleted__")) return "";
  return handle;
}
