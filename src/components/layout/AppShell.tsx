import React from "react";
import { SidebarNav } from "./SidebarNav";

export function AppShell({
  children,
  wide = false,
}: {
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="min-h-screen bg-white dark:bg-black text-[#262626] dark:text-[#f5f5f5]">
      <SidebarNav />
      <main className="sm:pl-18 lg:pl-55 pb-20 sm:pb-12">
        <div
          className={`mx-auto w-full ${
            wide ? "max-w-6xl" : "max-w-3xl"
          } space-y-8 px-4 sm:px-6 pt-6`}
        >
          {children}
        </div>
      </main>
    </div>
  );
}
