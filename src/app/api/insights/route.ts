import { NextRequest, NextResponse } from "next/server";
import { buildInsightHighlights } from "@/lib/ai/personaInsights";
import { isWrappedReportPayload } from "@/lib/validation/schemas";

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();
    if (!isWrappedReportPayload(payload)) {
      return NextResponse.json(
        { error: "Invalid Wrapped payload" },
        { status: 400 }
      );
    }
    const highlights = buildInsightHighlights(payload);
    return NextResponse.json({ persona: payload.persona, highlights });
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }
}
