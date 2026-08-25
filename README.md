# PulseFit

A privacy-first health and fitness tracker for Android (and iOS), built with
React Native + Expo. Everything is stored on your device — no account, no
backend, no ads.

## Features

- **Food diary** — log breakfast/lunch/dinner/snacks, search a built-in
  common-foods list plus the live [Open Food Facts](https://world.openfoodfacts.org)
  database (millions of packaged products), or add your own custom foods.
  Automatic calorie & macro (protein/carb/fat) totals against daily goals.
- **Water tracker** — quick-add buttons and a daily hydration goal based on
  your body weight.
- **Exercise library** — browse and search hundreds of exercises (synced from
  the open-source [wger](https://wger.de) project) with muscle groups,
  equipment, step-by-step instructions, and demo images/videos where
  available. A curated set of ~30 beginner-friendly exercises with written
  instructions ships built-in, so the library is never empty even offline.
- **Workout logging** — start a workout, add exercises from the library, log
  sets/reps/weight, and get an estimated calories-burned figure (MET-based).
  Full workout history afterward.
- **Progress tracking** — log body weight over time with a trend chart,
  weekly workout count, and an at-a-glance stats row.
- **Personalized targets** — during onboarding you enter age/height/weight/
  activity level/goal, and the app computes your calorie goal (Mifflin-St
  Jeor formula), macro split, and water goal automatically. Editable anytime.

## Tech stack

- [Expo](https://expo.dev) (SDK 57) + React Native 0.86 + TypeScript
- React Navigation (bottom tabs + native stacks)
- `@react-native-async-storage/async-storage` for on-device storage (no
  server, no login)
- `react-native-svg` for the calorie ring / progress bars / weight chart
- `expo-video` for exercise demo video playback
- Data sources: [wger](https://wger.de) (exercises, AGPL-licensed project,
  open API) and [Open Food Facts](https://world.openfoodfacts.org) (food
  database, ODbL-licensed, open API) — both free, no API key required.

## Project structure

```
src/
  types/        Shared TypeScript types
  storage/      AsyncStorage-backed data layer (one file per collection)
  services/     External API clients (wger, Open Food Facts)
  data/         Built-in offline fallback data (foods, exercises)
  utils/        Calorie/macro math, date helpers
  theme/        Design tokens (colors, spacing, typography)
  components/   Reusable UI building blocks
  context/      App-wide profile/data-refresh context
  hooks/        Active-workout-in-progress hook
  screens/      One folder per feature area
  navigation/   Stack + tab navigators
```

## Running it (you'll need a computer for this part)

Building and previewing a React Native app requires Node.js — there's no way
around needing a computer at least once, even though the rest of this project
was built entirely from a phone. Once it's built or published, you won't need
a computer again to use it.

### 1. Install dependencies

```bash
npm install
```

### 2. Preview instantly with Expo Go (fastest way to try it)

```bash
npx expo start
```

Scan the QR code with the **Expo Go** app (free, on the Play Store) on your
Android phone. The app will load live — this is the fastest way to try it
and to keep iterating on the code.

### 3. Build a standalone installable APK (no computer needed after this)

This uses Expo's free cloud build service (EAS Build), so the actual Android
build happens in the cloud — you just need to kick it off once from a
computer.

```bash
npm install -g eas-cli
eas login          # free Expo account — sign up at expo.dev
eas build -p android --profile preview
```

When it finishes, EAS gives you a download link/QR code for an `.apk` file.
Open that link on your Android phone and install it directly (you'll need to
allow "install unknown apps" for your browser once) — no Play Store or
Expo Go required at that point.

### 4. Publish to the Play Store

1. Create a Google Play Developer account (one-time $25 fee) at
   [play.google.com/console](https://play.google.com/console).
2. Build a production bundle: `eas build -p android --profile production`
   (produces a signed `.aab`, the format Play Store requires).
3. Create a new app in Play Console, fill in the store listing (screenshots,
   description, privacy policy — required even for an app with no backend;
   a one-line "this app stores all data locally on your device and
   transmits nothing" policy page satisfies this), and upload the `.aab`
   under a testing or production track.
4. Replace `com.pulsefit.app` in `app.json` with your own reverse-domain
   package name before publishing, since `com.pulsefit.app` is just a
   placeholder.

### 5. Open-sourcing it

The repo already has an MIT `LICENSE` and a sensible `.gitignore`. To publish:

```bash
git init
git add .
git commit -m "Initial commit"
gh repo create pulsefit --public --source=. --push   # or push to GitHub manually
```

## Known simplifications (honest notes, not hidden)

- **Calories burned** are estimated from MET (metabolic equivalent) values
  per exercise category, your body weight, and workout duration — the same
  method most fitness apps use without a wearable, but it's an estimate, not
  a measurement.
- **Exercise media**: wger provides mostly static photos and instructions,
  with videos for a subset of exercises (not universally animated GIFs).
  The built-in fallback exercises always have clear written steps even when
  no media is available.
- **No cloud sync / no login** by design (per the on-device storage choice)
  — reinstalling the app or switching phones means starting fresh, unless
  you build in a backup/export feature later.
- **Nutrition data accuracy** depends on Open Food Facts' crowd-sourced
  database for packaged foods; the built-in whole-foods list uses standard
  USDA-style averages.

## License

MIT — see `LICENSE`. Exercise data via wger (AGPL project, open API) and
food data via Open Food Facts (ODbL) are used under their respective open
licenses; please review their terms if you plan wide redistribution.
