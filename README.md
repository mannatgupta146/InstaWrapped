# Instagram Wrapped Generator

Create an Instagram Wrapped report from a public username lookup or from your Instagram data export ZIP.

## Features
- Public username lookup with multiple fetch routes
- Upload the whole Instagram export ZIP, no unzipping needed
- Large ZIP handling, media files are skipped
- Followers, following, likes, saved, comments, messages, searches and story interaction stats
- Top creators, top conversations, not following back list
- Light and black theme
- Step by step guide to download Instagram data

## Run locally
Option 1, no install:
Open index.html in a browser. Some fetch routes may behave differently from file URLs, so a local server is better.

Option 2, local server:
```bash
npx serve .
```
Then open the local URL shown in terminal.

## Deploy on Vercel
1. Push this folder to GitHub.
2. Go to vercel.com, Add New Project, import the repo.
3. Framework preset: Other. Build command: leave empty. Output directory: leave empty or set to .
4. Deploy.

## Deploy on Netlify
1. Push to GitHub, import in Netlify, or drag this folder into Netlify Drop.
2. Build command: leave empty. Publish directory: .

## GitHub Pages
1. Push to GitHub.
2. Repo Settings, Pages, Deploy from branch, main, root folder.
3. Save. Your site URL appears there.

## Push to GitHub
```bash
git init
git add .
git commit -m "Instagram Wrapped Generator"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/instagram-wrapped.git
git push -u origin main
```

## Important notes
- This is a static site. No backend, no database, no API keys.
- Export ZIP parsing happens in the browser.
- Public username lookup depends on third party routes and Instagram may block or rate limit requests. The export upload path is the reliable one.
- Private accounts cannot be viewed from a username. Only the owner export works.
- index.html is a compiled single file build. It deploys as is. For long term feature work, rebuilding as a React plus Vite project is recommended.

## Privacy
Never ask users for their Instagram password. Warn users that export ZIP files contain messages and searches and should not be shared with strangers.
