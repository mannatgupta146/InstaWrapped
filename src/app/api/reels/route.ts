import { NextResponse } from "next/server";
import type { CardRatio, VideoDesignId } from "@/lib/export/mediaExport";
import { addCommunityReel, listCommunityReels } from "@/lib/reels/store";
import type { WrappedReportData } from "@/types";

const VALID_DESIGNS = new Set<VideoDesignId>([
  "editorial",
  "captured",
  "mercury",
  "abyss",
]);
const VALID_RATIOS = new Set<CardRatio>(["wide", "9:16", "4:5", "1:1"]);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawDesign = searchParams.get("designId");
  const filter: VideoDesignId | "all" =
    rawDesign && VALID_DESIGNS.has(rawDesign as VideoDesignId)
      ? (rawDesign as VideoDesignId)
      : "all";

  const rawOffset = Number(searchParams.get("offset"));
  const rawLimit = Number(searchParams.get("limit"));
  const offset = Number.isFinite(rawOffset) && rawOffset >= 0 ? rawOffset : 0;
  const limit =
    Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(50, rawLimit) : undefined;

  const result = await listCommunityReels(filter, { offset, limit });
  return NextResponse.json(result);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      designId?: string;
      ratio?: string;
      hideNamesInVideo?: boolean;
      report?: WrappedReportData;
    };

    if (
      !body ||
      !body.report ||
      typeof body.report.followersCount !== "number" ||
      typeof body.report.likesCount !== "number" ||
      !body.report.persona?.title
    ) {
      return NextResponse.json(
        { error: "Invalid Wrapped report payload." },
        { status: 400 }
      );
    }

    const designId: VideoDesignId = VALID_DESIGNS.has(
      body.designId as VideoDesignId
    )
      ? (body.designId as VideoDesignId)
      : "abyss";
    const ratio: CardRatio = VALID_RATIOS.has(body.ratio as CardRatio)
      ? (body.ratio as CardRatio)
      : "9:16";

    const result = await addCommunityReel({
      designId,
      ratio,
      hideNamesInVideo: Boolean(body.hideNamesInVideo),
      report: body.report,
    });
    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Could not save anonymized Reel." },
      { status: 400 }
    );
  }
}
