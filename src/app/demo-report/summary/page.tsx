"use client";

import React from "react";
import { SummaryPosterBuilder } from "@/app/report/_components/SummaryPosterBuilder";

export default function DemoReportSummaryPage() {
  return <SummaryPosterBuilder basePath="/demo-report" demoMode />;
}
