# LIFE OS — Android-first personal dashboard

This is the first working version of LIFE OS. It is a local-first Progressive Web App (PWA), built with HTML, CSS, JavaScript, IndexedDB, and Chart.js.

## What is included
- Dark, minimalist dashboard designed for phone screens.
- Starter goals based on your current priorities.
- Weekly check-in for income, weight, workouts, project hours, real-estate activity, optional mood/sleep, wins, challenges, and next priorities.
- Local history and charts.
- Markdown weekly report export for sharing with ChatGPT.
- Full JSON backup and restore.
- PWA manifest and service worker.

## Important privacy / storage note
Your data is stored in the browser's IndexedDB on the device where you use the app. It does not automatically sync to another phone or computer. Do not clear browser site data unless you have a backup. Keep mood and other sensitive notes brief and only enter information you are comfortable storing in this browser.

## Run it on your Windows laptop first
A PWA needs to be served from localhost or HTTPS. Do not just double-click `index.html`.

1. Install Python 3 if it is not already installed.
2. Extract this folder.
3. Open PowerShell in the `life_os` folder.
4. Run:

   ```powershell
   python -m http.server 8000
   ```

5. On the laptop, open `http://localhost:8000`.
6. To test from your Android phone on the same Wi-Fi, find the laptop's local IPv4 address with `ipconfig`, then open `http://YOUR-LAPTOP-IP:8000` in Chrome.

   Note: service-worker installation and PWA install behavior generally require HTTPS or localhost. The LAN HTTP address is useful for initial testing, but Android may not offer installation from it. For phone installation, use a secure HTTPS host you control or wait for the Ubuntu-hosted phase. Do not expose this development server to the public internet.

## Android-first use
For the intended phone-only phase, host the static files at a private HTTPS address and open that address in Chrome on Android. Use Chrome's menu → **Add to Home screen** or **Install app**. The app data will live in that Android browser profile. A future version can add encrypted sync to your Ubuntu server.

## Later Ubuntu migration
The frontend is separated from storage functions (`js/db.js`) and business logic (`js/app.js`). In a later phase, we can add a FastAPI API and SQLite backend, then implement export/import migration. The current app does not yet sync to Ubuntu.

## Known first-version limitations
- Chart.js is loaded from a CDN, so charts need an internet connection unless we later bundle the library locally.
- No automatic cloud sync, authentication, or remote access.
- Income and weight dashboard baselines are starting assumptions (income $2,144 and weight 270 lbs); your first check-in can replace them. They are not historical records.
- This is a personal tracking tool, not a medical tool. Mood and sleep trends are descriptive, not diagnostic.
