<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## UI & Video Typography Guidelines

- **Web UI Cards & Action Bars**:
  - Wrap bottom/section action rows in bordered cards (`rounded-2xl border border-[#dbdbdb] dark:border-[#262626] bg-white dark:bg-[#121212] px-4 py-3.5 sm:px-5 sm:py-4`).
  - Use `text-sm font-semibold` (`14px`) for primary labels/titles and `text-xs` (`12px`) for supporting descriptions.
  - Keep action button groups on a single row (`flex items-center gap-2.5 shrink-0`, `h-10 rounded-xl px-4 text-sm font-semibold whitespace-nowrap`) rather than stretching with `flex-1` or wrapping onto a second line on desktop.
- **Video Export Canvas Scales (`cosmic`, `captured`, `mercury`)**:
  - Always size text proportionally to canvas dimensions (`height * factor` or `s * factor`) and tune per aspect ratio (`Wide`, `Square 1:1`, `Reel 4:5`, `Story 9:16`).
  - Keep ranked list row font sizes uniform across all rows in a list (`uniformNameSz`), and keep bottom stat grid numbers readable (`>= 0.044 * height` in portrait, `>= 0.052 * height` in wide/square) with `>= 0.019–0.024 * height` uppercase labels.
