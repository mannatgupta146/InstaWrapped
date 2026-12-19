"use client";

import React from "react";
import {
  ChevronRight,
  Film,
  Home,
  Infinity as InfinityIcon,
  Lock,
  Menu,
  Search,
  Send,
} from "lucide-react";
import { InstagramLogo, TARGET_ANIM, TapIndicator } from "./GuideShared";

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

export function DesktopScreen({ step }: { step: number }) {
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
