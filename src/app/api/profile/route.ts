import { NextRequest, NextResponse } from "next/server";
import { parsePastedProfileText, parseProfileJson } from "@/lib/instagram/profile";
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
    const apiRes = await fetch(
      `https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(
        username
      )}`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          Accept: "*/*",
          "Accept-Language": "en-US,en;q=0.9",
          "X-IG-App-ID": "936619743392459",
          Referer: `https://www.instagram.com/${encodeURIComponent(username)}/`,
        },
        cache: "no-store",
      }
    );

    if (apiRes.ok) {
      const json = await apiRes.json();
      const profile = parseProfileJson(json, username, "Instagram Public");
      return NextResponse.json(profile);
    }

    // Fallback: fetch public profile HTML meta tags directly from the server
    const pageRes = await fetch(
      `https://www.instagram.com/${encodeURIComponent(username)}/`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": "en-US,en;q=0.9",
        },
        cache: "no-store",
      }
    );

    if (pageRes.ok) {
      const html = await pageRes.text();
      const profile = parsePastedProfileText(html, username);
      return NextResponse.json({
        ...profile,
        source: "Instagram Public",
      });
    }

    return NextResponse.json(
      { error: "Instagram blocked this lookup" },
      { status: apiRes.status || 502 }
    );
  } catch {
    return NextResponse.json(
      { error: "Lookup could not be completed" },
      { status: 502 }
    );
  }
}
