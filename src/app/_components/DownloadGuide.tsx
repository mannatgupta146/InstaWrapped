"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Archive,
  ArrowLeft,
  AtSign,
  Bell,
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Film,
  Grid,
  Heart,
  History,
  Home,
  Infinity as InfinityIcon,
  KeyRound,
  Laptop,
  Lock,
  Menu,
  Pause,
  Play,
  Plus,
  Repeat2,
  Search,
  Send,
  Shield,
  Smartphone,
  UserCheck,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { Card, SectionHeader } from "@/components";

interface ReelStep {
  step: number;
  title: string;
  caption: string;
}

const STEP_DURATION_MS = 3400;

const MOBILE_REEL_STEPS: ReelStep[] = [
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
    caption: "When ready, tap Download and upload the ZIP file on this website.",
  },
];

const DESKTOP_REEL_STEPS: ReelStep[] = [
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

function DesktopBrowserBar({ url }: { url: string }) {
  return (
    <div className="flex items-center gap-2.5 border-b border-[#dbdbdb] bg-[#f1f3f4] px-3.5 py-2 dark:border-[#2c2f36] dark:bg-[#202124]">
      <div className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
      </div>
      <div className="flex flex-1 items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[10px] text-[#5f6368] shadow-2xs dark:bg-[#292a2d] dark:text-[#bdc1c6]">
        <Lock className="h-3 w-3 shrink-0 text-[#5f6368] dark:text-[#9aa0a6]" />
        <span className="truncate">{url}</span>
      </div>
    </div>
  );
}

function DesktopScreen({ step }: { step: number }) {
  if (step === 1) {
    return (
      <div className="flex flex-1 flex-col bg-white text-[10.5px] dark:bg-[#1f1f1f]">
        <DesktopBrowserBar url="google.com/search?q=instagram" />
        <div className="flex flex-1 flex-col gap-4 p-5 sm:p-6">
          <div className="flex items-center gap-3.5 border-b border-[#ebebeb] pb-3.5 dark:border-[#3c4043]">
            <span className="font-bold text-base tracking-tight text-[#4285f4]">
              G<span className="text-[#ea4335]">o</span>
              <span className="text-[#fbbc05]">o</span>
              <span className="text-[#4285f4]">g</span>
              <span className="text-[#34a853]">l</span>
              <span className="text-[#ea4335]">e</span>
            </span>
            <div className="flex flex-1 max-w-md items-center justify-between rounded-full border border-[#dfe1e5] bg-white px-3.5 py-1.5 text-[11px] text-[#202124] shadow-2xs dark:border-[#3c4043] dark:bg-[#303134] dark:text-[#e8eaed]">
              <span>instagram</span>
              <Search className="h-3.5 w-3.5 text-[#8ab4f8]" />
            </div>
          </div>

          <div className="max-w-md space-y-4">
            <div
              style={TARGET_ANIM}
              className="ig-anim relative rounded-xl border border-[#0095f6]/60 bg-[#0095f6]/6 p-3 dark:bg-[#0095f6]/10"
            >
              <div className="flex items-center gap-2.5">
                <InstagramLogo className="h-5 w-5 shrink-0" />
                <div>
                  <p className="text-[9px] text-[#4d5156] dark:text-[#bdc1c6]">
                    https://www.instagram.com
                  </p>
                  <p className="font-semibold text-sm text-[#1a0dab] dark:text-[#8ab4f8]">
                    Instagram
                  </p>
                </div>
              </div>
              <p className="mt-1.5 text-[10px] text-[#4d5156] dark:text-[#bdc1c6]">
                Create an account or log in to Instagram. Share what you are
                into with the people who get you.
              </p>
              <TapIndicator className="left-28 top-8" />
            </div>

            <div className="space-y-3 border-t border-[#efefef] pt-3 opacity-65 dark:border-[#3c4043]">
              <div>
                <p className="text-xs font-medium text-[#1a0dab] dark:text-[#8ab4f8]">
                  Create new account
                </p>
                <p className="text-[9.5px] text-[#4d5156] dark:text-[#bdc1c6]">
                  Welcome back to Instagram. Sign in to check out what your
                  friends have been sharing.
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#1a0dab] dark:text-[#8ab4f8]">
                  Instagram (@instagram)
                </p>
                <p className="text-[9.5px] text-[#4d5156] dark:text-[#bdc1c6]">
                  Official Instagram account updates and community highlights.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (step === 2) {
    return (
      <div className="flex flex-1 flex-col bg-white text-[10px] dark:bg-black">
        <DesktopBrowserBar url="instagram.com" />
        <div className="flex flex-1 min-h-0">
          <div className="relative flex w-36 shrink-0 flex-col justify-between border-r border-[#dbdbdb] p-3 dark:border-[#262626]">
            <div className="space-y-2.5">
              <InstagramLogo className="h-5 w-5" />
              <div className="space-y-2 pt-1 text-[10px] text-[#262626] dark:text-[#f5f5f5]">
                <div className="flex items-center gap-2.5 font-semibold">
                  <Home className="h-3.5 w-3.5" />
                  <span>Home</span>
                </div>
                <div className="flex items-center gap-2.5 text-[#737373]">
                  <Film className="h-3.5 w-3.5" />
                  <span>Reels</span>
                </div>
                <div className="flex items-center gap-2.5 text-[#737373]">
                  <Send className="h-3.5 w-3.5" />
                  <span>Messages</span>
                </div>
                <div className="flex items-center gap-2.5 text-[#737373]">
                  <Search className="h-3.5 w-3.5" />
                  <span>Search</span>
                </div>
              </div>
            </div>

            {/* More Popover Overlay on Sidebar */}
            <div className="absolute bottom-12 left-2.5 z-20 w-40 rounded-xl border border-[#dbdbdb] bg-white p-1.5 shadow-xl dark:border-[#363636] dark:bg-[#262626]">
              <div className="flex items-center justify-between rounded-lg bg-[#0095f6]/12 px-2.5 py-1.5 font-semibold text-[9.5px] text-[#262626] dark:text-[#f5f5f5]">
                <span>Settings</span>
                <ChevronRight className="h-3 w-3 text-[#0095f6]" />
              </div>
              <div className="px-2.5 py-1.5 text-[9px] text-[#737373] dark:text-[#a8a8a8]">
                Your activity
              </div>
              <div className="px-2.5 py-1.5 text-[9px] text-[#737373] dark:text-[#a8a8a8]">
                Saved
              </div>
              <div className="px-2.5 py-1.5 text-[9px] text-[#737373] dark:text-[#a8a8a8]">
                Switch appearance
              </div>
            </div>

            <div
              style={TARGET_ANIM}
              className="ig-anim relative flex items-center gap-2.5 rounded-lg bg-[#0095f6]/12 px-2.5 py-2 font-semibold text-[#262626] ring-1 ring-[#0095f6] dark:text-[#f5f5f5]"
            >
              <Menu className="h-4 w-4" />
              <span>More</span>
              <TapIndicator className="right-3 top-1/2" />
            </div>
          </div>

          <div className="flex flex-1 flex-col gap-3 p-4">
            <div className="flex gap-2.5">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-9 w-9 rounded-full bg-linear-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] p-0.5"
                >
                  <div className="h-full w-full rounded-full bg-neutral-200 dark:bg-neutral-800" />
                </div>
              ))}
            </div>
            <div className="mx-auto w-full max-w-xs flex-1 rounded-xl border border-[#efefef] bg-[#fafafa] dark:border-[#262626] dark:bg-[#121212]" />
          </div>

          <div className="hidden sm:flex w-44 shrink-0 flex-col gap-3 border-l border-[#efefef] p-4 dark:border-[#262626]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-full bg-linear-to-br from-sky-200 to-emerald-200 dark:from-sky-900 dark:to-emerald-900" />
                <div>
                  <p className="font-semibold text-[9.5px] text-[#262626] dark:text-[#f5f5f5]">
                    your_handle
                  </p>
                  <p className="text-[8px] text-[#737373]">Your Name</p>
                </div>
              </div>
              <span className="text-[8.5px] font-semibold text-[#0095f6]">
                Switch
              </span>
            </div>
            <p className="text-[9px] font-semibold text-[#737373]">
              Suggested for you
            </p>
            <div className="space-y-2 opacity-60">
              {[1, 2, 3].map((n) => (
                <div key={n} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-6 w-6 rounded-full bg-neutral-200 dark:bg-neutral-800" />
                    <div className="h-2 w-16 rounded bg-neutral-200 dark:bg-neutral-800" />
                  </div>
                  <span className="text-[8px] font-semibold text-[#0095f6]">
                    Follow
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (step === 3) {
    return (
      <div className="flex flex-1 flex-col bg-white text-[9px] dark:bg-black">
        <DesktopBrowserBar url="instagram.com/accounts/edit/" />
        <div className="flex flex-1 min-h-0">
          <div className="w-44 shrink-0 space-y-2 border-r border-[#dbdbdb] p-3 dark:border-[#262626]">
            <p className="font-bold text-[11px] text-[#262626] dark:text-[#f5f5f5]">
              Settings
            </p>
            <div className="rounded-md bg-[#efefef] px-2 py-1 text-[8px] text-[#737373] dark:bg-[#262626]">
              Search
            </div>
            <p className="text-[7.5px] font-semibold text-[#737373]">
              Your account
            </p>
            <div
              style={TARGET_ANIM}
              className="ig-anim relative rounded-lg border border-[#0095f6] bg-[#0095f6]/10 p-2"
            >
              <div className="flex items-center gap-1.5 font-semibold text-[9px] text-[#262626] dark:text-[#f5f5f5]">
                <InfinityIcon className="h-3.5 w-3.5 text-[#0064e0]" />
                <span>Meta Account</span>
              </div>
              <p className="mt-0.5 text-[7px] text-[#737373] dark:text-[#a8a8a8]">
                Password, security &amp; personal details
              </p>
              <TapIndicator className="right-4 top-1/2" />
            </div>
            <div className="space-y-1.5 pt-1 text-[8.5px] text-[#737373]">
              <div className="rounded-md bg-[#efefef] px-2 py-1.5 font-medium text-[#262626] dark:bg-[#262626] dark:text-[#f5f5f5]">
                Edit profile
              </div>
              <p className="px-2">Notifications</p>
            </div>
          </div>

          <div className="flex-1 space-y-2.5 p-3.5">
            <p className="font-bold text-[11px] text-[#262626] dark:text-[#f5f5f5]">
              Edit profile
            </p>
            <div className="flex items-center justify-between rounded-xl bg-[#fafafa] p-2.5 dark:bg-[#121212]">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-full bg-linear-to-br from-sky-200 to-emerald-200 dark:from-sky-900 dark:to-emerald-900" />
                <div>
                  <p className="font-semibold text-[9px] text-[#262626] dark:text-[#f5f5f5]">
                    your_handle
                  </p>
                  <p className="text-[7.5px] text-[#737373]">Your Name</p>
                </div>
              </div>
              <span className="rounded-lg bg-[#0095f6] px-2.5 py-1 font-semibold text-[8px] text-white">
                Change photo
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (step === 4) {
    return (
      <div className="flex flex-1 flex-col bg-[#f3f5f8] text-[9px] dark:bg-[#18191a]">
        <DesktopBrowserBar url="accountscenter.instagram.com" />
        <div className="flex flex-1 min-h-0">
          <div className="w-44 shrink-0 space-y-2 border-r border-[#dbdbdb] p-3 dark:border-[#2c2f36]">
            <div className="flex items-center gap-1 font-bold text-[10px] text-[#262626] dark:text-[#f5f5f5]">
              <InfinityIcon className="h-3.5 w-3.5 text-[#0064e0]" />
              <span>Meta Account</span>
            </div>
            <div className="space-y-1 pt-1 text-[8px]">
              <div className="rounded-lg bg-white px-2 py-1.5 font-medium text-[#262626] dark:bg-[#2c2f36] dark:text-[#f5f5f5]">
                Home
              </div>
              <div className="px-2 py-1 text-[#737373] dark:text-[#a8a8a8]">
                Login and security
              </div>
              <div
                style={TARGET_ANIM}
                className="ig-anim relative rounded-lg bg-[#0095f6]/12 px-2 py-1.5 font-semibold text-[#262626] ring-1 ring-[#0095f6] dark:text-[#f5f5f5]"
              >
                Your information and permissions
                <TapIndicator className="right-3 top-1/2" />
              </div>
              <div className="px-2 py-1 text-[#737373] dark:text-[#a8a8a8]">
                Ad preferences
              </div>
            </div>
          </div>
          <div className="flex-1 space-y-2 p-3.5">
            <div className="rounded-xl border border-[#0095f6]/40 bg-[#e7effa] p-2.5 dark:bg-[#1b2738]">
              <p className="font-semibold text-[9px] text-[#262626] dark:text-[#f5f5f5]">
                About your Meta Account
              </p>
              <p className="text-[7.5px] text-[#737373] dark:text-[#a8a8a8]">
                Manage your settings across Meta apps in one place.
              </p>
            </div>
            <div className="rounded-xl bg-white p-2.5 dark:bg-[#242526]">
              <p className="font-semibold text-[9px] text-[#262626] dark:text-[#f5f5f5]">
                your_handle
              </p>
              <p className="text-[7.5px] text-[#737373]">2 profiles</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (step === 5) {
    return (
      <div className="flex flex-1 flex-col bg-[#f3f5f8] text-[9px] dark:bg-[#18191a]">
        <DesktopBrowserBar url="accountscenter.instagram.com/info_and_permissions/" />
        <div className="flex flex-1 min-h-0">
          <div className="w-40 shrink-0 space-y-1.5 border-r border-[#dbdbdb] p-3 text-[8px] dark:border-[#2c2f36]">
            <p className="font-bold text-[10px] text-[#262626] dark:text-[#f5f5f5]">
              Meta Account
            </p>
            <p className="px-2 py-1 text-[#737373]">Home</p>
            <div className="rounded-lg bg-white px-2 py-1.5 font-semibold text-[#262626] dark:bg-[#2c2f36] dark:text-[#f5f5f5]">
              Your information &amp; permissions
            </div>
          </div>
          <div className="flex-1 space-y-2 p-3.5">
            <p className="font-bold text-[11px] text-[#262626] dark:text-[#f5f5f5]">
              Your information and permissions
            </p>
            <div className="divide-y divide-[#efefef] rounded-xl bg-white px-3 dark:divide-[#2c2f36] dark:bg-[#242526]">
              <div
                style={TARGET_ANIM}
                className="ig-anim relative flex items-center justify-between rounded-lg bg-[#0095f6]/10 px-2 py-2.5 ring-1 ring-[#0095f6]"
              >
                <span className="font-semibold text-[9px] text-[#262626] dark:text-[#f5f5f5]">
                  Export your information
                </span>
                <ChevronRight className="h-3 w-3 text-[#0095f6]" />
                <TapIndicator className="right-6 top-1/2" />
              </div>
              <div className="flex items-center justify-between px-2 py-2 text-[#737373]">
                <span className="text-[8.5px]">Search history</span>
                <ChevronRight className="h-3 w-3" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (step === 6) {
    return (
      <div className="flex flex-1 flex-col bg-[#e5e7eb] text-[9px] dark:bg-[#111214]">
        <DesktopBrowserBar url="accountscenter.instagram.com/info_and_permissions/dyi/" />
        <div className="flex flex-1 items-center justify-center p-3">
          <div className="w-full max-w-xs space-y-2.5 rounded-2xl bg-white p-3.5 shadow-lg dark:bg-[#242526]">
            <p className="font-bold text-[11px] text-[#262626] dark:text-[#f5f5f5]">
              Export your information
            </p>
            <p className="text-[7.5px] text-[#737373] dark:text-[#a8a8a8]">
              Export a copy of your information to your device.
            </p>
            <button
              type="button"
              style={TARGET_ANIM}
              className="ig-anim relative w-full rounded-full bg-[#0064e0] py-1.5 font-semibold text-[9px] text-white"
            >
              Create export
              <TapIndicator className="left-1/2 top-1/2" />
            </button>
            <div className="rounded-lg border border-[#efefef] p-2 text-[8px] text-[#737373] dark:border-[#3c4043]">
              Available downloads appear below once ready.
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (step === 7) {
    return (
      <div className="flex flex-1 flex-col bg-[#e5e7eb] text-[9px] dark:bg-[#111214]">
        <DesktopBrowserBar url="accountscenter.instagram.com/info_and_permissions/dyi/" />
        <div className="flex flex-1 items-center justify-center p-3">
          <div className="w-full max-w-xs space-y-2 rounded-2xl bg-white p-3.5 shadow-lg dark:bg-[#242526]">
            <p className="text-[7.5px] text-[#737373]">
              your_handle · Instagram
            </p>
            <p className="font-bold text-[11px] text-[#262626] dark:text-[#f5f5f5]">
              Choose where to export
            </p>
            <div className="divide-y divide-[#efefef] rounded-xl border border-[#efefef] dark:divide-[#3c4043] dark:border-[#3c4043]">
              <div
                style={TARGET_ANIM}
                className="ig-anim relative flex items-center justify-between rounded-lg bg-[#0095f6]/10 px-2.5 py-2.5 ring-1 ring-[#0095f6]"
              >
                <span className="font-semibold text-[9px] text-[#262626] dark:text-[#f5f5f5]">
                  Export to device
                </span>
                <ChevronRight className="h-3 w-3 text-[#0095f6]" />
                <TapIndicator className="right-6 top-1/2" />
              </div>
              <div className="flex items-center justify-between px-2.5 py-2 text-[#737373]">
                <span className="text-[8.5px]">Export to external service</span>
                <ChevronRight className="h-3 w-3" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col bg-[#e5e7eb] text-[9px] dark:bg-[#111214]">
      <DesktopBrowserBar url="accountscenter.instagram.com/info_and_permissions/dyi/" />
      <div className="flex flex-1 items-center justify-center p-3">
        <div className="w-full max-w-xs space-y-2 rounded-2xl bg-white p-3.5 shadow-lg dark:bg-[#242526]">
          <p className="font-bold text-[11px] text-[#262626] dark:text-[#f5f5f5]">
            Confirm your export
          </p>
          <div className="divide-y divide-[#efefef] rounded-xl border border-[#efefef] px-2.5 text-[8px] dark:divide-[#3c4043] dark:border-[#3c4043]">
            <div className="flex justify-between py-1.5">
              <span className="text-[#737373]">Media</span>
              <span className="font-semibold text-amber-600 dark:text-amber-400">
                Unticked
              </span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-[#737373]">Format</span>
              <span className="font-bold text-[#0064e0] dark:text-[#66b2ff]">
                JSON
              </span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-[#737373]">Date range</span>
              <span className="font-semibold text-[#262626] dark:text-[#f5f5f5]">
                Last year / All time
              </span>
            </div>
          </div>
          <button
            type="button"
            style={TARGET_ANIM}
            className="ig-anim relative w-full rounded-full bg-[#0064e0] py-1.5 font-semibold text-[9px] text-white"
          >
            Start export
            <TapIndicator className="left-1/2 top-1/2" />
          </button>
        </div>
      </div>
    </div>
  );
}

function TapIndicator({
  className = "left-1/2 top-1/2",
}: {
  className?: string;
}) {
  return (
    <span
      className={`pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 ${className}`}
    >
      <span className="relative flex h-8 w-8 items-center justify-center">
        {/* Soft expanding tap ripple */}
        <span
          className="ig-anim absolute inset-0 rounded-full border border-[#0095f6]/60 bg-[#0095f6]/12"
          style={{
            animation: "igTapRipple 2.2s cubic-bezier(0.22, 1, 0.36, 1) infinite",
          }}
        />
        {/* Clean frosted touch halo */}
        <span
          className="ig-anim relative flex h-5.5 w-5.5 items-center justify-center rounded-full bg-[#0095f6]/25 ring-1 ring-[#0095f6]/50 backdrop-blur-[1px]"
          style={{
            animation: "igTapPuck 2.2s cubic-bezier(0.22, 1, 0.36, 1) infinite",
          }}
        >
          <span className="h-2.5 w-2.5 rounded-full bg-white shadow-[0_1px_6px_rgba(0,149,246,0.55)]" />
        </span>
      </span>
    </span>
  );
}

const TARGET_ANIM: React.CSSProperties = {
  animation: "igTargetPress 2.2s cubic-bezier(0.22, 1, 0.36, 1) infinite",
};

function InstagramLogo({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="none"
    >
      <defs>
        <linearGradient id="igLogoGrad" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#f09433" />
          <stop offset="25%" stopColor="#e6683c" />
          <stop offset="50%" stopColor="#dc2743" />
          <stop offset="75%" stopColor="#cc2366" />
          <stop offset="100%" stopColor="#bc1888" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="20" height="20" rx="5.5" fill="url(#igLogoGrad)" />
      <rect
        x="5.5"
        y="5.5"
        width="13"
        height="13"
        rx="3.5"
        stroke="white"
        strokeWidth="1.6"
      />
      <circle cx="12" cy="12" r="3" stroke="white" strokeWidth="1.6" />
      <circle cx="16.2" cy="7.8" r="0.9" fill="white" />
    </svg>
  );
}

function format12HourTime(date: Date): string {
  return date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function StatusBar() {
  const [timeStr, setTimeStr] = useState("12:00 PM");

  useEffect(() => {
    const update = () => setTimeStr(format12HourTime(new Date()));
    update();
    const id = window.setInterval(update, 15000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="flex items-center justify-between px-5 pt-2 pb-1.5 text-[8px] font-semibold text-[#262626] dark:text-[#f5f5f5]">
      <span className="tabular-nums">{timeStr}</span>
      <div className="flex h-3.5 w-16 items-center justify-end rounded-full bg-black px-1.5 dark:bg-[#1c1c1e]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#1a1a2e] ring-1 ring-white/15" />
      </div>
      <div className="flex items-center gap-1">
        <span className="text-[7px] font-bold">5G</span>
        <span className="inline-flex h-2 w-3.5 items-center rounded-xs border border-current p-px">
          <span className="h-full w-2.5 rounded-[1px] bg-current" />
        </span>
      </div>
    </div>
  );
}

function PhoneScreen({ step }: { step: number }) {
  if (step === 1) {
    return (
      <div className="relative flex flex-1 flex-col justify-between bg-white px-2.5 pt-1 pb-2 text-[9px] dark:bg-black">
        <div className="space-y-2">
          {/* IG Profile Top Bar */}
          <div className="flex items-center justify-between">
            <Plus className="h-3.5 w-3.5 text-[#262626] dark:text-[#f5f5f5]" />
            <div className="flex items-center gap-1 font-bold text-[10px] text-[#262626] dark:text-[#f5f5f5]">
              <Lock className="h-2.5 w-2.5" />
              <span>your_handle</span>
              <ChevronDown className="h-2.5 w-2.5" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#ff3040]" />
            </div>
            <div className="flex items-center gap-2">
              <AtSign className="h-3.5 w-3.5 text-[#262626] dark:text-[#f5f5f5]" />
              <div
                style={TARGET_ANIM}
                className="ig-anim relative rounded-md bg-[#0095f6]/12 p-1 ring-1 ring-[#0095f6]/40"
              >
                <Menu className="h-3.5 w-3.5 text-[#262626] dark:text-[#f5f5f5]" />
                <TapIndicator className="left-1/2 top-1/2" />
              </div>
            </div>
          </div>

          {/* Avatar + Note Bubble + Stats */}
          <div className="flex items-center gap-2.5 pt-1">
            <div className="relative shrink-0">
              <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-[#dbdbdb] bg-white px-1.5 py-0.5 text-[6px] text-[#737373] shadow-xs dark:border-[#363636] dark:bg-[#262626] dark:text-[#a8a8a8]">
                Your thoughts...
              </div>
              <div className="h-11 w-11 rounded-full bg-linear-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] p-0.5">
                <div className="h-full w-full rounded-full bg-linear-to-br from-sky-200 to-emerald-200 dark:from-sky-900 dark:to-emerald-900" />
              </div>
              <span className="absolute right-0 bottom-0 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-white bg-[#262626] text-[8px] font-bold text-white dark:border-black">
                +
              </span>
            </div>
            <div className="flex-1 space-y-1">
              <p className="font-bold text-[9px] text-[#262626] dark:text-[#f5f5f5]">
                Your Name
              </p>
              <div className="grid grid-cols-3 text-center leading-tight">
                <div>
                  <p className="font-bold text-[9px] text-[#262626] dark:text-[#f5f5f5]">
                    12
                  </p>
                  <p className="text-[7px] text-[#737373] dark:text-[#a8a8a8]">
                    posts
                  </p>
                </div>
                <div>
                  <p className="font-bold text-[9px] text-[#262626] dark:text-[#f5f5f5]">
                    395
                  </p>
                  <p className="text-[7px] text-[#737373] dark:text-[#a8a8a8]">
                    followers
                  </p>
                </div>
                <div>
                  <p className="font-bold text-[9px] text-[#262626] dark:text-[#f5f5f5]">
                    475
                  </p>
                  <p className="text-[7px] text-[#737373] dark:text-[#a8a8a8]">
                    following
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Bio + Action Buttons */}
          <div className="space-y-1.5">
            <p className="text-[7.5px] leading-tight text-[#262626] dark:text-[#f5f5f5]">
              Code, coffee &amp; late-night builds.
            </p>
            <div className="flex gap-1">
              <div className="flex-1 rounded-md bg-[#efefef] py-1 text-center text-[8px] font-semibold text-[#262626] dark:bg-[#262626] dark:text-[#f5f5f5]">
                Edit profile
              </div>
              <div className="flex-1 rounded-md bg-[#efefef] py-1 text-center text-[8px] font-semibold text-[#262626] dark:bg-[#262626] dark:text-[#f5f5f5]">
                Share profile
              </div>
              <div className="flex w-6 items-center justify-center rounded-md bg-[#efefef] dark:bg-[#262626]">
                <UserPlus className="h-2.5 w-2.5 text-[#262626] dark:text-[#f5f5f5]" />
              </div>
            </div>
          </div>

          {/* Highlights Row */}
          <div className="flex items-center gap-2.5 pt-0.5">
            <div className="flex flex-col items-center gap-0.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#dbdbdb] dark:border-[#363636]">
                <Plus className="h-3 w-3 text-[#262626] dark:text-[#f5f5f5]" />
              </div>
              <span className="text-[6.5px] text-[#737373] dark:text-[#a8a8a8]">
                New
              </span>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <div className="h-8 w-8 rounded-full border border-[#dbdbdb] bg-linear-to-br from-amber-200 to-rose-200 dark:border-[#363636] dark:from-amber-900 dark:to-rose-900" />
              <span className="text-[6.5px] text-[#737373] dark:text-[#a8a8a8]">
                Trips
              </span>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <div className="h-8 w-8 rounded-full border border-[#dbdbdb] bg-linear-to-br from-indigo-200 to-cyan-200 dark:border-[#363636] dark:from-indigo-900 dark:to-cyan-900" />
              <span className="text-[6.5px] text-[#737373] dark:text-[#a8a8a8]">
                2026
              </span>
            </div>
          </div>

          {/* Profile Tab Strip + 3-col Grid */}
          <div>
            <div className="grid grid-cols-4 border-b border-[#efefef] pb-1 dark:border-[#262626]">
              <div className="flex justify-center border-b-2 border-[#262626] pb-1 dark:border-[#f5f5f5]">
                <Grid className="h-3 w-3 text-[#262626] dark:text-[#f5f5f5]" />
              </div>
              <div className="flex justify-center pb-1">
                <Film className="h-3 w-3 text-[#a8a8a8]" />
              </div>
              <div className="flex justify-center pb-1">
                <Repeat2 className="h-3 w-3 text-[#a8a8a8]" />
              </div>
              <div className="flex justify-center pb-1">
                <UserCheck className="h-3 w-3 text-[#a8a8a8]" />
              </div>
            </div>
            <div className="mt-0.5 grid grid-cols-3 gap-0.5">
              <div className="aspect-square rounded-xs bg-linear-to-br from-emerald-300/70 to-sky-400/70 dark:from-emerald-900 dark:to-sky-900" />
              <div className="aspect-square rounded-xs bg-[#18181b]" />
              <div className="aspect-square rounded-xs bg-linear-to-br from-amber-200/80 to-orange-300/80 dark:from-amber-900 dark:to-orange-900" />
            </div>
          </div>
        </div>

        {/* Floating Pill Bottom Nav Bar */}
        <div className="mx-auto flex w-[92%] items-center justify-around rounded-full border border-[#dbdbdb] bg-white/95 py-1.5 shadow-sm dark:border-[#363636] dark:bg-[#1c1c1e]/95">
          <Home className="h-3 w-3 text-[#262626] dark:text-[#f5f5f5]" />
          <Film className="h-3 w-3 text-[#737373]" />
          <Send className="h-3 w-3 text-[#737373]" />
          <Search className="h-3 w-3 text-[#737373]" />
          <div className="h-3.5 w-3.5 rounded-full border border-[#262626] bg-linear-to-br from-sky-300 to-emerald-300 dark:border-white" />
        </div>
      </div>
    );
  }

  if (step === 2) {
    return (
      <div className="flex flex-1 flex-col gap-2 bg-[#f6f6f6] px-2.5 py-1.5 text-[9px] dark:bg-black">
        <div className="flex items-center gap-2">
          <ArrowLeft className="h-3.5 w-3.5 text-[#262626] dark:text-[#f5f5f5]" />
          <span className="font-bold text-[11px] text-[#262626] dark:text-[#f5f5f5]">
            Settings and activity
          </span>
        </div>

        <div className="flex items-center gap-1.5 rounded-lg bg-[#e9e9eb] px-2.5 py-1.5 text-[#737373] dark:bg-[#262626] dark:text-[#a8a8a8]">
          <Search className="h-3 w-3" />
          <span className="text-[9px]">Search</span>
        </div>

        <div className="space-y-1">
          <p className="px-0.5 text-[8px] font-semibold text-[#737373] dark:text-[#a8a8a8]">
            Your account
          </p>
          <div
            style={TARGET_ANIM}
            className="ig-anim relative flex items-center justify-between rounded-xl border border-[#0095f6] bg-white p-2.5 shadow-xs dark:bg-[#121212]"
          >
            <div className="flex items-center gap-2">
              <InfinityIcon className="h-4 w-4 text-[#262626] dark:text-[#f5f5f5]" />
              <div>
                <p className="font-semibold text-[10px] text-[#262626] dark:text-[#f5f5f5]">
                  Meta Account
                </p>
                <p className="text-[7px] leading-tight text-[#737373] dark:text-[#a8a8a8]">
                  Password, security, personal details
                </p>
              </div>
            </div>
            <ChevronRight className="h-3.5 w-3.5 text-[#737373]" />
            <TapIndicator className="right-6 top-1/2" />
          </div>
        </div>

        <div className="space-y-1 pt-0.5">
          <p className="px-0.5 text-[8px] font-semibold text-[#737373] dark:text-[#a8a8a8]">
            How you use Instagram
          </p>
          <div className="divide-y divide-[#efefef] rounded-xl bg-white px-2.5 dark:divide-[#262626] dark:bg-[#121212]">
            {[
              { icon: Bookmark, label: "Saved" },
              { icon: Archive, label: "Archive" },
              { icon: History, label: "Your activity" },
              { icon: Bell, label: "Notifications" },
              { icon: Clock, label: "Time management" },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between py-2"
              >
                <div className="flex items-center gap-2 text-[#262626] dark:text-[#f5f5f5]">
                  <row.icon className="h-3 w-3 text-[#737373] dark:text-[#a8a8a8]" />
                  <span className="text-[9px]">{row.label}</span>
                </div>
                <ChevronRight className="h-3 w-3 text-[#a8a8a8]" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (step === 3) {
    return (
      <div className="flex flex-1 flex-col gap-2 bg-[#f3f5f8] px-2.5 py-1.5 text-[9px] dark:bg-[#101216]">
        <div className="flex items-center justify-between">
          <X className="h-3.5 w-3.5 text-[#262626] dark:text-[#f5f5f5]" />
          <div className="flex items-center gap-1 font-bold text-[10px] text-[#262626] dark:text-[#f5f5f5]">
            <InfinityIcon className="h-3.5 w-3.5 text-[#0064e0]" />
            <span>Meta</span>
          </div>
          <span className="w-3.5" />
        </div>

        <div className="rounded-xl bg-[#e7effa] p-2 dark:bg-[#1b2738]">
          <p className="font-semibold text-[8.5px] text-[#262626] dark:text-[#f5f5f5]">
            About your Meta Account
          </p>
          <p className="text-[7px] text-[#555] dark:text-[#a8a8a8]">
            Manage connected experiences across apps.
          </p>
        </div>

        <div className="text-center">
          <p className="font-bold text-[12px] text-[#262626] dark:text-[#f5f5f5]">
            Meta Account
          </p>
          <p className="text-[7.5px] text-[#737373] dark:text-[#a8a8a8]">
            Control how your account works across Meta apps.
          </p>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-white px-2.5 py-2 shadow-xs dark:bg-[#1c1e22]">
          <div className="flex items-center gap-2">
            <div className="relative flex h-6 w-6 items-center justify-center rounded-full bg-linear-to-br from-sky-200 to-emerald-200 dark:from-sky-900 dark:to-emerald-900">
              <InstagramLogo className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-sm ring-1 ring-white dark:ring-[#1c1e22]" />
            </div>
            <div>
              <p className="font-semibold text-[9px] text-[#262626] dark:text-[#f5f5f5]">
                your_handle
              </p>
              <p className="text-[7px] text-[#737373] dark:text-[#a8a8a8]">
                2 profiles
              </p>
            </div>
          </div>
          <ChevronRight className="h-3 w-3 text-[#737373]" />
        </div>

        <div className="divide-y divide-[#efefef] rounded-xl bg-white px-2.5 shadow-xs dark:divide-[#2c2f36] dark:bg-[#1c1e22]">
          <div className="flex items-center justify-between py-2">
            <div className="flex items-center gap-2">
              <Shield className="h-3 w-3 text-[#737373]" />
              <div>
                <p className="text-[8.5px] text-[#262626] dark:text-[#f5f5f5]">
                  Login and security
                </p>
                <span className="inline-block rounded-full bg-[#e7effa] px-1.5 py-px text-[6.5px] font-medium text-[#0064e0] dark:bg-[#1b2738] dark:text-[#66b2ff]">
                  1 recommended action
                </span>
              </div>
            </div>
            <ChevronRight className="h-3 w-3 text-[#a8a8a8]" />
          </div>

          <div
            style={TARGET_ANIM}
            className="ig-anim relative flex items-center justify-between rounded-lg bg-[#0095f6]/10 px-1.5 py-2 ring-1 ring-[#0095f6]"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="h-3 w-3 text-[#0095f6]" />
              <span className="font-semibold text-[8.5px] text-[#262626] dark:text-[#f5f5f5]">
                Your information and permissions
              </span>
            </div>
            <ChevronRight className="h-3 w-3 text-[#0095f6]" />
            <TapIndicator className="right-6 top-1/2" />
          </div>

          <div className="flex items-center justify-between py-2 text-[#737373] dark:text-[#a8a8a8]">
            <span className="text-[8.5px]">Ad preferences</span>
            <ChevronRight className="h-3 w-3" />
          </div>
        </div>
      </div>
    );
  }

  if (step === 4) {
    return (
      <div className="flex flex-1 flex-col gap-2.5 bg-[#f3f5f8] px-2.5 py-1.5 text-[9px] dark:bg-[#101216]">
        <ArrowLeft className="h-3.5 w-3.5 text-[#262626] dark:text-[#f5f5f5]" />
        <p className="font-bold text-[12px] leading-tight text-[#262626] dark:text-[#f5f5f5]">
          Export your information
        </p>
        <p className="text-[8px] leading-relaxed text-[#737373] dark:text-[#a8a8a8]">
          Export a copy of your information to an external service or to your
          device.
        </p>

        <button
          type="button"
          style={TARGET_ANIM}
          className="ig-anim relative w-full rounded-full bg-[#0064e0] py-2 text-center font-semibold text-[9.5px] text-white shadow-sm"
        >
          Create export
          <TapIndicator className="left-1/2 top-1/2" />
        </button>

        <div className="grid grid-cols-2 border-b border-[#dbdbdb] text-center text-[8.5px] dark:border-[#2c2f36]">
          <span className="border-b-2 border-[#262626] pb-1 font-semibold text-[#262626] dark:border-[#f5f5f5] dark:text-[#f5f5f5]">
            Current activity
          </span>
          <span className="pb-1 text-[#737373] dark:text-[#a8a8a8]">
            Past activity
          </span>
        </div>

        <div className="rounded-xl bg-white p-2.5 shadow-xs dark:bg-[#1c1e22]">
          <p className="font-semibold text-[9px] text-[#262626] dark:text-[#f5f5f5]">
            Available downloads
          </p>
          <p className="mt-0.5 text-[7.5px] text-[#737373] dark:text-[#a8a8a8]">
            You will have 4 days to download files to your device once ready.
          </p>
        </div>
      </div>
    );
  }

  if (step === 5) {
    return (
      <div className="flex flex-1 flex-col gap-2.5 bg-[#f3f5f8] px-2.5 py-1.5 text-[9px] dark:bg-[#101216]">
        <ArrowLeft className="h-3.5 w-3.5 text-[#262626] dark:text-[#f5f5f5]" />
        <div>
          <p className="text-[7.5px] text-[#737373] dark:text-[#a8a8a8]">
            your_handle · Instagram
          </p>
          <p className="font-bold text-[12px] text-[#262626] dark:text-[#f5f5f5]">
            Choose where to export
          </p>
          <p className="mt-0.5 text-[7.5px] text-[#737373] dark:text-[#a8a8a8]">
            Export info directly to your device or an external service.
          </p>
        </div>

        <div className="divide-y divide-[#efefef] rounded-xl bg-white px-2.5 shadow-xs dark:divide-[#2c2f36] dark:bg-[#1c1e22]">
          <div
            style={TARGET_ANIM}
            className="ig-anim relative flex items-center justify-between rounded-lg bg-[#0095f6]/10 px-2 py-3 ring-1 ring-[#0095f6]"
          >
            <span className="font-semibold text-[9.5px] text-[#262626] dark:text-[#f5f5f5]">
              Export to device
            </span>
            <ChevronRight className="h-3.5 w-3.5 text-[#0095f6]" />
            <TapIndicator className="right-6 top-1/2" />
          </div>
          <div className="flex items-center justify-between px-2 py-3 text-[#737373] dark:text-[#a8a8a8]">
            <span className="text-[9.5px]">Export to external service</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </div>
        </div>
      </div>
    );
  }

  if (step === 6) {
    return (
      <div className="flex flex-1 flex-col gap-2 bg-[#f3f5f8] px-2.5 py-1.5 text-[9px] dark:bg-[#101216]">
        <ArrowLeft className="h-3.5 w-3.5 text-[#262626] dark:text-[#f5f5f5]" />
        <div>
          <p className="text-[7.5px] text-[#737373] dark:text-[#a8a8a8]">
            your_handle · Instagram
          </p>
          <p className="font-bold text-[12px] text-[#262626] dark:text-[#f5f5f5]">
            Customise information
          </p>
        </div>

        <div className="divide-y divide-[#efefef] rounded-xl bg-white px-2.5 shadow-xs dark:divide-[#2c2f36] dark:bg-[#1c1e22]">
          {[
            { label: "Followers & following", checked: true },
            { label: "Comments & likes", checked: true },
            { label: "Saved & stories", checked: true },
            { label: "Messages & searches", checked: true },
          ].map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between py-2"
            >
              <span className="text-[8.5px] text-[#262626] dark:text-[#f5f5f5]">
                {item.label}
              </span>
              <span className="flex h-3.5 w-3.5 items-center justify-center rounded bg-[#0064e0] text-white">
                <Check className="h-2.5 w-2.5" />
              </span>
            </div>
          ))}

          <div
            style={TARGET_ANIM}
            className="ig-anim relative flex items-center justify-between rounded-lg bg-amber-500/12 px-1.5 py-2 ring-1 ring-amber-500/70"
          >
            <div>
              <p className="font-semibold text-[8.5px] text-[#262626] dark:text-[#f5f5f5]">
                Media (photos &amp; videos)
              </p>
              <p className="text-[7px] font-medium text-amber-700 dark:text-amber-300">
                Keep unticked for small ZIP
              </p>
            </div>
            <span className="relative h-3.5 w-3.5 rounded border-2 border-[#737373]">
              <TapIndicator className="left-1/2 top-1/2" />
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (step === 7) {
    return (
      <div className="flex flex-1 flex-col justify-between bg-[#f3f5f8] px-2.5 py-1.5 text-[9px] dark:bg-[#101216]">
        <div className="space-y-2">
          <ArrowLeft className="h-3.5 w-3.5 text-[#262626] dark:text-[#f5f5f5]" />
          <div>
            <p className="text-[7.5px] text-[#737373] dark:text-[#a8a8a8]">
              your_handle · Instagram
            </p>
            <p className="font-bold text-[12px] text-[#262626] dark:text-[#f5f5f5]">
              Confirm your export
            </p>
          </div>

          <div className="divide-y divide-[#efefef] rounded-xl bg-white px-2.5 shadow-xs dark:divide-[#2c2f36] dark:bg-[#1c1e22]">
            <div className="flex items-center justify-between py-2">
              <span className="text-[8.5px] text-[#737373]">Date range</span>
              <span className="font-semibold text-[8.5px] text-[#262626] dark:text-[#f5f5f5]">
                Last year / All time
              </span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-[8.5px] text-[#737373]">Format</span>
              <span className="rounded-full bg-[#e7effa] px-2 py-0.5 font-bold text-[8px] text-[#0064e0] dark:bg-[#1b2738] dark:text-[#66b2ff]">
                JSON
              </span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-[8.5px] text-[#737373]">Media quality</span>
              <span className="font-semibold text-[8.5px] text-[#262626] dark:text-[#f5f5f5]">
                Lower quality
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-white p-2 shadow-xs dark:bg-[#1c1e22]">
            <p className="font-semibold text-[8px] text-[#262626] dark:text-[#f5f5f5]">
              Security check
            </p>
            <p className="text-[7px] text-[#737373] dark:text-[#a8a8a8]">
              Instagram may ask you to re-enter your password once before
              starting.
            </p>
          </div>
        </div>

        <button
          type="button"
          style={TARGET_ANIM}
          className="ig-anim relative w-full rounded-full bg-[#0064e0] py-2 text-center font-semibold text-[9.5px] text-white shadow-sm"
        >
          Start export
          <TapIndicator className="left-1/2 top-1/2" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-2 bg-[#f3f5f8] px-2.5 py-1.5 text-[9px] dark:bg-[#101216]">
      <ArrowLeft className="h-3.5 w-3.5 text-[#262626] dark:text-[#f5f5f5]" />
      <p className="font-bold text-[12px] text-[#262626] dark:text-[#f5f5f5]">
        Available downloads
      </p>
      <p className="text-[7.5px] leading-relaxed text-[#737373] dark:text-[#a8a8a8]">
        You will have 4 days to download files to your device.
      </p>

      <div className="space-y-2 rounded-xl bg-white p-2.5 shadow-xs dark:bg-[#1c1e22]">
        <div className="flex items-center gap-2">
          <div className="relative h-6 w-6 shrink-0 rounded-full bg-linear-to-br from-sky-200 to-emerald-200 dark:from-sky-900 dark:to-emerald-900">
            <InstagramLogo className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-sm ring-1 ring-white dark:ring-[#1c1e22]" />
          </div>
          <div>
            <p className="font-semibold text-[9.5px] text-[#262626] dark:text-[#f5f5f5]">
              your_handle (Instagram)
            </p>
            <p className="text-[7.5px] text-[#737373] dark:text-[#a8a8a8]">
              Export to device · Once · JSON
            </p>
          </div>
        </div>
        <div className="flex gap-1.5">
          <div
            style={TARGET_ANIM}
            className="ig-anim relative flex flex-1 items-center justify-center gap-1 rounded-full bg-[#efefef] py-1.5 font-semibold text-[8.5px] text-[#262626] ring-1 ring-[#0095f6] dark:bg-[#2c2f36] dark:text-[#f5f5f5]"
          >
            <Download className="h-2.5 w-2.5 text-[#0095f6]" />
            <span>Download</span>
            <TapIndicator className="left-1/2 top-1/2" />
          </div>
          <div className="flex flex-1 items-center justify-center rounded-full bg-[#efefef] py-1.5 text-[8.5px] text-[#737373] dark:bg-[#2c2f36] dark:text-[#a8a8a8]">
            Cancel
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-white p-2.5 shadow-xs opacity-80 dark:bg-[#1c1e22]">
        <div className="flex items-center gap-2">
          <div className="relative h-6 w-6 shrink-0 rounded-full bg-linear-to-br from-sky-200 to-emerald-200 dark:from-sky-900 dark:to-emerald-900">
            <InstagramLogo className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-sm ring-1 ring-white dark:ring-[#1c1e22]" />
          </div>
          <div>
            <p className="font-semibold text-[9px] text-[#262626] dark:text-[#f5f5f5]">
              your_handle (Instagram)
            </p>
            <p className="text-[7px] text-[#737373] dark:text-[#a8a8a8]">
              Available information · JSON
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function pickIndianVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const naturalIn = voices.find(
    (v) =>
      v.lang.toLowerCase().startsWith("en-in") &&
      /natural|enhanced|google|neerja|prabhat|rishi|veena/i.test(v.name)
  );
  if (naturalIn) return naturalIn;
  const exactIn = voices.find((v) => v.lang.toLowerCase().startsWith("en-in"));
  if (exactIn) return exactIn;
  const namedIn = voices.find((v) =>
    /india|rishi|veena|neerja|prabhat|heera|lekha/i.test(v.name)
  );
  if (namedIn) return namedIn;
  return voices.find((v) => v.lang.toLowerCase().startsWith("en")) ?? null;
}

function speakStepNarration(step: ReelStep, onFinish?: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  if (!("speechSynthesis" in window)) {
    const fallback = setTimeout(() => onFinish?.(), STEP_DURATION_MS);
    return () => clearTimeout(fallback);
  }
  let cancelled = false;
  let afterTimer: number | null = null;

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(step.caption);
  const voice = pickIndianVoice();
  if (voice) utterance.voice = voice;
  utterance.lang = "en-IN";
  utterance.rate = 0.96;
  utterance.pitch = 1;

  const scheduleNext = () => {
    if (cancelled) return;
    afterTimer = window.setTimeout(() => {
      if (!cancelled) onFinish?.();
    }, 450);
  };

  utterance.onend = scheduleNext;
  utterance.onerror = () => {
    if (cancelled) return;
    afterTimer = window.setTimeout(() => {
      if (!cancelled) onFinish?.();
    }, STEP_DURATION_MS);
  };

  window.speechSynthesis.speak(utterance);

  return () => {
    cancelled = true;
    if (afterTimer) window.clearTimeout(afterTimer);
    window.speechSynthesis.cancel();
  };
}

export function DownloadGuide() {
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const [activeIdx, setActiveIdx] = useState(0);
  const [navDir, setNavDir] = useState<"next" | "prev">("next");
  const [isPlaying, setIsPlaying] = useState(true);
  const [isVoiceOn, setIsVoiceOn] = useState(false);
  const [likeBurstKey, setLikeBurstKey] = useState(0);
  const [showHelpfulToast, setShowHelpfulToast] = useState(false);
  const [playFeedback, setPlayFeedback] = useState<"play" | "pause" | null>(
    null
  );
  const tapTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const lastTapTimeRef = useRef(0);

  useEffect(() => {
    return () => {
      if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const steps = device === "mobile" ? MOBILE_REEL_STEPS : DESKTOP_REEL_STEPS;
  const current = steps[activeIdx];

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    if (!isVoiceOn || !isPlaying) {
      window.speechSynthesis.cancel();
      return;
    }
    return speakStepNarration(steps[activeIdx], () => {
      setNavDir("next");
      setActiveIdx((prev) => (prev + 1) % steps.length);
    });
  }, [activeIdx, isVoiceOn, isPlaying, device, steps]);

  const triggerPlayToggle = () => {
    setIsPlaying((prev) => {
      const next = !prev;
      setPlayFeedback(next ? "play" : "pause");
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = window.setTimeout(
        () => setPlayFeedback(null),
        650
      );
      return next;
    });
  };

  const handleScreenTap = () => {
    const now = Date.now();
    if (now - lastTapTimeRef.current < 260) {
      if (tapTimerRef.current) {
        window.clearTimeout(tapTimerRef.current);
        tapTimerRef.current = null;
      }
      lastTapTimeRef.current = 0;
      setLikeBurstKey((k) => k + 1);
      setShowHelpfulToast(true);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(
        () => setShowHelpfulToast(false),
        1700
      );
      return;
    }

    lastTapTimeRef.current = now;
    tapTimerRef.current = window.setTimeout(() => {
      tapTimerRef.current = null;
      triggerPlayToggle();
    }, 260);
  };

  useEffect(() => {
    if (!isPlaying || isVoiceOn) return;
    const id = window.setInterval(() => {
      setNavDir("next");
      setActiveIdx((prev) => (prev + 1) % steps.length);
    }, STEP_DURATION_MS);
    return () => window.clearInterval(id);
  }, [isPlaying, device, activeIdx, isVoiceOn, steps.length]);

  return (
    <div id="download">
      <Card className="p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <SectionHeader
          title="How to download your Instagram data"
          subtitle="Follow the Reel walkthrough on your phone or switch to Laptop / PC steps."
        />

        <div className="inline-flex shrink-0 items-center rounded-full border border-[#dbdbdb] dark:border-[#262626] bg-[#fafafa] dark:bg-[#121212] p-1 self-start sm:self-center">
          <button
            type="button"
            onClick={() => {
              setDevice("mobile");
              setActiveIdx(0);
            }}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              device === "mobile"
                ? "bg-[#262626] dark:bg-[#f5f5f5] text-white dark:text-black shadow-xs"
                : "text-[#737373] dark:text-[#a8a8a8] hover:text-[#262626] dark:hover:text-[#f5f5f5]"
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
            <span>Phone</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setDevice("desktop");
              setActiveIdx(0);
            }}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              device === "desktop"
                ? "bg-[#262626] dark:bg-[#f5f5f5] text-white dark:text-black shadow-xs"
                : "text-[#737373] dark:text-[#a8a8a8] hover:text-[#262626] dark:hover:text-[#f5f5f5]"
            }`}
          >
            <Laptop className="w-3.5 h-3.5 shrink-0" />
            <span>Laptop / PC</span>
          </button>
        </div>
      </div>

      <div className="relative pt-2 space-y-5">
        <button
          type="button"
          aria-label={isVoiceOn ? "Turn voice off" : "Turn voice on"}
          title={isVoiceOn ? "Voice On" : "Voice Off"}
          onClick={() => {
            setIsVoiceOn((prev) => {
              const next = !prev;
              if (
                !next &&
                typeof window !== "undefined" &&
                "speechSynthesis" in window
              ) {
                window.speechSynthesis.cancel();
              }
              return next;
            });
          }}
          className={`absolute right-0 top-0 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-transparent transition-colors hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer ${
            isVoiceOn
              ? "text-[#262626] dark:text-[#f5f5f5]"
              : "text-[#737373] dark:text-[#a8a8a8] hover:text-[#262626] dark:hover:text-[#f5f5f5]"
          }`}
        >
          {isVoiceOn ? (
            <Volume2 className="h-4 w-4" />
          ) : (
            <VolumeX className="h-4 w-4" />
          )}
        </button>

        <div className="space-y-5">
          {/* Top: Phone or Desktop Browser Simulator inside Fixed-Height Stage */}
          <div className="relative flex h-121.25 sm:h-131.25 items-center justify-center gap-3 sm:gap-6">
            <button
              type="button"
              aria-label="Previous step"
              onClick={() => {
                setNavDir("prev");
                setActiveIdx((i) => (i - 1 + steps.length) % steps.length);
              }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#dbdbdb] dark:border-[#2c2f36] bg-white dark:bg-[#1a1c20] text-[#262626] dark:text-[#f5f5f5] shadow-xs hover:scale-105 transition-transform cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div
              role="button"
              tabIndex={0}
              aria-label="Tap to play or pause, double tap to like"
              onClick={handleScreenTap}
              onKeyDown={(e) => {
                if (e.key === " " || e.key === "Enter") {
                  e.preventDefault();
                  triggerPlayToggle();
                }
              }}
              className={`relative max-w-full border-[#1f1f23] dark:border-[#2c2c32] bg-white dark:bg-black shadow-2xl overflow-hidden flex flex-col cursor-pointer select-none transition-[width,height,border-radius,border-width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                device === "mobile"
                  ? "w-68.75 sm:w-73.75 h-120 sm:h-130 rounded-[38px] border-[6px]"
                  : "w-185 h-98.75 sm:h-106.25 rounded-2xl border-4"
              }`}
            >
              {device === "mobile" && <StatusBar />}

              <div
                className={`relative flex min-h-0 flex-1 flex-col overflow-hidden ${
                  !isPlaying ? "ig-paused" : ""
                }`}
              >
                <div
                  key={`${device}-${current.step}`}
                  className="flex min-h-0 flex-1 flex-col overflow-hidden"
                  style={{
                    animation: `${
                      navDir === "next" ? "igScreenPush" : "igScreenPop"
                    } 0.26s cubic-bezier(0.22, 1, 0.36, 1) both`,
                  }}
                >
                  {device === "mobile" ? (
                    <PhoneScreen step={current.step} />
                  ) : (
                    <DesktopScreen step={current.step} />
                  )}
                </div>

                {/* Center Transparent Play / Pause Overlay */}
                {(!isPlaying || playFeedback !== null) && (
                  <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-xs shadow-lg transition-transform">
                      {!isPlaying ? (
                        <Play className="h-6 w-6 ml-0.5 fill-white/90" />
                      ) : playFeedback === "pause" ? (
                        <Pause className="h-6 w-6 fill-white/90" />
                      ) : (
                        <Play className="h-6 w-6 ml-0.5 fill-white/90" />
                      )}
                    </div>
                  </div>
                )}

                {/* Double-Tap Instagram Heart Burst */}
                {likeBurstKey > 0 && (
                  <div
                    key={likeBurstKey}
                    className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center"
                  >
                    <Heart
                      className="h-20 w-20 text-[#ff3040] fill-[#ff3040] drop-shadow-[0_6px_18px_rgba(255,48,64,0.45)]"
                      style={{
                        animation:
                          "igHeartPop 0.9s cubic-bezier(0.22, 1, 0.36, 1) forwards",
                      }}
                    />
                  </div>
                )}

                {/* Helpful Double-Tap Toast */}
                {showHelpfulToast && (
                  <div
                    className="pointer-events-none absolute inset-x-4 bottom-4 z-50 flex justify-center"
                    style={{
                      animation:
                        "igToastPop 1.7s cubic-bezier(0.22, 1, 0.36, 1) forwards",
                    }}
                  >
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1.5 text-[10px] font-semibold text-white backdrop-blur-sm shadow-md">
                      <Heart className="h-3 w-3 text-[#ff3040] fill-[#ff3040]" />
                      Glad you found this helpful!
                    </span>
                  </div>
                )}

                {/* Thin Bottom Progress Line */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-40 h-0.5 bg-black/10 dark:bg-white/15">
                  <div
                    key={`${device}-${current.step}`}
                    className="ig-anim h-full bg-[#0095f6]"
                    style={
                      {
                        "--reel-from": `${(activeIdx / steps.length) * 100}%`,
                        "--reel-to": `${
                          ((activeIdx + 1) / steps.length) * 100
                        }%`,
                        animation: `igReelStepProgress ${STEP_DURATION_MS}ms linear forwards`,
                      } as React.CSSProperties
                    }
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              aria-label="Next step"
              onClick={() => {
                setNavDir("next");
                setActiveIdx((i) => (i + 1) % steps.length);
              }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#dbdbdb] dark:border-[#2c2f36] bg-white dark:bg-[#1a1c20] text-[#262626] dark:text-[#f5f5f5] shadow-xs hover:scale-105 transition-transform cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Inside Stage, Below Screen: Single-Block Active Step Caption */}
          <div className="mx-auto max-w-lg text-center">
            <p
              key={`${device}-${current.step}`}
              className="min-h-12 flex items-center justify-center text-sm sm:text-base text-[#262626] dark:text-[#f5f5f5] leading-relaxed"
              style={{
                animation: "igCaptionSmooth 0.28s ease-out both",
              }}
            >
              <span>
                <span className="font-extrabold text-[#262626] dark:text-white mr-1.5">
                  Step {current.step}.
                </span>
                {current.caption}
              </span>
            </p>
          </div>
        </div>
      </div>
      </Card>
    </div>
  );
}
