import React from "react";

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export function Card({ children, className = "" }: CardProps) {
  return (
    <div
      className={`rounded-xl border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#000000] p-5 sm:p-6 ${className}`}
    >
      {children}
    </div>
  );
}
