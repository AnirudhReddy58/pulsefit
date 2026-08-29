# PulseFit

A privacy-first health and fitness tracker for Android (and iOS), built with
React Native + Expo. No account, no backend, no ads.

To be precise about what "privacy-first" means here, because the distinction
matters: **your health data — every food entry, workout, weight, measurement,
photo and GPS route — is written only to your own device and never leaves
it.** There is no server to send it to.

The app does make outbound requests, and a privacy policy has to say so: a
food search sends your **search term** to Open Food Facts, and the exercise
library downloads exercise data and images from wger. Those requests carry
what you typed and nothing else — no logs, no identifiers, no profile. If
you never search for a food, the app never talks to anyone.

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
  A rest timer starts automatically after you mark a set complete
  (adjustable duration, +15s/-15s controls, skip, vibration on finish). Save
  any workout as a reusable template and start future sessions pre-filled
  from it. Full workout history afterward.
- **Personal records** — automatically detects when a completed set beats
  your previous best for that exercise (estimated via the Epley formula) and
  shows a records screen of your all-time bests.
- **Circuit / interval training** — build a custom circuit from any exercises
  in the library, set work/rest seconds and rounds, and run a full-screen
  interval timer with vibration cues between segments.
- **Custom exercises** — add your own exercises (name, muscles, equipment,
  instructions) alongside the synced library for movements that aren't in it.
- **Activity tracking (run / walk / cycle)** — GPS-based distance, pace/speed,
  and route for outdoor cardio, plus live step counting during the session,
  with a route sketch and full history per activity. Recording continues when
  the screen locks (with background location permission), and closing a
  running activity asks whether to save or discard rather than silently
  binning it. Calories come from the pace you actually held rather than one
  fixed value per activity type.
- **Barcode scanning** — scan a packaged product and its nutrition is looked
  up from Open Food Facts and pre-filled into the portion screen. Products
  missing from the database fall through to manual entry.
- **Progress tracking** — log body weight over time with a trend chart,
  weekly workout count, and an at-a-glance stats row. Also tracks body
  measurements (waist, chest, hips, arms, thighs, neck) with per-type trend
  charts, and an on-device progress-photo gallery.
- **Daily steps with a goal and streak** — a step ring on the Home screen
  against a target you set (10,000 by default, editable, with presets), the
  number of steps still to go, and a streak counting consecutive days you hit
  the goal. Read the step-counting note under "Known simplifications" before
  relying on it — the daily total is complete on iOS but not on Android.
- **Streaks & achievements** — a daily food-logging streak shown right on the
  Home screen, plus a set of milestone achievements (first workout, 7-day
  streak, first 5K, step-goal streaks, and more) you unlock as you go.
- **Weekly summary** — this-week-vs-last-week calories, workouts, and
  distance in one screen.
- **Local reminders** — optional on-device notifications for water, meals,
  and workouts, fully configurable, no server involved.
- **Backup & restore** — export everything to a single JSON file you save
  yourself (share sheet), and restore it later — the only way to carry your
  data to a new phone, since there's no cloud sync by design.
- **Share as an image** — turn a finished workout or activity into a
  clean shareable summary card.
- **Personalized targets** — during onboarding you enter age/height/weight/
  activity level/goal, and the app computes your calorie goal (Mifflin-St
  Jeor formula), macro split, and water goal automatically. Editable anytime.
- **Light & dark themes** — follows your system setting by default, or pick
  light/dark explicitly from Profile → Appearance.

## Tech stack

- [Expo](https://expo.dev) (SDK 57) + React Native 0.86 + TypeScript
- React Navigation (bottom tabs + native stacks)
- `@react-native-async-storage/async-storage` for on-device storage (no
  server, no login)
- `react-native-svg` for the calorie ring / progress bars / weight chart /
  route sketch
- `expo-video` for exercise demo video playback
- `expo-location` for foreground GPS tracking, `expo-sensors` (Pedometer) for
  step counting, `expo-haptics` for rest-timer/finish vibration feedback
- `expo-image-picker` + `expo-file-system` for progress photos,
  `expo-notifications` for local reminders, `expo-file-system` +
  `expo-sharing` + `expo-document-picker` for backup/restore,
  `react-native-view-shot` for shareable activity cards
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
  theme/        Design tokens + light/dark palettes and theme context
  components/   Reusable UI building blocks
  context/      App-wide profile/data-refresh context
  hooks/        Active workout, rest timer, GPS location tracking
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

## Tests

```bash
npm test          # unit + integration + static integrity checks
npm run typecheck # tsc over the app source
```

The suite covers the parts that hold the app's correctness and can be
verified without a device:

- **Domain math** — BMR/TDEE/macro/water targets, MET calorie burn, haversine
  distance, GPS jump rejection, pace/distance/duration formatting, route
  projection, Epley 1RM estimates and personal-record selection, logging
  streaks, and the date helpers the whole storage layer sorts on.
- **Storage** — every repository exercised against an in-memory
  AsyncStorage: round-trips, sort order, update-in-place, deletes, corrupted
  and non-array data recovery, and id collision resistance.
- **Backup and restore** — a full export → wipe → import cycle asserted
  byte-for-byte, plus rejection of foreign or malformed files and
  whitelisting so a hand-edited backup can't write arbitrary storage keys.
- **Static integrity** — the failure modes the type checker can't see,
  because screens take `{ navigation }: any`: every `navigate()` target is
  checked against the routes actually registered (including cross-tab
  `{ screen }` jumps), every `colors.x` against the palette, and every
  Ionicons glyph against the installed font. Also asserts no themed
  `StyleSheet.create` sits at module scope, which would freeze the app in
  light mode.

Screen rendering is deliberately out of scope — it would need native shims
for video, GPS, sensors and the camera, and the type checker plus a Metro
bundle check already cover those files.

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
  — reinstalling the app or switching phones means starting fresh unless you
  export a backup first (Profile → Backup & restore) and restore it on the
  new install. The backup is a plain JSON file you save yourself; it isn't
  encrypted, so treat it like any other personal data file.
- **Nutrition data accuracy** depends on Open Food Facts' crowd-sourced
  database for packaged foods; the built-in whole-foods list uses standard
  USDA-style averages.
- **GPS distance/pace** comes straight from the phone's location chip via a
  haversine calculation, with a simple max-plausible-speed filter to reject
  obvious GPS jumps — there's no sensor fusion, map-matching, or Kalman
  filtering, so it won't match a dedicated GPS watch or Strava's proprietary
  algorithms exactly, especially in dense cities or under tree cover.

  Recording continues with the screen locked *when background location
  permission is granted*. It's requested separately after foreground access
  and is never required: refuse it and tracking still works normally while the
  app is open, with a warning on the tracking screen saying so. Android
  battery managers can still kill a background task on some OEM builds, which
  is outside the app's control.
- **Calorie estimates** are MET-based throughout, but no longer flat.
  Cardio derives its MET from the pace actually held (Compendium of Physical
  Activities bands) rather than one value per activity, so a stroll and a
  brisk march differ. Strength sessions split working time — estimated from
  completed sets — from rest charged at a standing rate, instead of treating
  a whole hour as unbroken lifting. Both remain population averages; only
  heart rate would make them personal.
- **Step counting** uses the phone's built-in pedometer via `expo-sensors`,
  and the daily total means different things on the two platforms:

  On **iOS** it is simply correct. CoreMotion records steps system-wide
  whether or not the app is running, and exposes about 7 days of history, so
  the app reads the real all-day figure.

  On **Android** it is a partial count. `expo-sensors` has no historical
  query there at all — `getStepCountAsync` throws
  *"Getting step count for date range is not supported on Android yet"* — so
  the only source is a live subscription that starts at zero the moment it
  attaches. The app banks every reading it observes to storage (a day's total
  can never be recovered afterwards) and never lets a stored total go
  backwards when the sensor restarts, but **steps taken while the app is
  closed are not counted**. The Home screen says so directly rather than
  presenting an undercount as fact.

  Closing that gap means reading **Health Connect** — the Android system
  health store that Google Fit itself writes to — via
  `react-native-health-connect`. That is a native module, so it needs a
  development build (fine here, since the app ships through EAS rather than
  Expo Go) plus a Play Store health-data declaration. The step source is
  isolated in `services/pedometer.ts` so it can be swapped without touching
  the goal, streak or UI code.

  Android also gates the sensor behind the `ACTIVITY_RECOGNITION` runtime
  permission (since Android 10). Declaring it in the manifest is not enough —
  without an explicit grant the sensor reports nothing while
  `isAvailableAsync()` still returns true, which looks exactly like a
  pedometer that counts zero forever. The app requests the permission before
  reading, and offers a link into system settings if it was refused.

  Some devices and all emulators report no pedometer at all; there the app
  says the device can't count steps instead of showing a fake zero.
- **Route map** is a simple SVG sketch of your recorded GPS points scaled to
  fit the screen, not a real map — there's no street/terrain basemap and no
  Mercator projection correction, so it shows the shape of your route, not
  its geographic position.
- **Personal records** are an estimated one-rep max (Epley formula) from your
  logged weight and reps, not a tested max — useful for tracking trend, not
  a substitute for actually testing a 1RM.
- **Custom exercises** you create don't get demo photos/videos or a wger
  category — they're stored locally with whatever muscle/equipment/
  instructions text you enter.
- **Circuit training calories** use a single moderate-effort MET estimate
  for the whole session (intensity isn't tracked per exercise the way MET
  values are for the regular exercise library), so treat it as rougher than
  the regular workout-logging estimate.
- **Local reminders** are on-device scheduled notifications only — there's
  no push server, so they won't survive an app data wipe or work if
  notification permission is denied.

## License

MIT — see `LICENSE`. Exercise data via wger (AGPL project, open API) and
food data via Open Food Facts (ODbL) are used under their respective open
licenses; please review their terms if you plan wide redistribution.
