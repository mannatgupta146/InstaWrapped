"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BarChart2, Moon, Play, Search, Sun, X } from "lucide-react";
import { ExportUploadZone } from "@/app/create/_components/ExportUploadZone";
import { useTheme } from "@/hooks/useTheme";
import { useWrapped } from "@/hooks/useWrapped";

function HomeIcon({
  className,
  filled = false,
}: {
  className?: string;
  filled?: boolean;
}) {
  if (filled) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className={className}
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12.64 2.45a1 1 0 0 0-1.28 0l-9 7.5A1 1 0 0 0 2 10.72V20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-9.28a1 1 0 0 0-.36-.77l-9-7.5ZM9.5 22v-6.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V22h-5Z"
        />
      </svg>
    );
  }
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
      <path d="M3 10.5 12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5h-5v-6h-5v6h-5A1.5 1.5 0 0 1 3 20v-9.5Z" />
    </svg>
  );
}

function ReelsIcon({
  className,
  filled = false,
}: {
  className?: string;
  filled?: boolean;
}) {
  if (filled) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className={className}
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M8 2.25A5.75 5.75 0 0 0 2.25 8v8A5.75 5.75 0 0 0 8 21.75h8A5.75 5.75 0 0 0 21.75 16V8A5.75 5.75 0 0 0 16 2.25H8Zm2 6.25 6 3.5-6 3.5V8.5Z"
        />
      </svg>
    );
  }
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

function CreateWrapIcon({ className }: { className?: string }) {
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
      <rect x="3" y="4" width="12" height="12" rx="3" />
      <circle cx="7.2" cy="8.2" r="1.1" fill="currentColor" stroke="none" />
      <path d="m4.5 14 3.2-3.2 2.3 2.2" />
      <rect x="9" y="8" width="12" height="12" rx="3" className="fill-white dark:fill-black" />
      <polygon points="13.8 11.8 17.4 14 13.8 16.2 13.8 11.8" />
    </svg>
  );
}

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: HomeIcon, fillOnActive: true },
  { href: "/reels", label: "Reels", icon: ReelsIcon, fillOnActive: true },
  { href: "/search", label: "Search username", icon: Search, fillOnActive: false },
  { href: "/my-wrap", label: "My wrap", icon: BarChart2, fillOnActive: false },
];

export function SidebarNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { setWrappedReport, setPublicProfile, selectedYear, setSelectedYear } =
    useWrapped();
  const [createOpen, setCreateOpen] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    setPendingHref(null);
    setCreateOpen(false);
  }, [pathname]);

  const currentPath = pendingHref ?? pathname;

  useEffect(() => {
    if (!createOpen) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCreateOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [createOpen]);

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
              const isActive =
                item.href === "/my-wrap"
                  ? currentPath === "/my-wrap" || currentPath.startsWith("/report")
                  : currentPath === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch
                  onClick={() => {
                    if (item.href !== pathname) setPendingHref(item.href);
                  }}
                  title={item.label}
                  className={`flex w-full items-center justify-center lg:justify-start gap-3.5 rounded-lg p-3 lg:px-3 lg:py-2.5 text-[15px] transition-all duration-200 ease-out active:scale-[0.97] ${
                    isActive
                      ? "font-medium text-[#262626] dark:text-[#f5f5f5] bg-[#fafafa] dark:bg-[#121212]"
                      : "font-normal text-[#262626] dark:text-[#f5f5f5] hover:bg-[#f5f5f5] dark:hover:bg-[#121212]"
                  }`}
                >
                  <Icon
                    {...(item.fillOnActive ? { filled: isActive } : {})}
                    className={`h-6 w-6 shrink-0 ${
                      isActive && !item.fillOnActive ? "stroke-[2.4]" : "stroke-[1.8]"
                    }`}
                  />
                  <span className="hidden lg:inline">{item.label}</span>
                </Link>
              );
            })}

            <div className="pt-4">
              <p className="hidden lg:block px-3 pb-1.5 text-xs font-medium text-[#737373] dark:text-[#a8a8a8]">
                Create new
              </p>
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                title="Create Wrap"
                className="flex w-full items-center justify-center lg:justify-start gap-3.5 rounded-lg p-3 lg:px-3 lg:py-2.5 text-[15px] font-normal text-[#262626] dark:text-[#f5f5f5] hover:bg-[#f5f5f5] dark:hover:bg-[#121212] transition-colors cursor-pointer"
              >
                <CreateWrapIcon className="h-6 w-6 shrink-0 stroke-[1.8]" />
                <span className="hidden lg:inline">Create Wrap</span>
              </button>

              <Link
                href="/demo/report"
                prefetch
                onClick={() => {
                  if (pathname !== "/demo/report") setPendingHref("/demo/report");
                }}
                title="Demo Wrap"
                className={`mt-1 flex w-full items-center justify-center lg:justify-start gap-3.5 rounded-lg p-3 lg:px-3 lg:py-2.5 text-[15px] transition-all duration-200 ease-out active:scale-[0.97] ${
                  currentPath.startsWith("/demo")
                    ? "font-medium text-[#262626] dark:text-[#f5f5f5] bg-[#fafafa] dark:bg-[#121212]"
                    : "font-normal text-[#262626] dark:text-[#f5f5f5] hover:bg-[#f5f5f5] dark:hover:bg-[#121212]"
                }`}
              >
                <Play
                  className={`h-6 w-6 shrink-0 ${
                    currentPath.startsWith("/demo") ? "stroke-[2.4]" : "stroke-[1.8]"
                  }`}
                />
                <span className="hidden lg:inline">Demo Wrap</span>
              </Link>
            </div>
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
          const isActive =
            item.href === "/my-wrap"
              ? currentPath === "/my-wrap" || currentPath.startsWith("/report")
              : currentPath === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch
              onClick={() => {
                if (item.href !== pathname) setPendingHref(item.href);
              }}
              aria-label={item.label}
              className="p-2 text-[#262626] dark:text-[#f5f5f5] transition-transform duration-150 active:scale-90"
            >
              <Icon
                {...(item.fillOnActive ? { filled: isActive } : {})}
                className={`h-6 w-6 ${
                  isActive && !item.fillOnActive ? "stroke-[2.4]" : "stroke-[1.8]"
                }`}
              />
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          aria-label="Create Wrap"
          className="p-2 text-[#262626] dark:text-[#f5f5f5] cursor-pointer"
        >
          <CreateWrapIcon className="h-6 w-6 stroke-[1.8]" />
        </button>
      </nav>

      {/* Create New Wrap Modal Overlay */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setCreateOpen(false)}
        >
          <button
            type="button"
            onClick={() => setCreateOpen(false)}
            aria-label="Close"
            className="fixed right-4 top-4 z-50 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto overscroll-contain scrollbar-none [&::-webkit-scrollbar]:hidden rounded-2xl border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#1a1a1a] shadow-2xl"
          >
            <div className="flex items-center justify-center border-b border-[#dbdbdb] dark:border-[#262626] px-4 py-3">
              <h2 className="text-sm font-semibold text-[#262626] dark:text-[#f5f5f5]">
                Create new Wrap
              </h2>
            </div>
            <div className="p-5 sm:p-6">
              <ExportUploadZone
                embedded
                yearFilter={selectedYear}
                onYearChange={setSelectedYear}
                onReportReady={(report) => {
                  setPublicProfile(null);
                  setWrappedReport(report);
                  setCreateOpen(false);
                  router.push("/report");
                }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
