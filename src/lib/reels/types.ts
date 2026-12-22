import type { CardRatio, VideoDesignId } from "@/lib/export/mediaExport";
import type { WrappedReportData } from "@/types";

export interface CommunityReel {
  id: string;
  createdAt: string;
  username: string;
  hideNamesInVideo: boolean;
  designId: VideoDesignId;
  ratio: CardRatio;
  year: number;
  personaTitle: string;
  personaDescription: string;
  report: WrappedReportData;
}
