#!/usr/bin/env node
/**
 * ACCEPTANCE GATE for the data deliverable (not a unit test).
 * Validates the shipped cards.json against the contract the app depends on.
 * Run:  node acceptance/contract/cards_contract.mjs            (defaults to the bundled asset)
 *   or: node acceptance/contract/cards_contract.mjs <path-to-cards.json>
 * Exit 0 = ship-able; exit 1 = blocked, with reasons.
 */
import { readFileSync } from "node:fs";

// The dataset ships as a bundled app asset at assets/data/cards.json.
// (Earlier drafts kept it at ./data/cards.json; default to the shipped location.)
const path = process.argv[2] || "assets/data/cards.json";
const cards = JSON.parse(readFileSync(path, "utf8"));
const MODES = new Set(["mcq_single", "mcq_multi", "open_single", "open_multi"]);
const fail = [];
const expect = (cond, msg) => { if (!cond) fail.push(msg); };

// A. Completeness
expect(Array.isArray(cards), "cards.json is not an array");
expect(cards.length === 120, `expected 120 cards, got ${cards.length}`);

// B. Cleanliness + shape (every card)
cards.forEach((c) => {
  expect(typeof c.id === "number", `#${c.id}: id not numeric`);
  expect(c.topic && c.topic === c.topic.trim(), `#${c.id}: topic empty or untrimmed`);
  expect(c.prompt && !/\[cite:/.test(c.prompt), `#${c.id}: prompt empty or has cite token`);
  expect(Array.isArray(c.answers) && c.answers.length > 0, `#${c.id}: no answers`);
  expect(!c.answers.some((a) => /\[cite:/.test(a.text)), `#${c.id}: answer has cite token`);
  expect(MODES.has(c.mode), `#${c.id}: invalid mode ${c.mode}`);
  expect(Number.isInteger(c.expectedCount) && c.expectedCount >= 1, `#${c.id}: bad expectedCount`);
  expect(typeof c.yield === "number", `#${c.id}: yield missing`);
});

// C. Study ordering — non-increasing yield
for (let i = 1; i < cards.length; i++) {
  if (cards[i - 1].yield < cards[i].yield) { fail.push(`order broken at index ${i}`); break; }
}
expect(cards[0]?.yield === 4, "first card is not a yield-4 (highest) item");

// D. Mode distribution must match the verified source
const counts = cards.reduce((m, c) => ((m[c.mode] = (m[c.mode] || 0) + 1), m), {});
const want = { open_single: 58, open_multi: 43, mcq_single: 12, mcq_multi: 7 };
for (const k of Object.keys(want)) {
  expect(counts[k] === want[k], `mode ${k}: expected ${want[k]}, got ${counts[k] || 0}`);
}

if (fail.length) {
  console.error(`FAIL (${fail.length}):\n  - ` + fail.slice(0, 30).join("\n  - "));
  process.exit(1);
}
console.log(`PASS — 120 cards, clean, high-yield-ordered, modes ${JSON.stringify(counts)}`);
