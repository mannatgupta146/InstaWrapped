export interface ReelStep {
  step: number;
  title: string;
  caption: string;
}

export type VoiceGender = "female" | "male";

export const STEP_DURATION_MS = 3400;

export const MOBILE_REEL_STEPS: ReelStep[] = [
  {
    step: 1,
    title: "Open Profile & Tap Menu",
    caption: "Open Instagram, go to your profile and tap the top-right menu.",
  },
  {
    step: 2,
    title: "Tap Meta Account",
    caption: "Tap Meta Account right at the top of Settings.",
  },
  {
    step: 3,
    title: "Your information & permissions",
    caption: "Tap Your information and permissions.",
  },
  {
    step: 4,
    title: "Tap Create export",
    caption: "Open Export your information and tap Create export.",
  },
  {
    step: 5,
    title: "Pick Instagram & Export to device",
    caption: "Pick your Instagram account and choose Export to device.",
  },
  {
    step: 6,
    title: "Customise Info (Untick Media)",
    caption: "Untick Media so your download stays small and fast.",
  },
  {
    step: 7,
    title: "Pick Date Range & JSON Format",
    caption: "Set Format to JSON, pick your date range and tap Start export.",
  },
  {
    step: 8,
    title: "Download & Upload Here",
    caption:
      "When ready, tap Download and upload the ZIP file on this website.",
  },
];

export const DESKTOP_REEL_STEPS: ReelStep[] = [
  {
    step: 1,
    title: "Search & Open Instagram",
    caption: "Search for Instagram in your browser and open instagram.com.",
  },
  {
    step: 2,
    title: "Click More",
    caption: "Log in and click More in the bottom-left sidebar.",
  },
  {
    step: 3,
    title: "Click Meta Account",
    caption: "In Settings, click Meta Account at the top left.",
  },
  {
    step: 4,
    title: "Your information and permissions",
    caption: "Click Your information and permissions in the left menu.",
  },
  {
    step: 5,
    title: "Export your information",
    caption: "Click Export your information.",
  },
  {
    step: 6,
    title: "Click Create export",
    caption: "Click the blue Create export button.",
  },
  {
    step: 7,
    title: "Pick Instagram & Export to device",
    caption: "Pick your Instagram account and choose Export to device.",
  },
  {
    step: 8,
    title: "Set JSON, Start & Download",
    caption:
      "Untick Media, set Format to JSON, start export, then download and upload the ZIP on this website.",
  },
];
