"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart2, Home, Moon, Search, Sun } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";

function ReelsIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <polygon points="10 8.5 16 12 10 15.5 10 8.5" />
    </svg>
  );
}

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/reels", label: "Reels", icon: ReelsIcon },
  { href: "/search", label: "Search username", icon: Search },
  { href: "/report", label: "My report", icon: BarChart2 },
];

export function SidebarNav() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();

  return (
    <>
      {/* Desktop / Tablet Left Sidebar */}
      <aside className="hidden sm:flex fixed inset-y-0 left-0 z-30 w-18 lg:w-55 flex-col justify-between border-r border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-black px-2.5 lg:px-3 py-6">
        <div className="space-y-7">
          <Link
            href="/"
            className="flex items-center justify-center lg:justify-start lg:px-3 w-full"
          >
            <span className="hidden lg:inline font-brand text-[30px] leading-none text-[#262626] dark:text-[#f5f5f5]">
              Insta Wrapped
            </span>
            <span className="lg:hidden font-brand text-[22px] leading-none text-[#262626] dark:text-[#f5f5f5]">
              IW
            </span>
          </Link>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  className={`flex w-full items-center justify-center lg:justify-start gap-3.5 rounded-lg p-3 lg:px-3 lg:py-2.5 text-[15px] transition-colors ${
                    isActive
                      ? "font-bold text-[#262626] dark:text-[#f5f5f5] bg-[#fafafa] dark:bg-[#121212]"
                      : "font-normal text-[#262626] dark:text-[#f5f5f5] hover:bg-[#f5f5f5] dark:hover:bg-[#121212]"
                  }`}
                >
                  <Icon className={`h-6 w-6 shrink-0 ${isActive ? "stroke-[2.4]" : "stroke-[1.8]"}`} />
                  <span className="hidden lg:inline">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          title={theme === "dark" ? "Light" : "Dark"}
          className="flex w-full items-center justify-center lg:justify-start gap-3.5 rounded-lg p-3 lg:px-3 lg:py-2.5 text-[15px] text-[#262626] dark:text-[#f5f5f5] hover:bg-[#f5f5f5] dark:hover:bg-[#121212] transition-colors cursor-pointer"
        >
          <Sun className="hidden dark:block h-6 w-6 shrink-0 stroke-[1.8]" />
          <span className="hidden dark:lg:inline">Light</span>
          <Moon className="block dark:hidden h-6 w-6 shrink-0 stroke-[1.8]" />
          <span className="hidden lg:inline dark:hidden">Dark</span>
        </button>
      </aside>

      {/* Mobile Top + Bottom Nav */}
      <header className="sm:hidden sticky top-0 z-30 flex items-center justify-between border-b border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-black px-4 py-2.5">
        <Link href="/" className="font-brand text-2xl leading-none text-[#262626] dark:text-[#f5f5f5]">
          Insta Wrapped
        </Link>
        <button
          type="button"
          onClick={toggleTheme}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#262626] dark:text-[#f5f5f5] hover:bg-[#f5f5f5] dark:hover:bg-[#121212] cursor-pointer"
        >
          <Sun className="hidden dark:block h-4 w-4" />
          <span className="hidden dark:inline">Light</span>
          <Moon className="block dark:hidden h-4 w-4" />
          <span className="inline dark:hidden">Dark</span>
        </button>
      </header>

      <nav className="sm:hidden fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#dbdbdb] dark:border-[#262626] bg-white/95 dark:bg-black/95 backdrop-blur-md pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              className="p-2 text-[#262626] dark:text-[#f5f5f5]"
            >
              <Icon className={`h-6 w-6 ${isActive ? "stroke-[2.4]" : "stroke-[1.8]"}`} />
            </Link>
          );
        })}
      </nav>
    </>
  );
}
