import { parseInstagramZip } from "./zipParser";
import type { WrappedReportData, ZipParseProgress } from "@/types";

type WorkerInMessage =
  | { type: "parse-zip"; file: Blob; yearFilter?: string }
  | { type: "cancel" };

type WorkerOutMessage =
  | { type: "progress"; progress: ZipParseProgress }
  | { type: "done"; report: WrappedReportData }
  | { type: "error"; message: string; cancelled?: boolean };

let activeController: AbortController | null = null;

self.addEventListener("message", async (event: MessageEvent<WorkerInMessage>) => {
  const msg = event.data;
  if (!msg) return;

  if (msg.type === "cancel") {
    activeController?.abort();
    activeController = null;
    return;
  }

  if (msg.type === "parse-zip") {
    activeController?.abort();
    const controller = new AbortController();
    activeController = controller;

    try {
      const report = await parseInstagramZip(
        msg.file,
        (progress) => {
          const out: WorkerOutMessage = { type: "progress", progress };
          self.postMessage(out);
        },
        msg.yearFilter,
        { signal: controller.signal }
      );
      const out: WorkerOutMessage = { type: "done", report };
      self.postMessage(out);
    } catch (err) {
      const cancelled =
        err instanceof DOMException && err.name === "AbortError";
      const out: WorkerOutMessage = {
        type: "error",
        message:
          err instanceof Error ? err.message : "Could not read that ZIP file.",
        cancelled,
      };
      self.postMessage(out);
    } finally {
      if (activeController === controller) {
        activeController = null;
      }
    }
  }
});
