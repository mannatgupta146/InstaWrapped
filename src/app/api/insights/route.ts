import { NextRequest, NextResponse } from "next/server";
import { buildBehaviorObservations } from "@/lib/ai/personaInsights";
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
    const { hashtags, observations } = buildBehaviorObservations(payload);
    return NextResponse.json({ persona: payload.persona, hashtags, observations });
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }
}
