"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Card } from "@/components";
import { FAQ_ITEMS } from "@/constants";

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <Card className="space-y-4">
      <div className="border-b border-neutral-200 dark:border-neutral-800 pb-3">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-300">
          Frequently Asked Questions
        </h2>
      </div>
      <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.question} className="py-3.5 first:pt-0 last:pb-0">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
              >
                <span className="text-sm sm:text-[15px] font-medium text-neutral-900 dark:text-neutral-300">
                  {item.question}
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-neutral-500 transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              <p
                className={
                  isOpen
                    ? "mt-2 text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed"
                    : "sr-only"
                }
              >
                {item.answer}
              </p>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
