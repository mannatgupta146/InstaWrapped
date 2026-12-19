import type { PublicProfileData } from "@/types";

export type LookupErrorCode =
  | "INVALID_USERNAME"
  | "NOT_FOUND"
  | "RATE_LIMITED"
  | "BLOCKED"
  | "UNSUPPORTED"
  | "UPSTREAM_ERROR";

export interface ProviderAttempt {
  provider: string;
  ok: boolean;
  status: number;
  code?: LookupErrorCode;
  latencyMs: number;
  detail?: string;
}

export interface ProviderResult {
  ok: boolean;
  status: number;
  code?: LookupErrorCode;
  data?: PublicProfileData;
  detail?: string;
}

export interface InstagramProvider {
  name: string;
  fetchProfile: (username: string) => Promise<ProviderResult>;
}
