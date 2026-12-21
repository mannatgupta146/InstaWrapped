"use client";

import React, { useEffect, useState } from "react";

export const TARGET_ANIM: React.CSSProperties = {
  animation: "igTargetPress 2.2s cubic-bezier(0.22, 1, 0.36, 1) infinite",
};

export function TapIndicator({
  className = "left-1/2 top-1/2",
}: {
  className?: string;
}) {
  return (
    <span
      className={`pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 ${className}`}
    >
      <span className="relative flex h-8 w-8 items-center justify-center">
        <span
          className="ig-anim absolute inset-0 rounded-full border border-[#0095f6]/60 bg-[#0095f6]/12"
          style={{
            animation: "igTapRipple 2.2s cubic-bezier(0.22, 1, 0.36, 1) infinite",
          }}
        />
        <span
          className="ig-anim relative flex h-5.5 w-5.5 items-center justify-center rounded-full bg-[#0095f6]/25 ring-1 ring-[#0095f6]/50 backdrop-blur-[1px]"
          style={{
            animation: "igTapPuck 2.2s cubic-bezier(0.22, 1, 0.36, 1) infinite",
          }}
        >
          <span className="h-2.5 w-2.5 rounded-full bg-white shadow-[0_1px_6px_rgba(0,149,246,0.55)] dark:bg-[#d4d4d8]" />
        </span>
      </span>
    </span>
  );
}

export function InstagramLogo({
  className = "h-3.5 w-3.5",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="none"
    >
      <defs>
        <linearGradient id="igLogoGrad" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#f09433" />
          <stop offset="25%" stopColor="#e6683c" />
          <stop offset="50%" stopColor="#dc2743" />
          <stop offset="75%" stopColor="#cc2366" />
          <stop offset="100%" stopColor="#bc1888" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="20" height="20" rx="5.5" fill="url(#igLogoGrad)" />
      <rect
        x="5.5"
        y="5.5"
        width="13"
        height="13"
        rx="3.5"
        stroke="white"
        strokeWidth="1.6"
      />
      <circle cx="12" cy="12" r="3" stroke="white" strokeWidth="1.6" />
      <circle cx="16.2" cy="7.8" r="0.9" fill="white" />
    </svg>
  );
}

function format12HourTime(date: Date): string {
  return date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function StatusBar() {
  const [timeStr, setTimeStr] = useState("12:00 PM");

  useEffect(() => {
    const update = () => setTimeStr(format12HourTime(new Date()));
    update();
    const id = window.setInterval(update, 15000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="flex items-center justify-between gap-1 px-3.5 sm:px-5 pt-2 pb-1.5 text-[8px] font-semibold text-[#262626] dark:text-[#f5f5f5]">
      <span className="tabular-nums whitespace-nowrap shrink-0">{timeStr}</span>
      <div className="flex h-3.5 w-12 sm:w-16 shrink-0 items-center justify-end rounded-full bg-black px-1.5 dark:bg-[#1c1c1e]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#1a1a2e] ring-1 ring-white/15" />
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <span className="text-[7px] font-bold">5G</span>
        <span className="inline-flex h-2 w-3.5 items-center rounded-xs border border-current p-px">
          <span className="h-full w-2.5 rounded-[1px] bg-current" />
        </span>
      </div>
    </div>
  );
}
