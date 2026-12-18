"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Card, SectionHeader } from "@/components";
import { FAQ_ITEMS } from "@/constants";

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <Card className="space-y-4">
      <SectionHeader title="Frequently Asked Questions" />
      <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.question} className="py-3 first:pt-0 last:pb-0">
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
              >
                <span className="text-sm font-semibold text-neutral-900 dark:text-white">
                  {item.question}
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-neutral-500 transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {isOpen && (
                <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  {item.answer}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
