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
    <div className="min-h-screen overflow-x-hidden bg-white dark:bg-black text-[#262626] dark:text-[#f5f5f5]">
      <SidebarNav />
      <main className="sm:pl-18 lg:pl-55 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:pb-12">
        <div
          className={`mx-auto w-full ${
            wide ? "max-w-7xl" : "max-w-3xl"
          } space-y-6 sm:space-y-8 px-3 sm:px-6 pt-4 sm:pt-6 animate-page-enter`}
        >
          {children}
        </div>
      </main>
    </div>
  );
}
