# Kilo Code rules — VoxRecall (copy to `.kilocode/rules/voxrecall.md` or `.clinerules`)

You are building a hackathon MVP. Optimize for a working demo in 1–2 days, not for completeness.

## Golden rules
1. **Ship the hero loop first.** Tickets T1→T6 (swipe → reveal → speak → transcribe → judge → file)
   must work before any polish. A demoable build by end of Day 1 is the target.
2. **The self-grade fallback is sacred.** The app must never hard-depend on the mic or the model.
   `selfgrade-got/partly/missed` controls are always rendered. If the model fails or its output
   doesn't parse, silently route to self-grade. Do NOT retry the model.
3. **Respect the cut line.** Do NOT build: a real spaced-repetition scheduler (FSRS/SM-2),
   push notifications, Whisper STT, multiple charts, or drag-to-reorder. Those are v2. See HANDOFF §10.
4. **Stay offline.** No backend, no network calls, no analytics/telemetry SDKs, no crash reporters
   that phone home. Everything is on-device.

## Hard technical constraints
- **Expo dev build (custom dev client), New Architecture ON.** Never target Expo Go — the native
  modules (executorch, speech) will not load there.
- **Model whitelist:** load only `LLAMA3_2_1B_SPINQUANT` or `QWEN2_5_1_5B` (4-bit). Never load a 3B
  model — it breaches the ~2–2.5 GB iOS per-app memory ceiling on the 6 GB iPhone 14/15.
- **Grader inference:** `temperature: 0`, `max_new_tokens: 128`, JSON-only output. Validate/clamp
  the parsed object; coerce `requeue = verdict !== "correct"`.
- **STT:** `expo-speech-recognition` with `lang: "de-DE"`, `requiresOnDeviceRecognition: true`.
- **cards.json is generated.** Never hand-edit `data/cards.json` — change `data/prep.mjs` and re-run it.

## Conventions
- Use the exact `testID`s in HANDOFF §5. The Maestro acceptance flows assert on them; renaming a
  testID breaks the gate.
- TypeScript, function components, hooks. Keep the data contract (card shape) stable.
- After each ticket, run its acceptance check (HANDOFF §9). Don't move on with a red gate.

## Working style by model
- **Qwen (smaller):** one ticket at a time; lean on the stubs in HANDOFF verbatim; run the ticket's
  acceptance check before the next. Ask for the stub if unsure rather than inventing an API.
- **Sonnet:** may batch 2–3 related tickets, but still gate on acceptance before polish tickets.

## If a library API differs from the stub
Follow the library's **current** docs (react-native-executorch / expo-speech-recognition /
react-tinder-card). Keep the card contract, the grader JSON schema, and the testIDs unchanged —
everything downstream depends on those three being stable.
