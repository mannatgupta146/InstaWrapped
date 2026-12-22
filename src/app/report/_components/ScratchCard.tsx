"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, Download, RotateCcw } from "lucide-react";
import { Button } from "@/components";
import { useWrapped } from "@/hooks/useWrapped";
import { getPersonaReason } from "@/lib/ai/personaInsights";
import { downloadCharacterCardPng } from "@/lib/export/mediaExport";
import type { WrappedReportData } from "@/types";

export function ScratchCard({ data }: { data: WrappedReportData }) {
  const { characterRevealed, setCharacterRevealed } = useWrapped();
  const reason = getPersonaReason(data);
  const reasonLine = `${data.persona.description.replace(/\.$/, "")}, ${
    reason.charAt(0).toLowerCase() + reason.slice(1)
  }`;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const moveCounterRef = useRef(0);

  const [foilCleared, setFoilCleared] = useState(false);
  const [isExitingModal, setIsExitingModal] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (characterRevealed) return;
    setFoilCleared(false);
    setIsExitingModal(false);
    moveCounterRef.current = 0;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const cssWidth = Math.max(320, Math.round(rect.width));
    const cssHeight = Math.max(260, Math.round(rect.height));
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Vibrant Instagram brand gradient scratch foil
    const grad = ctx.createLinearGradient(0, 0, cssWidth, cssHeight);
    grad.addColorStop(0, "#833ab4");
    grad.addColorStop(0.35, "#e1306c");
    grad.addColorStop(0.7, "#fd1d1d");
    grad.addColorStop(1, "#f77737");
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cssWidth, cssHeight);

    // Diagonal shimmer bands
    ctx.save();
    ctx.translate(cssWidth / 2, cssHeight / 2);
    ctx.rotate(-0.45);
    for (let x = -cssWidth; x < cssWidth; x += 64) {
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(x, -cssHeight, 22, cssHeight * 2);
    }
    ctx.restore();

    // Confetti dots
    for (let i = 0; i < 30; i++) {
      const dx = (((i * 73) % 97) / 97) * cssWidth;
      const dy = (((i * 41) % 89) / 89) * cssHeight;
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.beginPath();
      ctx.arc(dx, dy, (i % 3) + 2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#ffffff";
    ctx.font = `700 17px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(
      "Scratch to Reveal Your IG Character",
      cssWidth / 2,
      cssHeight / 2 + 6
    );
  }, [characterRevealed, data.persona.title]);

  const checkScratchedRatio = (canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) => {
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let transparent = 0;
    let sampled = 0;
    for (let i = 3; i < img.length; i += 64) {
      sampled += 1;
      if (img[i] < 128) transparent += 1;
    }
    if (sampled > 0 && transparent / sampled >= 0.52) {
      setFoilCleared(true);
    }
  };

  const scratchAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || characterRevealed || foilCleared) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fill();

    moveCounterRef.current += 1;
    if (moveCounterRef.current % 8 === 0) {
      checkScratchedRatio(canvas, ctx);
    }
  };

  const handleContinue = () => {
    setIsExitingModal(true);
    setTimeout(() => {
      setCharacterRevealed(true);
    }, 320);
  };

  const handleDownload = async () => {
    setIsSaving(true);
    try {
      await downloadCharacterCardPng(data, reasonLine);
    } finally {
      setIsSaving(false);
    }
  };

  const cardBody = (
    <div
      className={`space-y-3 transition-all duration-300 ease-out ${
        !characterRevealed
          ? `w-full max-w-xl ${
              isExitingModal
                ? "scale-90 -translate-y-8 opacity-0"
                : "scale-100 translate-y-0 opacity-100"
            }`
          : "w-full animate-[fadeSlideIn_0.35s_ease-out]"
      }`}
    >
      {/* Clean Card Container (no buttons inside) */}
      <div className="relative overflow-hidden rounded-2xl border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#0a0a0a] select-none shadow-sm">
        <div className="px-6 py-10 sm:px-10 sm:py-12 min-h-64 sm:min-h-72 flex flex-col items-center justify-center text-center space-y-3">
          <p className="text-xs font-semibold tracking-wide text-[#737373] dark:text-[#a8a8a8]">
            Your IG Character &bull; @{data.username}
          </p>

          <h4 className="ig-gradient-text text-3xl sm:text-4xl font-black tracking-tight leading-tight">
            {data.persona.title}
          </h4>

          <p className="max-w-md text-sm sm:text-base leading-relaxed text-[#262626] dark:text-[#f5f5f5]">
            &ldquo;{reasonLine}&rdquo;
          </p>

          <span className="pointer-events-none absolute bottom-3 right-4 font-brand text-lg leading-none text-[#737373]/65 dark:text-[#a8a8a8]/55">
            InstaWrapped
          </span>
        </div>

        {!characterRevealed && (
          <canvas
            ref={canvasRef}
            onMouseDown={(e) => {
              isDrawingRef.current = true;
              scratchAt(e.clientX, e.clientY);
            }}
            onMouseMove={(e) => {
              if (isDrawingRef.current) scratchAt(e.clientX, e.clientY);
            }}
            onMouseUp={() => {
              isDrawingRef.current = false;
            }}
            onMouseLeave={() => {
              isDrawingRef.current = false;
            }}
            onTouchStart={(e) => {
              const t = e.touches[0];
              if (t) scratchAt(t.clientX, t.clientY);
            }}
            onTouchMove={(e) => {
              const t = e.touches[0];
              if (t) scratchAt(t.clientX, t.clientY);
            }}
            className={`absolute inset-0 h-full w-full cursor-crosshair touch-none transition-opacity duration-500 ${
              foilCleared ? "opacity-0 pointer-events-none" : "opacity-100"
            }`}
          />
        )}
      </div>

      {/* Action Buttons Outside Card */}
      {(characterRevealed || foilCleared) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isSaving}
              onClick={handleDownload}
            >
              <Download className="h-3.5 w-3.5" />
              {isSaving ? "Saving..." : "Download PNG"}
            </Button>
            {characterRevealed && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setCharacterRevealed(false)}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Scratch Again
              </Button>
            )}
          </div>

          {!characterRevealed && foilCleared && (
            <Button type="button" size="sm" onClick={handleContinue}>
              See Your Wrapped Slides
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      )}
    </div>
  );

  if (!characterRevealed) {
    return (
      <div
        className={`fixed inset-0 z-50 flex items-center justify-center bg-white dark:bg-black p-4 transition-opacity duration-300 ${
          isExitingModal ? "opacity-0" : "opacity-100"
        }`}
      >
        <div className="pointer-events-none absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-purple-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-1/4 h-96 w-96 rounded-full bg-pink-500/15 blur-3xl" />
        {cardBody}
      </div>
    );
  }

  return cardBody;
}
