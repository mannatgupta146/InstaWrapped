"use client";

import React from "react";

interface YearSelectorProps {
  value: string;
  onChange: (year: string) => void;
}

export function YearSelector({ value, onChange }: YearSelectorProps) {
  const options = [
    { value: "2026", label: "2026" },
    { value: "2025", label: "2025" },
    { value: "2024", label: "2024" },
    { value: "all", label: "All Time" },
  ];

  return (
    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            value === opt.value
              ? "bg-[#0095f6] text-white"
              : "bg-[#efefef] dark:bg-[#262626] text-[#262626] dark:text-[#f5f5f5] hover:bg-[#e2e2e2] dark:hover:bg-[#363636]"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
