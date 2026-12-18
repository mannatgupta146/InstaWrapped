import { NextRequest, NextResponse } from "next/server";
import { parseProfileJson } from "@/lib/instagram/profile";
import { normalizeUsername } from "@/lib/formatters";
import { isValidInstagramUsername } from "@/lib/validation/schemas";

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("username") ?? "";
  const username = normalizeUsername(raw);
  if (!username || !isValidInstagramUsername(username)) {
    return NextResponse.json(
      { error: "Valid Instagram username is required" },
      { status: 400 }
    );
  }

  try {
    const res = await fetch(
      `https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(
        username
      )}`,
      {
        headers: {
          "User-Agent": "Instagram 219.0.0.12.117 Android",
          "X-IG-App-ID": "936619743392459",
        },
        cache: "no-store",
      }
    );

    if (!res.ok) {
      return NextResponse.json(
        { error: `Instagram returned HTTP ${res.status}` },
        { status: res.status }
      );
    }

    const json = await res.json();
    const profile = parseProfileJson(json, username, "Next.js API Route");
    return NextResponse.json(profile);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lookup failed" },
      { status: 502 }
    );
  }
}
