# IronLog — Offline-First Workout Logger PWA & Android App

Fast, mobile-optimized, 100% offline workout logger built with React, TypeScript, Tailwind CSS, Dexie (IndexedDB), Workbox (`vite-plugin-pwa`), and Capacitor Android.

## Install on Your Android Phone

### Option 1: Install the Prebuilt Debug APK via USB Debugging (`adb install`)
1. Download `IronLog-debug.apk` from this repository's **Releases** page.
2. Enable **USB Debugging** on your Android phone and connect it to your computer.
3. Run:
   ```bash
   adb install IronLog-debug.apk
   ```

### Option 2: Test the Pure PWA Over USB Debugging (`adb reverse`)
Chrome on Android treats `http://localhost` as a secure context, so Service Workers and **Install app / Add to Home screen** work directly over USB:
```bash
npm install
npm run build
npm run preview
```
In another terminal with your Android phone connected via USB:
```bash
adb reverse tcp:4173 tcp:4173
```
Open `http://localhost:4173` in Chrome on your phone, tap **⋮ → Install app / Add to Home screen**, and it will cache locally for offline gym sessions even after unplugging USB.

### Option 3: Install Over HTTPS via GitHub Pages
Once GitHub Pages deploys from the included workflow, open `https://<your-username>.github.io/ironlog-workout-pwa/` on your phone and tap **Add to Home screen / Install app**.

## Local Development & Building Android APK
```bash
npm install
npm run dev          # Local dev server
npm run build        # Production PWA bundle + Workbox SW
npx vitest run       # Unit tests (volume math, Markdown/CSV/JSON exports)
npx cap sync android # Sync dist/ into android/
cd android && ./gradlew assembleDebug
```
