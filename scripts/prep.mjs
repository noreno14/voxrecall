#!/usr/bin/env node
/**
 * prep.mjs — one-time, offline normalization of the neurology question bank.
 *
 * Reads the raw Gemini export and emits a clean, high-yield-sorted cards.json
 * that the VoxRecall app bundles as a static asset. NOT run inside the app.
 *
 * Usage:
 *   node prep.mjs [inputPath] [outputPath]
 *   node prep.mjs ./gemini-code.json ./cards.json   (defaults)
 *
 * What it does:
 *   - strips inline "[cite: N]" tokens from every question stem and answer
 *   - trims trailing whitespace on category labels
 *   - classifies each item into one of 4 answer modes
 *   - normalizes mixed-format exam dates (YYYY-MM and MM-YYYY) -> YYYY-MM
 *   - sorts high-yield first (frequency_score desc, then most-recent appearance)
 *   - validates the output against the card contract and exits non-zero on failure
 */
import { readFileSync, writeFileSync } from "node:fs";

const INPUT = process.argv[2] || "./gemini-code.json";
const OUTPUT = process.argv[3] || "./cards.json";

const CITE = /\s*\[cite:[^\]]*\]/g;
const clean = (s) =>
  String(s ?? "")
    .replace(CITE, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.;:?!])/g, "$1")
    .trim();

// Mixed date formats appear in the source: "2025-06" and "02-2020".
function ymKey(s) {
  const m = String(s).trim().match(/^(\d{1,4})-(\d{1,4})$/);
  if (!m) return 0;
  let a = +m[1], b = +m[2], year, month;
  if (String(m[1]).length === 4) { year = a; month = b; }
  else if (String(m[2]).length === 4) { year = b; month = a; }
  else { year = a; month = b; }
  if (month < 1 || month > 12) { const t = year; year = month; month = t; } // swap guard
  return year * 12 + Math.min(Math.max(month || 1, 1), 12);
}
function ymLabel(key) {
  if (!key) return null;
  const year = Math.floor((key - 1) / 12);
  const month = key - year * 12;
  return `${year}-${String(month).padStart(2, "0")}`;
}

function modeOf(hasLetters, expectedCount) {
  const multi = (expectedCount || 1) > 1;
  return hasLetters ? (multi ? "mcq_multi" : "mcq_single")
                    : (multi ? "open_multi" : "open_single");
}

const raw = JSON.parse(readFileSync(INPUT, "utf8"));
if (!Array.isArray(raw)) { console.error("Input is not a JSON array."); process.exit(1); }

const cards = raw.map((it) => {
  const answers = (it.solutions || []).map((s) => ({
    key: s.key ?? null,
    text: clean(s.value),
  }));
  const hasLetters = answers.some((a) => a.key);
  const expectedCount = it.constraints?.expected_correct_count ?? answers.length ?? 1;
  const appearances = it.historical_metadata?.exam_appearances || [];
  const lastSeenKey = appearances.reduce((mx, d) => Math.max(mx, ymKey(d)), 0);
  return {
    id: it.id,
    topic: (it.category || "").trim(),
    type: it.item_type,
    prompt: clean(it.stimulus?.text),
    answers,
    mode: modeOf(hasLetters, expectedCount),
    expectedCount,
    yield: it.historical_metadata?.frequency_score ?? 1,
    lastSeen: ymLabel(lastSeenKey),
    examAppearances: appearances,
    citations: it.historical_metadata?.source_citations || [],
    hasMedia: !!it.stimulus?.has_media,
    mediaUrl: it.stimulus?.media_url ?? null,
  };
});

// High-yield first; tie-break on recency of last appearance.
cards.sort((a, b) =>
  b.yield - a.yield || ymKey(b.lastSeen || "") - ymKey(a.lastSeen || "") || a.id - b.id
);

// ---- inline contract validation (fail loud) ----
const MODES = new Set(["mcq_single", "mcq_multi", "open_single", "open_multi"]);
const errors = [];
cards.forEach((c, i) => {
  if (typeof c.id !== "number") errors.push(`#${i} missing numeric id`);
  if (!c.topic) errors.push(`#${c.id} empty topic`);
  if (/\[cite:/.test(c.prompt)) errors.push(`#${c.id} cite token left in prompt`);
  if (c.answers.some((a) => /\[cite:/.test(a.text))) errors.push(`#${c.id} cite token left in answer`);
  if (!c.prompt) errors.push(`#${c.id} empty prompt`);
  if (!c.answers.length) errors.push(`#${c.id} no answers`);
  if (!MODES.has(c.mode)) errors.push(`#${c.id} bad mode ${c.mode}`);
  if (c.topic !== c.topic.trim()) errors.push(`#${c.id} untrimmed topic`);
});
for (let i = 1; i < cards.length; i++) {
  if (cards[i - 1].yield < cards[i].yield) { errors.push("not sorted high-yield first"); break; }
}
if (errors.length) {
  console.error("CONTRACT FAILED:\n  " + errors.slice(0, 20).join("\n  "));
  process.exit(1);
}

writeFileSync(OUTPUT, JSON.stringify(cards, null, 2));

// ---- summary ----
const by = (k) => cards.reduce((m, c) => ((m[c[k]] = (m[c[k]] || 0) + 1), m), {});
console.log(`OK  wrote ${cards.length} cards -> ${OUTPUT}`);
console.log("modes:", JSON.stringify(by("mode")));
console.log("topics:", JSON.stringify(by("topic")));
console.log("yield:", JSON.stringify(by("yield")));
console.log("top 3 (study order):");
cards.slice(0, 3).forEach((c) =>
  console.log(`  #${c.id} [y${c.yield}] ${c.topic} (${c.mode}) — ${c.prompt.slice(0, 56)}`)
);
