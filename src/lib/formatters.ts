export function safeNumber(value: unknown): number {
  const num = typeof value === "number" ? value : Number(value);
  return Number.isFinite(num) ? num : 0;
}

export function formatCount(value: number | null | undefined): string {
  if (value == null) return "Not returned";
  return value.toLocaleString("en-US");
}

export function formatCompactCount(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (value >= 10_000) {
    return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  }
  return value.toLocaleString("en-US");
}

export function formatUnixDate(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function normalizeUsername(raw: string): string {
  return raw.trim().replace(/^@+/, "").replace(/\s+/g, "").toLowerCase();
}

export function parseCompactNumberString(raw: string): number {
  const match = raw
    .trim()
    .replace(/,/g, "")
    .toUpperCase()
    .match(/^([\d.]+)([KM]?)$/);
  if (!match) return 0;
  const base = parseFloat(match[1]);
  if (!Number.isFinite(base)) return 0;
  if (match[2] === "K") return Math.round(base * 1_000);
  if (match[2] === "M") return Math.round(base * 1_000_000);
  return Math.round(base);
}
