# VoxRecall — Engineering Handoff

**For:** a coding agent (Kilo Code, Qwen or Sonnet) that will build the app.
**Goal:** a hackathon MVP (1–2 days) — a React Native iOS app where a student swipes a German
neurology flashcard, **speaks** the answer, and a **fully on-device** LLM grades it instantly.
**Read order:** this file → `agent/kilocode-rules.md` → `prompts/judge.md` → `acceptance/`.

---

## 0. What's in this bundle
```
HANDOFF.md                     ← you are here (the spec + tickets + stubs)
agent/kilocode-rules.md        ← guardrails; load as project rules
prompts/judge.md               ← the on-device grader prompt (source of truth)
data/prep.mjs                  ← offline normalizer (already run)
data/cards.json                ← 120 clean, high-yield-sorted cards (bundle this asset)
acceptance/                    ← acceptance tests = Definition of Done
  contract/cards_contract.mjs  ← data gate (Node)
  features/*.feature           ← Gherkin specs
  maestro/*.yaml               ← E2E flows for a real device
```

## 1. The one-sentence product
Swipe a high-yield card → tap-and-hold to answer aloud in German → on-device speech-to-text →
on-device LLM returns verdict + one-line German hint + re-queue decision → swipe to file. No network.

## 2. Stack (verified 2026-06-02 — use these, don't substitute)
| Concern | Choice | Notes |
|---|---|---|
| App | **Expo (dev build) + React Native, New Arch ON** | NOT Expo Go (native modules) |
| Swipe UI | **react-tinder-card** `^1.6.x` (MIT) | RN-compatible Tinder deck |
| On-device LLM | **react-native-executorch** `^0.9.x` | iOS 17+, ships Llama 3.2 1B / Qwen2.5 1.5B + Whisper |
| Model | **LLAMA3_2_1B_SPINQUANT** or **QWEN2_5_1_5B** (4-bit) | peak RAM ≲1.5 GB; never 3B on 6 GB devices |
| German STT | **expo-speech-recognition** `^56` (MIT) | wraps Apple SFSpeechRecognizer; `de-DE`, on-device |
| Storage | **expo-sqlite** or AsyncStorage | local attempt log |
| Charts | one bar chart (react-native-svg or a simple View bar) | accuracy by topic |
| E2E tests | **Maestro** | flows in `acceptance/maestro` |

**Ruled out:** Apple Foundation Models (needs Apple Intelligence = iPhone 15 Pro/16+, so it won't
run on iPhone 14 or base iPhone 15). Whisper STT is a v2 option (executorch ships it) — Apple's
recognizer is v1 to save the RAM budget for the LLM.

## 3. Setup & run (exact)
```bash
# 1. Create the app (TypeScript)
npx create-expo-app@latest voxrecall --template expo-template-blank-typescript
cd voxrecall

# 2. Dependencies
npx expo install expo-speech-recognition expo-sqlite react-native-svg
npm i react-tinder-card react-native-executorch

# 3. Native config — app.json plugins + iOS permission strings (REQUIRED)
#    "plugins": [
#      ["expo-speech-recognition", {
#         "microphonePermission": "VoxRecall needs the mic to hear your spoken answers.",
#         "speechRecognitionPermission": "VoxRecall transcribes your answers on-device."
#      }]
#    ],
#    Ensure New Architecture is enabled (default on recent SDKs): "newArchEnabled": true

# 4. Bundle the data
mkdir -p assets/data && cp ../data/cards.json assets/data/cards.json

# 5. Build a dev client onto a REAL iPhone 14/15 (Simulator can't run the NPU/model)
npx expo run:ios --device         # or: eas build --profile development --platform ios
```
> First launch: pre-provision the LLM (executorch downloads the model on first use) and trigger
> a `de-DE` recognition once on Wi-Fi so iOS fetches the on-device locale. Do this BEFORE demoing.

## 4. Repo structure to create
```
voxrecall/
  app/ (or App.tsx)            # single deck screen + a progress tab
  assets/data/cards.json       # the bundled dataset
  src/
    components/
      CardDeck.tsx             # react-tinder-card stack
      Flashcard.tsx            # front (prompt) / back (answers)
      AnswerCapture.tsx        # speak button + transcript + confirm + self-grade
      VerdictBadge.tsx         # verdict + German hint
      PathwayPicker.tsx        # Default / Adaptive / Manual
      AccuracyChart.tsx        # one bar chart
    hooks/
      useSpeech.ts             # expo-speech-recognition wrapper (de-DE, on-device)
      useJudge.ts              # react-native-executorch model + grade()
    lib/
      cards.ts                 # load + type the bundled cards.json
      gradeRouter.ts           # per-bucket grading (exact / llm / self)
      judgePrompt.ts           # builds the prompt from prompts/judge.md
      pathway.ts               # ordering: default / adaptive / manual
      store.ts                 # attempt log persistence + export
      testIDs.ts               # the registry below
```

## 5. testID registry (Maestro asserts on these — keep stable)
| testID | Element |
|---|---|
| `card-deck` | swipe deck container |
| `card-front` / `card-back` | question / answer faces |
| `yield-badge-4` | badge shown on a yield-4 card |
| `reveal-button` | reveal the answer |
| `speak-button` | press-and-hold to dictate |
| `mic-meter` | live volume indicator |
| `transcript-text` / `transcript-edit` | shown transcript / editable field |
| `confirm-button` | submit answer for grading |
| `verdict-badge` + `verdict-correct`/`verdict-partial`/`verdict-incorrect` | verdict |
| `verdict-hint` | one-line German hint |
| `selfgrade-got` / `selfgrade-partly` / `selfgrade-missed` | manual fallback |
| `session-progress` | progress indicator |
| `pathway-picker` + `mode-default`/`mode-adaptive`/`mode-manual` | ordering modes |
| `filter-topic-multiple-sklerose` + `deck-count-35` | manual topic filter |
| `tab-progress` + `chart-accuracy` + `export-json-button` + `export-success` | analytics |

## 6. Data contract (already produced — `data/cards.json`)
```ts
type Mode = "mcq_single" | "mcq_multi" | "open_single" | "open_multi";
interface Card {
  id: number;
  topic: string;                 // trimmed, e.g. "Morbus Parkinson"
  type: "case_vignette" | "conceptual_question";
  prompt: string;                // German, cite tokens removed
  answers: { key: string | null; text: string }[];
  mode: Mode;
  expectedCount: number;         // 1 = single, >1 = multi-answer
  yield: number;                 // frequency_score 1..4 (high-yield signal)
  lastSeen: string | null;       // "YYYY-MM" of most recent exam appearance
  examAppearances: string[];
  citations: number[];
  hasMedia: boolean;
  mediaUrl: string | null;
}
```
Distribution: 120 cards — open_single 58, open_multi 43, mcq_single 12, mcq_multi 7.

## 7. Critical integration stubs (copy, then adapt to current lib docs)

### hooks/useSpeech.ts — on-device German STT
```ts
import { useState } from "react";
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from "expo-speech-recognition";

export function useSpeech() {
  const [transcript, setTranscript] = useState("");
  const [level, setLevel] = useState(0);
  useSpeechRecognitionEvent("result", (e) => setTranscript(e.results[0]?.transcript ?? ""));
  useSpeechRecognitionEvent("volumechange", (e) => setLevel(e.value));
  const start = async () => {
    const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!perm.granted) return;
    ExpoSpeechRecognitionModule.start({
      lang: "de-DE",
      requiresOnDeviceRecognition: true,   // offline
      interimResults: true,
      volumeChangeEventOptions: { enabled: true },
    });
  };
  const stop = () => ExpoSpeechRecognitionModule.stop();
  return { transcript, setTranscript, level, start, stop };
}
```

### hooks/useJudge.ts — on-device LLM grader
```ts
import { useLLM } from "react-native-executorch";
import { buildJudgePrompt } from "../lib/judgePrompt";
import type { Card } from "../lib/cards";

export type Verdict = { verdict: "correct"|"partial"|"incorrect"; matched: number[]; coverage: number; hint: string; requeue: boolean };

export function useJudge() {
  const llm = useLLM({ model: "LLAMA3_2_1B_SPINQUANT" }); // or "QWEN2_5_1_5B"
  async function grade(card: Card, transcript: string): Promise<Verdict | null> {
    if (!llm.isReady) return null;                       // -> caller routes to self-grade
    const out = await llm.generate(buildJudgePrompt(card, transcript), { temperature: 0, maxNewTokens: 128 });
    try {
      const j = JSON.parse(out.slice(out.indexOf("{"), out.lastIndexOf("}") + 1));
      j.coverage = Math.max(0, Math.min(1, Number(j.coverage) || 0));
      j.requeue = j.verdict !== "correct";               // never trust the model on this
      if (!Array.isArray(j.matched)) j.matched = [];
      return j;
    } catch { return null; }                             // parse fail -> self-grade
  }
  return { ready: llm.isReady, grade };
}
```

### lib/gradeRouter.ts — per-bucket routing
```ts
import type { Card } from "./cards";
import type { Verdict } from "../hooks/useJudge";

// MCQ single can be graded deterministically by matching the spoken option meaning.
// Everything open-ended goes to the LLM; open_multi is LLM-assisted + self-confirm.
export function shouldUseLLM(card: Card): boolean {
  return card.mode === "open_single" || card.mode === "open_multi"
      || card.mode === "mcq_multi";   // mcq_single can try exact first, LLM as backup
}

export async function gradeCard(card: Card, transcript: string,
  grade: (c: Card, t: string) => Promise<Verdict | null>): Promise<Verdict | { needsSelfGrade: true }> {
  const v = await grade(card, transcript);
  if (v) return v;
  return { needsSelfGrade: true };    // fallback: show selfgrade-* controls
}
```

### lib/pathway.ts — ordering
```ts
import type { Card } from "./cards";
const recency = (c: Card) => (c.lastSeen ? Number(c.lastSeen.replace("-", "")) : 0);

export function order(cards: Card[], mode: "default"|"adaptive"|"manual",
  history?: Record<number, "correct"|"partial"|"incorrect">, filter?: { topic?: string }) {
  if (mode === "manual") return cards.filter(c => !filter?.topic || c.topic === filter.topic);
  const base = [...cards].sort((a,b) => b.yield - a.yield || recency(b) - recency(a) || a.id - b.id);
  if (mode === "default") return base;
  // adaptive (cheap, NOT a real SRS): keep base order but float missed/partial toward the front
  return base.sort((a,b) => penalty(b) - penalty(a));
  function penalty(c: Card){ const h = history?.[c.id]; return (h==="incorrect"?2:h==="partial"?1:0) + c.yield*0.1; }
}
```

> `lib/judgePrompt.ts` must embed the SYSTEM prompt + the four few-shot pairs from
> `prompts/judge.md` verbatim, then append the filled USER template. The few-shots are what make a
> 1B model emit clean JSON — do not drop them.

## 8. Behavior rules (the parts agents get wrong)
- **Confirm-before-grade:** always show the transcript and let the user edit `transcript-edit`
  before grading. Grade the (possibly edited) text.
- **Fallback is always visible:** render `selfgrade-*` next to the voice flow at all times.
- **open_multi:** show the verdict as guidance; let the learner self-confirm coverage. Don't stake
  correctness on the model here.
- **Re-queue:** left swipe OR `requeue=true` puts the card back per the active pathway mode.
- **No network. No telemetry.**

## 9. Tickets (small, ordered, each maps to an acceptance check)
| # | Ticket | Done when |
|---|---|---|
| T1 | Load `cards.json`, type it, render deck high-yield first (react-tinder-card) | `01_smoke_swipe` reaches `card-front` + `yield-badge-4` |
| T2 | Flashcard front/back + `reveal-button`, clean text | `01_smoke_swipe` reveal asserts pass |
| T3 | Self-grade controls + swipe-to-file + attempt log + `session-progress` | `03_self_grade_fallback` passes |
| T4 | `useSpeech` de-DE on-device + transcript + editable field + mic meter | manual: transcript appears for spoken German |
| T5 | `useJudge` + `judgePrompt` + `gradeRouter` + `VerdictBadge` | `02_voice_to_grade` shows `verdict-correct` for the reference answer |
| T6 | Wire the full loop: speak → confirm → grade → verdict+hint → swipe | `voice_grading.feature` scenarios hold on device |
| T7 | PathwayPicker (Default real; Adaptive cheap; Manual topic filter) | `04_pathway_and_export` manual-filter asserts pass |
| T8 | AccuracyChart + JSON export | `04_pathway_and_export` chart+export asserts pass |
| T9 | Pre-provision model, polish, rehearse with model off | all 4 Maestro flows green on a real iPhone 14/15 |

**Definition of Done:** `node acceptance/contract/cards_contract.mjs` passes AND all four
`acceptance/maestro/*.yaml` flows pass on a physical iPhone 14 or 15.

## 10. Out of scope for the MVP (v2 — do not build now)
Real spaced-repetition scheduler (FSRS/SM-2), push notifications, Whisper/WhisperKit STT,
drag-to-reorder manual mode, multiple charts / streaks / trends, reliable automated grading of
open_multi, accounts/sync. The picker may show Adaptive/Manual while only Default is fully real.

## 11. Known risks → mitigations (carry these)
- Open-answer grading flaky (101/120 open) → demo the 77 tractable; temp 0 + JSON-only; self-grade always on.
- iOS per-app RAM ceiling (~2–2.5 GB) → 1B/1.5B 4-bit only; measure peak on an A15 in hour one.
- Build/sign friction → dev build + real device from the start; let executorch own the native layer.
- First-run downloads kill TTFV → pre-provision model + pre-warm de-DE before the demo.
- Library licenses NOASSERTION (executorch bundles Meta components) → fine for the hackathon; audit before any distribution.
