import { parseInstagramZip, type ParseArchiveOptions } from "./zipParser";
import type { WrappedReportData, ZipParseProgress } from "@/types";

export async function parseInstagramZipOffThread(
  file: Blob,
  onProgress?: (progress: ZipParseProgress) => void,
  yearFilter?: string,
  options?: ParseArchiveOptions
): Promise<WrappedReportData> {
  const signal = options?.signal;
  if (signal?.aborted) {
    throw new DOMException("Archive parsing cancelled.", "AbortError");
  }

  if (typeof Worker === "undefined") {
    return parseInstagramZip(file, onProgress, yearFilter, options);
  }

  let worker: Worker;
  try {
    worker = new Worker(new URL("./zipWorker.ts", import.meta.url));
  } catch {
    return parseInstagramZip(file, onProgress, yearFilter, options);
  }

  return new Promise<WrappedReportData>((resolve, reject) => {
    let settled = false;

    const cleanup = () => {
      signal?.removeEventListener("abort", onAbort);
      worker.terminate();
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      worker.postMessage({ type: "cancel" });
      cleanup();
      reject(new DOMException("Archive parsing cancelled.", "AbortError"));
    };

    signal?.addEventListener("abort", onAbort, { once: true });

    worker.onmessage = (
      event: MessageEvent<
        | { type: "progress"; progress: ZipParseProgress }
        | { type: "done"; report: WrappedReportData }
        | { type: "error"; message: string; cancelled?: boolean }
      >
    ) => {
      if (settled) return;
      const data = event.data;
      if (!data) return;
      if (data.type === "progress") {
        onProgress?.(data.progress);
      } else if (data.type === "done") {
        settled = true;
        cleanup();
        resolve(data.report);
      } else if (data.type === "error") {
        settled = true;
        cleanup();
        if (data.cancelled) {
          reject(new DOMException(data.message, "AbortError"));
        } else {
          reject(new Error(data.message));
        }
      }
    };

    worker.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup();
      // Fallback to main-thread async streaming if worker fails to initialize
      parseInstagramZip(file, onProgress, yearFilter, options).then(
        resolve,
        reject
      );
    };

    worker.postMessage({ type: "parse-zip", file, yearFilter });
  });
}
