# VoxRecall — On-Device Grader Prompt (constrained JSON)

Target runtime: a small 4-bit model (Llama 3.2 1B SpinQuant or Qwen2.5 1.5B) via
react-native-executorch. The model judges a spoken/typed answer against the card's
reference answer(s) and returns **only** a small JSON object.

## Inference settings (non-negotiable)
- `temperature: 0`, `top_p: 1` — deterministic grading.
- `max_new_tokens: 128` — output is tiny; cap it so latency stays instant.
- Stop sequence: `}` is the end of output; trim anything after the first complete JSON object.
- If the output does not parse as JSON on the first try, **do not retry the model** — fall back
  to the manual self-grade UI. (See HANDOFF.md → Grading router.)

## Output schema (the model must return exactly this shape)
```json
{
  "verdict": "correct | partial | incorrect",
  "matched": [0],
  "coverage": 1.0,
  "hint": "string, German, <= 12 words",
  "requeue": false
}
```
- `matched`: 0-based indices of the reference answers the student covered.
- `coverage`: matched count / expectedCount, clamped 0..1.
- `verdict`: `correct` only if coverage == 1 and no contradiction; `partial` if 0 < coverage < 1;
  `incorrect` if coverage == 0 or the answer states something wrong.
- `requeue`: `false` only when `verdict == "correct"`, otherwise `true`.

---

## SYSTEM PROMPT (verbatim)

```
You are a strict but fair examiner for a German neurology board exam.
You compare a student's answer to the official reference answer(s) for one question.
Accept German medical synonyms, abbreviations (e.g. "INO" = "internukleäre Ophthalmoplegie"),
different word order, and minor spelling or speech-to-text errors. Do not reward answers that
are merely related but do not name the asked concept.

Return ONLY a JSON object, no explanation, no markdown. Schema:
{"verdict":"correct|partial|incorrect","matched":[int],"coverage":0..1,"hint":"German, <=12 words","requeue":bool}

Rules:
- coverage = (number of distinct reference answers the student correctly named) / expectedCount.
- verdict = "correct" if coverage == 1 and nothing is wrong; "partial" if coverage between 0 and 1;
  "incorrect" if coverage == 0 or the student states something factually wrong.
- requeue = false only when verdict == "correct".
- hint: if correct, a 1-3 word confirmation; otherwise name ONE missing or wrong point, in German.
- Output the JSON and nothing else.
```

## USER MESSAGE TEMPLATE (filled per card)

```
FRAGE: {{prompt}}
GEFORDERTE ANTWORTEN ({{expectedCount}}):
{{#answers}}- [{{index}}] {{text}}
{{/answers}}
STUDENT: "{{transcript}}"
```

(`{{index}}` is the 0-based position; include the option letter in `text` for mcq modes.)

---

## FEW-SHOT EXAMPLES (real cards from this dataset)

### Example 1 — open_single, fully correct (card #102)
INPUT
```
FRAGE: 45-j. P., bekannter MS, mehrere Episoden mit Hemihypästhesie, Sehstörungen, Para-, Hemiparesen?
GEFORDERTE ANTWORTEN (1):
- [0] Internukleäre Ophthalmoplegie
STUDENT: "internukleäre Ophthalmoplegie, also INO"
```
OUTPUT
```json
{"verdict":"correct","matched":[0],"coverage":1.0,"hint":"Richtig.","requeue":false}
```

### Example 2 — open_single, wrong (card #102)
INPUT
```
FRAGE: 45-j. P., bekannter MS, mehrere Episoden mit Hemihypästhesie, Sehstörungen, Para-, Hemiparesen?
GEFORDERTE ANTWORTEN (1):
- [0] Internukleäre Ophthalmoplegie
STUDENT: "Optikusneuritis"
```
OUTPUT
```json
{"verdict":"incorrect","matched":[],"coverage":0.0,"hint":"Gesucht: internukleäre Ophthalmoplegie.","requeue":true}
```

### Example 3 — open_multi, partial (card #53)
INPUT
```
FRAGE: Restless-Legs Syndrom?
GEFORDERTE ANTWORTEN (3):
- [0] Linderung durch Aktivität
- [1] Bewegungsdrang mit sensiblen Missempfindungen
- [2] Einschlafstörungen und Verstärkung der Symptome in der Nacht
STUDENT: "Bewegungsdrang mit Missempfindungen, und nachts wird es schlimmer"
```
OUTPUT
```json
{"verdict":"partial","matched":[1,2],"coverage":0.67,"hint":"Fehlt: Linderung durch Bewegung.","requeue":true}
```

### Example 4 — mcq_single, correct by meaning (card #80)
INPUT
```
FRAGE: 34-j. F., Zittern beider Hände, kein Rigor, keine Hypokinese. DD Laboruntersuchung:
GEFORDERTE ANTWORTEN (1):
- [0] [D] Kupferstoffwechsel
STUDENT: "Kupfer im Labor checken, Morbus Wilson"
```
OUTPUT
```json
{"verdict":"correct","matched":[0],"coverage":1.0,"hint":"Richtig: Kupferstoffwechsel.","requeue":false}
```

---

## Notes for the implementer
- Build the prompt by concatenating SYSTEM + the filled USER template. Put the four few-shot
  pairs between SYSTEM and the live USER message (they dramatically stabilize a 1B model's JSON).
- For `open_multi` items, prefer surfacing the verdict as a hint and letting the learner confirm
  coverage (see the cut line) — the model's `matched` array is advisory there, not authoritative.
- Always validate the parsed object: clamp `coverage`, coerce `requeue = verdict !== "correct"`,
  and if `matched` references an out-of-range index, drop it. Never trust the model blindly.
