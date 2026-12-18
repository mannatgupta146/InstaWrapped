import type { WrappedReportData } from "@/types";

export function isValidInstagramUsername(username: string): boolean {
  return /^[a-zA-Z0-9._]{1,30}$/.test(username);
}

export function isWrappedReportPayload(
  payload: unknown
): payload is WrappedReportData {
  if (!payload || typeof payload !== "object") return false;
  const record = payload as Record<string, unknown>;
  return (
    typeof record.username === "string" &&
    typeof record.likesCount === "number" &&
    typeof record.followersCount === "number" &&
    typeof record.persona === "object" &&
    record.persona !== null
  );
}
