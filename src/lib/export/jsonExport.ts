import type { WrappedReportData } from "@/types";

export function downloadWrappedJson(data: WrappedReportData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${data.username}-wrapped.json`;
  a.click();
  URL.revokeObjectURL(url);
}
