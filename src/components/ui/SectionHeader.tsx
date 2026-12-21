import React from "react";

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  badge?: string;
}

export function SectionHeader({ title, subtitle, badge }: SectionHeaderProps) {
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-[#262626] dark:text-[#f5f5f5]">
          {title}
        </h2>
        {badge && (
          <span className="shrink-0 rounded-full bg-[#efefef] dark:bg-[#262626] px-2.5 py-0.5 text-[11px] font-semibold text-[#262626] dark:text-[#f5f5f5]">
            {badge}
          </span>
        )}
      </div>
      {subtitle && (
        <p className="text-sm text-[#737373] dark:text-[#a8a8a8]">
          {subtitle}
        </p>
      )}
    </div>
  );
}
