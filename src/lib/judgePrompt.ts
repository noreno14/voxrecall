/**
 * Builds the LLM judge prompt by concatenating:
 *   SYSTEM + (4 few-shot pairs) + live USER message
 *
 * This is the verbatim prompt from prompts/judge.md adapted for code.
 * The few-shot examples are critical for a 1B model to emit clean JSON.
 */

import type { Card } from "./cards";

const SYSTEM_PROMPT = `You are a strict but fair examiner for a German neurology board exam.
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
- Output the JSON and nothing else.`;

function buildUserMessage(card: Card, transcript: string): string {
  const answersList = card.answers
    .map((a, i) => `- [${i}] ${a.text}`)
    .join("\n");

  return `FRAGE: ${card.prompt}
GEFORDERTE ANTWORTEN (${card.expectedCount}):
${answersList}
STUDENT: "${transcript}"`;
}

// Few-shot example 1 — open_single, correct (card #102)
const FS1_INPUT = `FRAGE: 45-j. P., bekannter MS, mehrere Episoden mit Hemihypästhesie, Sehstörungen, Para-, Hemiparesen?
GEFORDERTE ANTWORTEN (1):
- [0] Internukleäre Ophthalmoplegie
STUDENT: "internukleäre Ophthalmoplegie, also INO"`;
const FS1_OUTPUT = `{"verdict":"correct","matched":[0],"coverage":1.0,"hint":"Richtig.","requeue":false}`;

// Few-shot example 2 — open_single, wrong (card #102)
const FS2_INPUT = `FRAGE: 45-j. P., bekannter MS, mehrere Episoden mit Hemihypästhesie, Sehstörungen, Para-, Hemiparesen?
GEFORDERTE ANTWORTEN (1):
- [0] Internukleäre Ophthalmoplegie
STUDENT: "Optikusneuritis"`;
const FS2_OUTPUT = `{"verdict":"incorrect","matched":[],"coverage":0.0,"hint":"Gesucht: internukleäre Ophthalmoplegie.","requeue":true}`;

// Few-shot example 3 — open_multi, partial (card #53)
const FS3_INPUT = `FRAGE: Restless-Legs Syndrom?
GEFORDERTE ANTWORTEN (3):
- [0] Linderung durch Aktivität
- [1] Bewegungsdrang mit sensiblen Missempfindungen
- [2] Einschlafstörungen und Verstärkung der Symptome in der Nacht
STUDENT: "Bewegungsdrang mit Missempfindungen, und nachts wird es schlimmer"`;
const FS3_OUTPUT = `{"verdict":"partial","matched":[1,2],"coverage":0.67,"hint":"Fehlt: Linderung durch Bewegung.","requeue":true}`;

// Few-shot example 4 — mcq_single, correct by meaning (card #80)
const FS4_INPUT = `FRAGE: 34-j. F., Zitterns beider Hände, kein Rigor, keine Hypokinese. DD Laboruntersuchung:
GEFORDERTE ANTWORTEN (1):
- [0] [D] Kupferstoffwechsel
STUDENT: "Kupfer im Labor checken, Morbus Wilson"`;
const FS4_OUTPUT = `{"verdict":"correct","matched":[0],"coverage":1.0,"hint":"Richtig: Kupferstoffwechsel.","requeue":false}`;

/**
 * Build the full prompt for the LLM.
 * Structure: SYSTEM + few-shot pairs + live USER message.
 */
export function buildJudgePrompt(card: Card, transcript: string): string {
  const fewShots = [
    { input: FS1_INPUT, output: FS1_OUTPUT },
    { input: FS2_INPUT, output: FS2_OUTPUT },
    { input: FS3_INPUT, output: FS3_OUTPUT },
    { input: FS4_INPUT, output: FS4_OUTPUT },
  ];

  const fewShotSection = fewShots
    .map((fs) => `${fs.input}\n${fs.output}`)
    .join("\n\n");

  const userMessage = buildUserMessage(card, transcript);

  return `${SYSTEM_PROMPT}\n\n${fewShotSection}\n\n${userMessage}`;
}