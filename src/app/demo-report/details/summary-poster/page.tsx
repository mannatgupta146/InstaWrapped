"use client";

import React from "react";
import { SummaryPosterBuilder } from "@/app/report/_components/SummaryPosterBuilder";

export default function DemoReportSummaryPosterPage() {
  return <SummaryPosterBuilder basePath="/demo-report" demoMode />;
}
