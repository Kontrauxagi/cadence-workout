# Cadence — Offline-First Workout Tracker & Android App

Fast, mobile-optimized, 100% offline workout tracker built with React, TypeScript, Tailwind CSS, Dexie (IndexedDB), Workbox (`vite-plugin-pwa`), and Capacitor Android.

## What's New in v2
- **250+ Commercial Gym & Home Exercise Catalog** with search aliases (`OHP`, `RDL`, `MAG`, `SSB`, `Pec Deck`, `GHD`), manufacturer unloaded base weights, cable pulley ratios (`1:1`, `2:1`, `4:1`), and 22 cable handle attachments.
- **6-Mode Resistance Physics & Inverted Assisted PRs** (`bilateral_single`, `bilateral_pair`, `unilateral`, `plates_plus_base`, `assisted_bw`, `weighted_bw`) with per-set `1× / 2×` override.
- **Polymorphic Cardio Consoles** (9 profiles including Concept2 PM5 cubic Watts solver for RowErg/SkiErg `/500m` and BikeErg `/1000m`, StairMaster, Assault vs. Echo AirBike, and loaded carries).
- **Bidirectional Plate Calculator & One-Tap Warm-Up Ramp Generator**.
- **Linked Set Tags** (`W`, `Working`, `D` drop sets with auto-suppressed rest timer, `M` myo-rep mini-sets, `F` failure, `P` partials, `T` test sets excluded from prefill).
- **Rolling 7-Day Fractional Muscle Volume** (1.0 primary, 0.5 secondary across 25 muscle groups) + **RIR-adjusted Epley/Mayhew e1RM**.
- **Telemetry & Workflows:** RIR, Tempo, Filmed Form-Checks, structured Joint Flags, Antagonist Supersets (`A1`/`A2`), Pinned vs. Session Notes, End-of-Workout Preset Diff, and Quick-Log / Retroactive Mode.
- **Mobile PWA Survival Hardening:** `navigator.storage.persist()`, Safari standalone install prompt, 7-workout backup nudge, guarded iOS/Android haptics (`<input switch>` Taptic pulse), and Keep Screen Awake (`navigator.wakeLock`).

## Install on Your Android Phone

### Option 1: Install the Prebuilt Debug APK via USB or Wireless Debugging
1. Uninstall the older `IronLog` debug APK first (package ID changed to `com.cadence.workout`).
2. Download `Cadence-debug.apk` from this project's **Resources** sidebar.
3. Run:
   ```bash
   adb install Cadence-debug.apk
   ```

### Option 2: Direct HTTPS Install via GitHub Pages
Open `https://kontrauxagi.github.io/cadence-workout/` in Chrome on Android (or Safari → Share → **Add to Home Screen** on iOS) for instant offline use.

### Option 3: Test Locally Over `adb reverse`
```bash
git clone https://github.com/Kontrauxagi/cadence-workout.git
cd cadence-workout
npm install && npm run build && npm run preview
# In another terminal:
adb reverse tcp:4173 tcp:4173
```
Open `http://localhost:4173` in Chrome on your phone and tap **⋮ → Install app**.

## Local Development & Verification
```bash
npm install
npm run dev          # Local dev server
npm run build        # Production PWA bundle + Workbox SW
npx vitest run       # Full unit test suite
npx cap sync android # Sync dist/ into android/
cd android && ./gradlew assembleDebug
```
