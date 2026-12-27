"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { FileArchive, FileCode, FolderOpen, Play, UploadCloud } from "lucide-react";
import { Button, Card, SectionHeader } from "@/components";
import type { WrappedReportData, ZipParseProgress } from "@/types";
import { ProcessingProgress } from "./ProcessingProgress";
import { YearSelector } from "./YearSelector";

interface ExportUploadZoneProps {
  onReportReady: (report: WrappedReportData) => void;
  yearFilter?: string;
  onYearChange?: (year: string) => void;
  embedded?: boolean;
}

export function ExportUploadZone({
  onReportReady,
  yearFilter = "2026",
  onYearChange,
  embedded = false,
}: ExportUploadZoneProps) {
  const zipInputRef = useRef<HTMLInputElement>(null);
  const filesInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const lastUploadRef = useRef<
    { type: "zip"; file: File } | { type: "files"; files: File[] } | null
  >(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [progress, setProgress] = useState<ZipParseProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [yearMismatch, setYearMismatch] = useState<{
    report: WrappedReportData;
    selected: string;
    detectedLatest?: number;
    detectedEarliest?: number;
  } | null>(null);

  const finalizeReport = (report: WrappedReportData, activeYear: string) => {
    const totalActivity =
      report.likesCount +
      report.savedCount +
      report.commentsCount +
      report.messagesCount +
      report.searchesCount;

    if (
      activeYear !== "all" &&
      totalActivity === 0 &&
      report.latestYear &&
      String(report.latestYear) !== activeYear
    ) {
      setYearMismatch({
        report,
        selected: activeYear,
        detectedLatest: report.latestYear,
        detectedEarliest: report.earliestYear,
      });
      return;
    }
    setYearMismatch(null);
    onReportReady(report);
  };

  const reparseWithYear = async (nextYear: string) => {
    const source = lastUploadRef.current;
    onYearChange?.(nextYear);
    if (!source) return;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setYearMismatch(null);
    setError(null);
    setIsParsing(true);
    setProgress({ percent: 5, stage: `Checking ${nextYear === "all" ? "All Time" : nextYear} data...` });
    try {
      const report =
        source.type === "zip"
          ? await (
              await import("@/lib/parsers/runZipWorker")
            ).parseInstagramZipOffThread(source.file, setProgress, nextYear, {
              signal: controller.signal,
            })
          : await (
              await import("@/lib/parsers/zipParser")
            ).parseInstagramFileList(source.files, setProgress, nextYear);
      finalizeReport(report, nextYear);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError("Archive processing cancelled.");
      } else {
        setError(
          err instanceof Error ? err.message : "Could not re-parse that export."
        );
      }
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsParsing(false);
    }
  };

  const handleZipFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".zip")) {
      setError("Please upload the .zip file you downloaded from Instagram.");
      return;
    }
    lastUploadRef.current = { type: "zip", file };
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setYearMismatch(null);
    setError(null);
    setIsParsing(true);
    setProgress({ percent: 2, stage: "Starting..." });

    try {
      const { parseInstagramZipOffThread } = await import(
        "@/lib/parsers/runZipWorker"
      );
      const report = await parseInstagramZipOffThread(
        file,
        setProgress,
        yearFilter,
        { signal: controller.signal }
      );
      finalizeReport(report, yearFilter);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError("Archive processing cancelled.");
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Could not read that ZIP file. Make sure it is a valid Instagram export."
        );
      }
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsParsing(false);
    }
  };

  const handleMultipleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const fileArr = Array.from(files);
    lastUploadRef.current = { type: "files", files: fileArr };
    setYearMismatch(null);
    setError(null);
    setIsParsing(true);
    setProgress({ percent: 5, stage: "Reading selected files..." });

    try {
      const { parseInstagramFileList } = await import(
        "@/lib/parsers/zipParser"
      );
      const report = await parseInstagramFileList(fileArr, setProgress, yearFilter);
      finalizeReport(report, yearFilter);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not parse the selected files."
      );
    } finally {
      setIsParsing(false);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const items = e.dataTransfer.files;
    if (!items || items.length === 0) return;
    if (items.length === 1 && items[0].name.toLowerCase().endsWith(".zip")) {
      void handleZipFile(items[0]);
    } else {
      void handleMultipleFiles(items);
    }
  };

  const content = (
    <>
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <SectionHeader
          title="Upload Instagram Export"
          subtitle="Drop your export ZIP, pick JSON/HTML files or select an unzipped folder. Media files are skipped automatically."
          badge="Recommended"
        />
        <Link href="/demo-report" className="shrink-0">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="whitespace-nowrap"
          >
            <Play className="h-3.5 w-3.5 text-[#0095f6]" />
            Try Demo Wrapped
          </Button>
        </Link>
      </div>

      {onYearChange && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl border border-[#efefef] dark:border-[#262626] bg-[#fafafa] dark:bg-[#1a1a1a] px-3.5 py-2.5">
          <span className="text-xs font-semibold text-[#737373] dark:text-[#a8a8a8]">
            Wrapped Period
          </span>
          <YearSelector value={yearFilter} onChange={onYearChange} />
        </div>
      )}

      {yearMismatch && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 space-y-2.5">
          <p className="text-xs font-medium text-[#262626] dark:text-[#f5f5f5]">
            No activity found for <strong>{yearMismatch.selected}</strong>. Your export contains activity from{" "}
            <strong>
              {yearMismatch.detectedEarliest &&
              yearMismatch.detectedEarliest !== yearMismatch.detectedLatest
                ? `${yearMismatch.detectedEarliest}-${yearMismatch.detectedLatest}`
                : yearMismatch.detectedLatest}
            </strong>
            .
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {yearMismatch.detectedLatest && (
              <Button
                type="button"
                size="sm"
                onClick={() => void reparseWithYear(String(yearMismatch.detectedLatest))}
              >
                Use {yearMismatch.detectedLatest}
              </Button>
            )}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void reparseWithYear("all")}
            >
              Use All Time
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                const r = yearMismatch.report;
                setYearMismatch(null);
                onReportReady(r);
              }}
            >
              Continue anyway
            </Button>
          </div>
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        onClick={() => !isParsing && zipInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !isParsing) {
            zipInputRef.current?.click();
          }
        }}
        className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-7 sm:p-9 text-center transition-all cursor-pointer ${
          isDragging
            ? "border-[#0095f6] bg-[#0095f6]/5"
            : "border-[#dbdbdb] dark:border-[#262626] hover:border-[#0095f6]/60 hover:bg-[#fafafa] dark:hover:bg-[#121212]"
        }`}
      >
        <input
          ref={zipInputRef}
          type="file"
          accept=".zip,application/zip"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleZipFile(file);
          }}
        />
        <input
          ref={filesInputRef}
          type="file"
          multiple
          accept=".json,.html"
          className="hidden"
          onChange={(e) => void handleMultipleFiles(e.target.files)}
        />
        <input
          ref={folderInputRef}
          type="file"
          multiple
          {...({ webkitdirectory: "", directory: "" } as React.InputHTMLAttributes<HTMLInputElement>)}
          className="hidden"
          onChange={(e) => void handleMultipleFiles(e.target.files)}
        />

        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#0095f6] text-white">
          {isParsing ? (
            <FileArchive className="h-6 w-6 animate-pulse" />
          ) : (
            <UploadCloud className="h-6 w-6" />
          )}
        </div>

        <p className="text-sm sm:text-base font-semibold text-[#262626] dark:text-[#f5f5f5]">
          {isParsing
            ? "Analyzing your Instagram history..."
            : "Drop your Instagram export .zip here or click to upload"}
        </p>
        <p className="mt-1 text-xs text-[#737373] dark:text-[#a8a8a8]">
          Supports both JSON (best) and HTML exports, even multi-GB archives.
        </p>

        {isParsing && progress && (
          <div className="w-full flex flex-col items-center gap-2">
            <ProcessingProgress progress={progress} />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                abortControllerRef.current?.abort();
              }}
              className="rounded-lg border border-[#dbdbdb] dark:border-[#363636] px-3 py-1 text-xs font-semibold text-[#737373] dark:text-[#a8a8a8] hover:text-[#262626] dark:hover:text-[#f5f5f5] transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {/* Upload mode buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <Button
          type="button"
          disabled={isParsing}
          onClick={() => zipInputRef.current?.click()}
        >
          <FileArchive className="h-4 w-4" />
          Upload ZIP
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={isParsing}
          onClick={() => filesInputRef.current?.click()}
        >
          <FileCode className="h-4 w-4" />
          Upload Files
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={isParsing}
          onClick={() => folderInputRef.current?.click()}
        >
          <FolderOpen className="h-4 w-4" />
          Upload Folder
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs sm:text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}
    </>
  );

  return embedded ? (
    <div className="space-y-5">{content}</div>
  ) : (
    <Card className="space-y-5">{content}</Card>
  );
}
