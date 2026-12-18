"use client";

import React, { useRef, useState } from "react";
import { FileArchive, Sparkles, UploadCloud } from "lucide-react";
import { Button, Card, SectionHeader } from "@/components";
import { createDemoWrappedData, parseInstagramZip } from "@/lib/parsers/zipParser";
import type { WrappedReportData, ZipParseProgress } from "@/types";
import { ProcessingProgress } from "./ProcessingProgress";

interface ExportUploadZoneProps {
  onReportReady: (report: WrappedReportData) => void;
}

export function ExportUploadZone({ onReportReady }: ExportUploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [progress, setProgress] = useState<ZipParseProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".zip")) {
      setError("Please upload the .zip file you downloaded from Instagram.");
      return;
    }
    setError(null);
    setIsParsing(true);
    setProgress({ percent: 2, stage: "Starting..." });

    try {
      const report = await parseInstagramZip(file, setProgress);
      onReportReady(report);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not read that ZIP file. Make sure it is a valid Instagram export."
      );
    } finally {
      setIsParsing(false);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  return (
    <Card className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <SectionHeader
          title="Upload Instagram Export ZIP"
          subtitle="No unzipping needed. Media files are automatically skipped for instant parsing."
          badge="Recommended"
        />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="shrink-0 whitespace-nowrap"
          onClick={() => onReportReady(createDemoWrappedData())}
        >
          <Sparkles className="h-3.5 w-3.5 text-pink-500" />
          Try Demo Wrapped
        </Button>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        onClick={() => !isParsing && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !isParsing) {
            inputRef.current?.click();
          }
        }}
        className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 sm:p-10 text-center transition-all cursor-pointer ${
          isDragging
            ? "border-[#0095f6] bg-[#0095f6]/5"
            : "border-[#dbdbdb] dark:border-[#262626] hover:border-[#0095f6]/60 hover:bg-[#fafafa] dark:hover:bg-[#121212]"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".zip,application/zip"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
          }}
        />

        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#0095f6] text-white">
          {isParsing ? (
            <FileArchive className="h-6 w-6 animate-pulse" />
          ) : (
            <UploadCloud className="h-6 w-6" />
          )}
        </div>

        <p className="text-sm sm:text-base font-semibold text-neutral-900 dark:text-white">
          {isParsing
            ? "Analyzing your Instagram history..."
            : "Drop your Instagram export .zip here, or click to browse"}
        </p>
        <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
          Supports both JSON (best) and HTML exports, even multi-GB archives.
        </p>

        {isParsing && progress && <ProcessingProgress progress={progress} />}
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs sm:text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}
    </Card>
  );
}
