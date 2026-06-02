# Building & Running VoxRecall (iOS)

VoxRecall is an **Expo (SDK 52) + React Native 0.76** app (TypeScript, New Architecture).
A student swipes a German neurology flashcard, **speaks** the answer, an on-device LLM
grades it, and progress is tracked locally. **Everything runs on-device — no network at
runtime** (except the one-time model/locale download described below).

> This document reflects the **Expo SDK 52 dependency line** (the app's pinned SDK). The
> on-device LLM uses `react-native-executorch@0.3.3` and speech uses
> `expo-speech-recognition@1.1.1`, which are the versions compatible with this SDK.

---

## 1. Prerequisites

| Tool | Version / note |
|------|----------------|
| macOS | Required (iOS builds need Xcode) |
| Xcode | 15 or 16, with Command Line Tools + an iOS 17 SDK |
| CocoaPods | `sudo gem install cocoapods` (or `brew install cocoapods`) |
| Node.js | 18 LTS or 20 LTS |
| Watchman | `brew install watchman` (recommended) |
| Device | **A physical iPhone 14 or 15.** The Simulator **cannot** run the on-device LLM (NPU/model) or on-device speech recognition. |
| Apple ID | A free Apple Developer account is enough to sign a dev build onto your own device. |

---

## 2. Install JS dependencies

```bash
npm install
# (a committed package-lock.json pins the exact, verified versions; `npm ci` also works)
```

This installs the corrected dependency set, notably:
- `expo-speech-recognition@1.1.1` (Apple `SFSpeechRecognizer`, `de-DE`, on-device)
- `react-native-executorch@0.3.3` (on-device Llama 3.2 1B SpinQuant)
- `react-tinder-card` + `@react-spring/native` (swipe deck + its RN animation backend)

---

## 3. Generate the native iOS project & install pods

The repo already contains an `ios/` folder, but its `Podfile.lock` was generated for the
old (broken) dependency versions. Regenerate the pods so they match the corrected deps:

```bash
cd ios && pod install && cd ..
```

If `pod install` errors (stale lockfile, missing spec), do a clean native regen:

```bash
npx expo prebuild --clean -p ios     # re-applies config plugins (mic/speech Info.plist)
cd ios && pod install && cd ..
```

> `expo prebuild` reads `app.json` (bundle id `com.voxrecall.app`, the
> `expo-speech-recognition` plugin, and the `NSMicrophoneUsageDescription` /
> `NSSpeechRecognitionUsageDescription` strings) and writes them into the native project.

---

## 4. Build onto your iPhone

Plug in the iPhone, trust the Mac, then either:

```bash
npx expo run:ios --device          # pick your device when prompted
```

or open `ios/VoxRecall.xcworkspace` in Xcode, select your device + your signing team
(Signing & Capabilities → Team), and press Run.

> Build to a **device**, not the Simulator — the model + speech recognizer need real hardware.

---

## 5. Pre-provision BEFORE demoing (important)

On first use the app must fetch two things over Wi-Fi; do this once, ahead of time:

1. **The LLM** — open the app, reveal a card, and grade one answer. ExecuTorch downloads the
   Llama-3.2-1B SpinQuant `.pte` (~1 GB) on first grade. Wait for the first verdict.
2. **The German locale** — trigger one `de-DE` dictation so iOS downloads the on-device
   speech locale.

After this one-time step the app grades fully offline. If the model isn't ready, the app
always shows the **self-grade** controls (Got it / Partly / Missed) as a fallback.

---

## 6. Acceptance tests (Definition of Done)

**Data gate (Node, runs anywhere):**
```bash
node acceptance/contract/cards_contract.mjs
# → PASS — 120 cards, clean, high-yield-ordered, modes {...}
```

**End-to-end flows (Maestro, on the device):**
```bash
# install Maestro: curl -Ls "https://get.maestro.mobile.dev" | bash
maestro test acceptance/maestro/01_smoke_swipe.yaml
maestro test acceptance/maestro/02_voice_to_grade.yaml
maestro test acceptance/maestro/03_self_grade_fallback.yaml
maestro test acceptance/maestro/04_pathway_and_export.yaml
```

---

## 6.5 Web preview (UI smoke-testing only — NOT the product)

You can run the UI in a browser for quick iteration. The three iOS-only native
modules are aliased to web shims (in `web-shims/`, wired up in `metro.config.js`
for `platform === "web"` only — iOS/Android use the real modules):

- `react-native-executorch` → returns a canned verdict (labelled "[Web-Demo]"); **real AI grading is iOS-only**
- `expo-speech-recognition` → no-op; **type answers instead of speaking on web**
- `expo-sqlite` → in-memory store (resets on reload)

```bash
npm install
npx expo start --web          # or: npx expo export --platform web && npx serve dist
```

Use web to verify the deck, reveal, grade→verdict UI, progress chart, and the
pathway picker. Use a real iPhone (above) to verify on-device AI grading + speech.

## 7. Troubleshooting

- **`react-native-executorch@0.3.3` fails to compile natively against RN 0.76.**
  It's the newest 0.3.x (New-Architecture only — which this app uses). If the pod fails,
  fall back to `0.3.2` (identical API, no code change) or `0.2.0`:
  ```bash
  npm install react-native-executorch@0.3.2
  cd ios && pod install && cd ..
  ```
- **`pod install` can't find a spec** → `pod repo update` then retry, or use the
  `expo prebuild --clean` path in §3.
- **App crashes when grading** (RAM) → ensure you're on a 1B/4-bit model (the default here);
  never load a 3B model on a 6 GB device.
- **Simulator shows no transcript / grading never completes** → expected; use a real device.
- **Want the modern stack instead?** Migrating to Expo SDK 54 unlocks
  `react-native-executorch@0.9.0` + `expo-speech-recognition@2.1.5` (a larger SDK upgrade).

---

## 8. What changed vs. the original commit (why this was needed)

| Area | Before | After |
|------|--------|-------|
| `expo-speech-recognition` | `^56.0.0` (does not exist on npm → install impossible) | `1.1.1` (real SDK-52 build) |
| `react-native-executorch` | `^0.9.0` (requires Expo 54) | `0.3.3` (Expo-52 compatible) |
| `src/hooks/useJudge.ts` | called a non-existent `useLLM`/`generate` API | rewritten against the real 0.3.x `Model` API |
| `babel.config.js` | **missing** (Expo Router couldn't bundle) | added (`babel-preset-expo`) |
| `acceptance/contract/cards_contract.mjs` | read `./data/cards.json` (wrong path) | defaults to `assets/data/cards.json` |
| `app/index.tsx` | Adaptive mode received empty history (no-op) | feeds live attempt history to the orderer |
| `app/_layout.tsx` | `tabBarTestID` (invalid prop) | `tabBarButtonTestID` |
| `src/components/AnswerCapture.tsx` | `onGrade` return type mismatch (failed `tsc`) | corrected to `Promise<void>` |

Verified before delivery: `npm install` clean, `tsc --noEmit` exit 0, the data-contract
gate passes, and `expo export --platform ios` bundles the full app (1151 modules) to a
Hermes bundle. The native `pod install` + Xcode device build are the steps to run on your Mac.
