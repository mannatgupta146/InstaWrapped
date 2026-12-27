import React from "react";
import Link from "next/link";
import { SidebarNav } from "./SidebarNav";

export function AppShell({
  children,
  wide = false,
}: {
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="min-h-screen overflow-x-clip bg-white dark:bg-black text-[#262626] dark:text-[#f5f5f5]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#0095f6] focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>
      <SidebarNav />
      <main
        id="main-content"
        className="sm:pl-18 lg:pl-55 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:pb-12"
      >
        <div
          className={`mx-auto w-full ${
            wide ? "max-w-7xl" : "max-w-3xl"
          } space-y-6 sm:space-y-8 px-3 sm:px-6 pt-4 sm:pt-6 animate-page-enter`}
        >
          {children}
          <footer className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 pt-2 pb-4 text-center text-[11px] text-[#525252] dark:text-[#a8a8a8]">
            <span>Not affiliated with Instagram or Meta.</span>
            <Link href="/privacy" className="underline hover:text-[#262626] dark:hover:text-[#f5f5f5]">
              Privacy
            </Link>
            <Link href="/about" className="underline hover:text-[#262626] dark:hover:text-[#f5f5f5]">
              About
            </Link>
          </footer>
        </div>
      </main>
    </div>
  );
}
