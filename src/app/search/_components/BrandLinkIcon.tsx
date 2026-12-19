"use client";

import React from "react";
import { Link as LinkIcon } from "lucide-react";

interface BrandLinkIconProps {
  url: string;
  className?: string;
}

function getHostname(raw: string): string {
  try {
    return new URL(raw).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function formatBrandLinkHandle(raw: string): string {
  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    const parts = parsed.pathname.split("/").filter(Boolean);

    if (host === "chess.com" || host.endsWith(".chess.com")) {
      if (parts[0] === "member" && parts[1]) return parts[1];
      if (parts[0]) return parts[0];
    }
    if (host === "github.com" || host === "instagram.com" || host === "x.com" || host === "twitter.com") {
      if (parts[0]) return parts[0].replace(/^@/, "");
    }
    if (host === "youtube.com" || host.endsWith(".youtube.com")) {
      if (parts[0]?.startsWith("@")) return parts[0];
      if ((parts[0] === "c" || parts[0] === "user") && parts[1]) return parts[1];
    }
    if (host === "reddit.com" || host.endsWith(".reddit.com")) {
      if ((parts[0] === "u" || parts[0] === "user" || parts[0] === "r") && parts[1]) {
        return `${parts[0]}/${parts[1]}`;
      }
    }
    if (host === "linkedin.com" || host.endsWith(".linkedin.com")) {
      if (parts[0] === "in" && parts[1]) return parts[1];
    }
    if (host === "snapchat.com" && parts[0] === "add" && parts[1]) {
      return parts[1];
    }
    if (host === "twitch.tv" || host === "linktr.ee" || host === "t.me" || host === "tiktok.com") {
      if (parts[0]) return parts[0].replace(/^@/, "");
    }

    return `${host}${parsed.pathname === "/" ? "" : parsed.pathname}`.replace(/\/$/, "");
  } catch {
    return raw.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
  }
}

export function BrandLinkIcon({
  url,
  className = "h-4 w-4",
}: BrandLinkIconProps) {
  const host = getHostname(url);

  // YouTube
  if (host === "youtube.com" || host.endsWith(".youtube.com") || host === "youtu.be") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path
          d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8Z"
          fill="#FF0000"
        />
        <path d="M9.6 15.6V8.4L15.8 12l-6.2 3.6Z" fill="#FFFFFF" />
      </svg>
    );
  }

  // Instagram
  if (host === "instagram.com" || host.endsWith(".instagram.com") || host === "instagr.am") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="6" stroke="#E1306C" strokeWidth="2" />
        <circle cx="12" cy="12" r="4.5" stroke="#E1306C" strokeWidth="2" />
        <circle cx="17.5" cy="6.5" r="1.2" fill="#E1306C" />
      </svg>
    );
  }

  // X / Twitter
  if (host === "x.com" || host === "twitter.com" || host.endsWith(".twitter.com")) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
      </svg>
    );
  }

  // GitHub
  if (host === "github.com" || host.endsWith(".github.com")) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
        />
      </svg>
    );
  }

  // Reddit
  if (host === "reddit.com" || host.endsWith(".reddit.com") || host === "redd.it") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="#FF4500" />
        <path
          d="M17.5 12.2a1.3 1.3 0 0 0-2.2-.9 6.3 6.3 0 0 0-3.1-1l.6-2.8 2 .4a1 1 0 1 0 .2-.7l-2.3-.5a.4.4 0 0 0-.5.3l-.7 3.3a6.3 6.3 0 0 0-3.2 1 1.3 1.3 0 1 0-1.4 2.1c0 .2 0 .4 0 .6 0 2.1 2.4 3.8 5.4 3.8s5.4-1.7 5.4-3.8c0-.2 0-.4 0-.6.5-.3.8-.7.8-1.2Z"
          fill="#FFFFFF"
        />
        <circle cx="9.8" cy="13.2" r="0.9" fill="#FF4500" />
        <circle cx="14.2" cy="13.2" r="0.9" fill="#FF4500" />
      </svg>
    );
  }

  // Snapchat
  if (host === "snapchat.com" || host.endsWith(".snapchat.com")) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" fill="#FFFC00" />
        <path
          d="M12 6.2c2.2 0 3.7 1.5 3.7 3.8v1.1c.4 0 .8-.1 1 .1.3.2.2.7-.2.9-.4.2-.8.3-.8.6 0 .4.6 1.5 2 2 .3.1.4.4.3.7-.2.4-.9.6-1.6.7-.2 0-.3.2-.4.5-.1.3-.3.5-.7.4-.5-.1-1-.3-1.6-.3-.7 0-1.1.4-1.7.4s-1-.4-1.7-.4c-.6 0-1.1.2-1.6.3-.4.1-.6-.1-.7-.4-.1-.3-.2-.5-.4-.5-.7-.1-1.4-.3-1.6-.7-.1-.3 0-.6.3-.7 1.4-.5 2-1.6 2-2 0-.3-.4-.4-.8-.6-.4-.2-.5-.7-.2-.9.2-.2.6-.1 1-.1V10c0-2.3 1.5-3.8 3.7-3.8Z"
          fill="#FFFFFF"
          stroke="#111111"
          strokeWidth="1.2"
        />
      </svg>
    );
  }

  // Facebook
  if (host === "facebook.com" || host.endsWith(".facebook.com") || host === "fb.com" || host === "fb.me") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="#1877F2" />
        <path
          d="M13.5 19.8v-7h2.3l.4-2.7h-2.7V8.4c0-.8.2-1.3 1.4-1.3h1.4V4.7c-.2 0-1.1-.1-2.1-.1-2.1 0-3.5 1.3-3.5 3.6v1.9H8.3v2.7h2.4v7h2.8Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  // LinkedIn
  if (host === "linkedin.com" || host.endsWith(".linkedin.com")) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="4" fill="#0A66C2" />
        <path
          d="M7.5 10v7.5M7.5 6.8v.1M11.2 17.5V10m0 2.1c.5-1.3 1.6-2.1 3-2.1 2 0 2.8 1.3 2.8 3.4v4.1"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // Spotify
  if (host === "spotify.com" || host.endsWith(".spotify.com")) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="#1DB954" />
        <path
          d="M7.2 9.8c3.2-.9 6.8-.7 9.6.8M7.8 12.8c2.6-.7 5.5-.5 7.8.7M8.5 15.6c2-.5 4.2-.3 6 .6"
          stroke="#FFFFFF"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // TikTok
  if (host === "tiktok.com" || host.endsWith(".tiktok.com")) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
        <path d="M16.6 5.8A4.8 4.8 0 0 1 15 2.5h-3.1v12.8a2.6 2.6 0 1 1-1.8-2.5V9.6a5.8 5.8 0 1 0 4.9 5.7V8.9a8 8 0 0 0 4.6 1.5V7.3a4.8 4.8 0 0 1-3-1.5Z" />
      </svg>
    );
  }

  // Discord
  if (host === "discord.gg" || host === "discord.com" || host.endsWith(".discord.com")) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path
          d="M19.5 5.4A16.5 16.5 0 0 0 15.4 4l-.5 1a15 15 0 0 0-5.8 0L8.6 4a16.5 16.5 0 0 0-4.1 1.4C2 9.2 1.3 13 1.7 16.7a16.7 16.7 0 0 0 5 2.5l1-1.6a10.6 10.6 0 0 1-1.7-.8l.4-.3a11.8 11.8 0 0 0 11.2 0l.4.3a10.6 10.6 0 0 1-1.7.8l1 1.6a16.7 16.7 0 0 0 5-2.5c.5-4.3-.8-8-2.8-11.3ZM9 14.3c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Zm6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Z"
          fill="#5865F2"
        />
      </svg>
    );
  }

  // Telegram
  if (host === "t.me" || host === "telegram.me" || host === "telegram.org") {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="#26A5E4" />
        <path
          d="M16.8 7.5 6.4 11.5c-.7.3-.7.7-.1.9l2.7.8 6.2-3.9c.3-.2.6-.1.3.1l-5 4.5-.2 2.8c.3 0 .4-.1.6-.3l1.4-1.4 2.9 2.1c.5.3.9.1 1-.5l1.8-8.5c.2-.8-.3-1.1-.8-.9Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  // WhatsApp
  if (host === "wa.me" || host === "whatsapp.com" || host.endsWith(".whatsapp.com")) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="#25D366" />
        <path
          d="M15.6 13.8c-.2-.1-1.3-.6-1.5-.7-.2-.1-.3-.1-.5.1-.1.2-.6.7-.7.9-.1.1-.3.2-.5.1-.2-.1-.9-.3-1.8-1.1-.7-.6-1.1-1.3-1.2-1.6-.1-.2 0-.3.1-.4l.3-.4c.1-.1.2-.2.2-.4.1-.1 0-.3 0-.4l-.7-1.6c-.2-.4-.4-.4-.5-.4h-.4c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3.9 2.5c.1.2 1.6 2.5 4 3.5.6.2 1 .4 1.3.5.6.2 1.1.2 1.5.1.5-.1 1.3-.5 1.5-1 .2-.5.2-1 .1-1.1 0-.1-.2-.2-.4-.3Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  // Chess.com (green shaded pawn)
  if (host === "chess.com" || host.endsWith(".chess.com")) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path
          d="M12 2.5a3.4 3.4 0 0 0-3.4 3.4c0 1.2.6 2.2 1.5 2.8l-1.3.7.4 1.3h1.6c-.4 2.6-1.4 5-3.3 6.8-.5.5-.8 1.2-.8 2v1h10.6v-1c0-.8-.3-1.5-.8-2-1.9-1.8-2.9-4.2-3.3-6.8h1.6l.4-1.3-1.3-.7c.9-.6 1.5-1.6 1.5-2.8A3.4 3.4 0 0 0 12 2.5Z"
          fill="#769656"
        />
        <path
          d="M12 2.5c1.9 0 3.4 1.5 3.4 3.4 0 1.2-.6 2.2-1.5 2.8l1.3.7-.4 1.3h-1.6c.4 2.6 1.4 5 3.3 6.8.5.5.8 1.2.8 2v1H12v-18Z"
          fill="#5D7E3F"
        />
        <ellipse cx="10.7" cy="4.9" rx="1.1" ry="0.7" transform="rotate(-25 10.7 4.9)" fill="#A3C47D" />
      </svg>
    );
  }

  // Twitch
  if (host === "twitch.tv" || host.endsWith(".twitch.tv")) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path
          d="M4.5 2 3 5.8v14.4h5V22h2.8l2-1.8h3.2L20.5 16V2h-16Zm14 13.2-2.6 2.6H12l-2 2v-2H6.2V4h12.3v11.2Z"
          fill="#9146FF"
        />
        <path d="M15.2 7.5h-1.8v4.8h1.8V7.5Zm-4.4 0H9v4.8h1.8V7.5Z" fill="#9146FF" />
      </svg>
    );
  }

  // Threads
  if (host === "threads.net" || host.endsWith(".threads.net")) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path
          d="M12 21.5c-5.2 0-9-3.7-9-9.5S6.8 2.5 12 2.5s9 3.7 9 9.5c0 2.8-1.4 4.5-3.4 4.5-1.4 0-2.4-.8-2.6-2-.7 1.2-1.8 1.9-3.2 1.9-2.2 0-3.7-1.5-3.7-3.6 0-2.2 1.6-3.7 4-3.7 1.1 0 2 .3 2.7.9-.1-1.7-1-2.7-2.6-2.7-1.2 0-2.1.5-2.7 1.3l-1.7-1.1C8.8 6.3 10.3 5.5 12.2 5.5c2.9 0 4.8 1.8 4.8 4.9v2.7c0 .9.4 1.4 1 1.4.8 0 1.3-.9 1.3-2.5 0-4.6-3-7.6-7.3-7.6-4.3 0-7.2 3-7.2 7.6s2.9 7.6 7.2 7.6c1.9 0 3.5-.5 4.8-1.5l1.1 1.5c-1.5 1.2-3.6 1.9-5.9 1.9Zm-.1-6.9c1.3 0 2.2-.8 2.3-2.1-.6-.6-1.4-.9-2.3-.9-1.2 0-2 .6-2 1.5s.8 1.5 2 1.5Z"
          fill="currentColor"
        />
      </svg>
    );
  }

  // Linktree
  if (host === "linktr.ee" || host.endsWith(".linktr.ee")) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path
          d="m13.5 10.2 4.3-4.3 1.7 1.7-4.3 4.3h5.3v2.4h-5.3l4.3 4.3-1.7 1.7-4.3-4.3v5.5h-3v-5.5l-4.3 4.3-1.7-1.7 4.3-4.3H3.5v-2.4h5.3L4.5 7.6l1.7-1.7 4.3 4.3V3h3v7.2Z"
          fill="#43E660"
        />
      </svg>
    );
  }

  return <LinkIcon className={className} />;
}
