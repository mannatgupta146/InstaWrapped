"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart2, Home, Moon, Plus, Search, Sun } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/search", label: "Search username", icon: Search },
  { href: "/create", label: "Create Wrapped", icon: Plus },
  { href: "/report", label: "My report", icon: BarChart2 },
];

export function SidebarNav() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();

  return (
    <>
      {/* Desktop / Tablet Left Sidebar */}
      <aside className="hidden sm:flex fixed inset-y-0 left-0 z-30 w-[72px] lg:w-[220px] flex-col justify-between border-r border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-black px-2.5 lg:px-3 py-6">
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
          {theme === "dark" ? (
            <>
              <Sun className="h-6 w-6 shrink-0 stroke-[1.8]" />
              <span className="hidden lg:inline">Light</span>
            </>
          ) : (
            <>
              <Moon className="h-6 w-6 shrink-0 stroke-[1.8]" />
              <span className="hidden lg:inline">Dark</span>
            </>
          )}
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
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          <span>{theme === "dark" ? "Light" : "Dark"}</span>
        </button>
      </header>

      <nav className="sm:hidden fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-black py-2">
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
