import React from "react";
import { BadgeCheck, MoreHorizontal } from "lucide-react";

interface PostFrameProps {
  username?: string;
  initials?: string;
  meta?: string;
  verified?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function PostFrame({
  username = "wrapped",
  initials = "WR",
  meta,
  verified = false,
  className = "",
  children,
}: PostFrameProps) {
  return (
    <article className={`space-y-3 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="ig-gradient rounded-full p-[2px]">
            <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white dark:border-black bg-white dark:bg-black text-[11px] font-bold text-[#262626] dark:text-[#f5f5f5]">
              {initials}
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-sm">
            <span className="font-semibold text-[#262626] dark:text-[#f5f5f5]">
              {username}
            </span>
            {verified && (
              <BadgeCheck className="h-3.5 w-3.5 text-[#0095f6] fill-[#0095f6]/15" />
            )}
            {meta && (
              <span className="text-xs text-[#737373] dark:text-[#a8a8a8]">
                &bull; {meta}
              </span>
            )}
          </div>
        </div>
        <MoreHorizontal className="h-4 w-4 text-[#737373] dark:text-[#a8a8a8]" />
      </div>

      {children}
    </article>
  );
}
