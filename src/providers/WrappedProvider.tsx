"use client";

import React from "react";
import { WrappedStoreContext, useWrappedStoreProvider } from "@/store/wrappedStore";

export function WrappedProvider({ children }: { children: React.ReactNode }) {
  const value = useWrappedStoreProvider();
  return (
    <WrappedStoreContext.Provider value={value}>
      {children}
    </WrappedStoreContext.Provider>
  );
}
