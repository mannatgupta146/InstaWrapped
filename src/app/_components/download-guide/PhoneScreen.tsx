"use client";

import React from "react";
import {
  Archive,
  ArrowLeft,
  AtSign,
  Bell,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  Film,
  Grid,
  History,
  Home,
  Infinity as InfinityIcon,
  KeyRound,
  Lock,
  Menu,
  Plus,
  Repeat2,
  Search,
  Send,
  Shield,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import { InstagramLogo, TARGET_ANIM, TapIndicator } from "./GuideShared";

export function PhoneScreen({ step }: { step: number }) {
  if (step === 1) {
    return (
      <div className="relative flex flex-1 flex-col justify-between bg-white px-2.5 pt-1 pb-2 text-[9px] dark:bg-black">
        <div className="space-y-2">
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
