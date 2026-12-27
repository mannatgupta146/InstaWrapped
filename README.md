# InstaWrapped

**Live App:** [https://insta-wrapped-eight.vercel.app/](https://insta-wrapped-eight.vercel.app/)

Turn your official Instagram data export (`.zip`, files, or folder) or a public username lookup into an interactive, Spotify-Wrapped-style year-in-review with 3D/cinematic `.webm` video exports, Poster Studio graphics, Summary Posters, and an optional public Reels feed.

---

## Features

- **100% Client-Side Export Parsing:** Upload your Instagram export `.zip`, extracted files, or folder. Media files (`.jpg`, `.mp4`, etc.) are automatically skipped so multi-GB archives parse quickly in the browser using `@zip.js/zip.js` and `jszip`. Supports both **JSON** and **HTML** Instagram exports, with year filtering (`All Time`, `2026`, `2025`, `2024`).
- **5 Cinematic Video Themes (`Wide`, `Story 9:16`, `Reel 4:5`, `Square 1:1`):**
  - **Universe · Cosmic:** Parallax starfield, celestial horizon, and meteor-asteroid collision.
  - **Journey · Unfolded:** Minimalist high-contrast motion graphics with synchronized synth-pop audio.
  - **Mercury · Liquid:** Real-time Three.js SDF liquid-chrome morphing sculpture.
  - **Abyss · Ocean:** Deep-ocean descent with real-footage backdrop and buoyant water-droplet stats.
  - **Velocity · Road Trip:** Real-time Three.js PBR 3D mountain highway road trip (`ferrari.glb` + HDRI lighting) with an original instrumental soundtrack.
- **Poster Studio & Summary Poster:** Generate shareable high-resolution PNG posters with customizable categories, color styles, 3D background shapes, item counts, and Instagram aspect ratios.
- **24 IG Characters & Deep Breakdown:** Interactive foil scratch card (`ScratchCard`), monthly/hourly activity graphs, DM deep dive, top liked/saved/commented creators, searchable Followers / Following / Not Following Back lists, and search history insights.
- **Public Reels (`/reels`):** Optionally publish and browse community Wrapped Reels with per-user `deleteToken` ownership isolation (stored in MongoDB) and owner-only **Unpublish** controls.
- **Public Username Lookup (`/search`):** Look up public Instagram profiles via `/api/profile` with fallback routes and paste fallback.
- **SEO, GEO & Performance:** Dynamic `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `WebApplication` + `FAQPage` JSON-LD structured data, Open Graph social preview (`/opengraph-image`), custom vector `IW` favicon/apple-icon, `/privacy` & `/about` pages, and lazy-loaded ZIP parsing.
- **Light & Black (AMOLED) Themes:** Authentic Instagram Web UI with `Hide Names` privacy toggle.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack)
- **Language:** TypeScript + React 19
- **Styling:** Tailwind CSS v4 (`@tailwindcss/postcss`)
- **3D & Media:** Three.js (`three`), HTML5 Canvas 2D, Web Audio API, `MediaRecorder` (`video/webm`)
- **Parsing & Validation:** `@zip.js/zip.js`, `jszip`, `zod`
- **Database (Public Reels):** MongoDB (`mongodb`)

---

## Run Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Create `.env.local` in the project root:
   ```env
   MONGODB_URI=your_mongodb_connection_string
   NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=optional_search_console_token
   ```
   *(Optional if you only test local ZIP parsing, demo mode, and exports; required for `/reels` persistence.)*

3. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

4. **Production build & verification:**
   ```bash
   npm run build
   npm run lint
   ```

---

## Deployment (Vercel)

Deployed on Vercel at **[https://insta-wrapped-eight.vercel.app/](https://insta-wrapped-eight.vercel.app/)**.

To deploy your own instance:
1. Push the repository to GitHub.
2. Import the project in [Vercel](https://vercel.com) (Next.js preset is detected automatically).
3. Add `MONGODB_URI` in **Project Settings → Environment Variables**.
4. Deploy.

---

## Privacy & Security

- **Never asks for Instagram passwords, 2FA codes, or login cookies.**
- **Export ZIPs never leave your device:** All ZIP parsing, analytics, and video/PNG rendering happen locally in your browser.
- **No fabricated stats:** Missing sections in an Instagram export show clear empty states instead of invented numbers.
- **Isolated Reel Publishing:** Only users who explicitly publish to `/reels` store a summary card, and unpublishing is scoped by a per-wrap `deleteToken`.

---

## Contributing & Suggestions

Have an idea, bug fix, new video theme, or UI/performance improvement? Contributions are always welcome:

1. **Open an Issue:** Share feature suggestions, bug reports, or edge-case Instagram export formats.
2. **Raise a Pull Request:** Fork the repo, create a branch (`git checkout -b feat/your-improvement`), verify with `npm run build`, and open a PR.

---

If you find this project helpful or fun, please consider giving it a ⭐ on GitHub!
