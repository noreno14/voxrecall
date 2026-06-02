import type { Card } from "./cards";

const recency = (c: Card) =>
  c.lastSeen ? Number(c.lastSeen.replace("-", "")) : 0;

export type PathwayMode = "default" | "adaptive" | "manual";

export function orderCards(
  cards: Card[],
  mode: PathwayMode,
  history?: Record<number, "correct" | "partial" | "incorrect">,
  filter?: { topic?: string }
): Card[] {
  if (mode === "manual") {
    if (filter?.topic) {
      return cards.filter((c) => c.topic === filter.topic);
    }
    return cards;
  }

  const base = [...cards].sort(
    (a, b) =>
      b.yield - a.yield ||
      recency(b) - recency(a) ||
      a.id - b.id
  );

  if (mode === "default") return base;

  // Adaptive (cheap): float missed/partial toward the front
  return base.sort((a, b) => penalty(b) - penalty(a));

  function penalty(c: Card) {
    const h = history?.[c.id];
    return (
      (h === "incorrect" ? 2 : h === "partial" ? 1 : 0) +
      c.yield * 0.1
    );
  }
}

export function requeueCard(
  card: Card,
  queue: Card[],
  mode: PathwayMode,
  history?: Record<number, "correct" | "partial" | "incorrect">
): Card[] {
  const newQueue = [...queue];

  if (mode === "default") {
    const idx = newQueue.findIndex((c) => c.yield <= card.yield);
    if (idx === -1) newQueue.push(card);
    // Never re-insert at index 0: the just-swiped card must NOT reappear
    // immediately — the user has to advance to the next card first. A
    // re-queued top-yield card therefore comes back as the 2nd card.
    else newQueue.splice(Math.max(1, idx), 0, card);
  } else if (mode === "adaptive") {
    const pos = Math.max(1, Math.floor(newQueue.length * 0.25));
    newQueue.splice(pos, 0, card);
  } else {
    newQueue.push(card);
  }

  return newQueue;
}

export function getUniqueTopics(cards: Card[]): string[] {
  const topics = new Set(cards.map((c) => c.topic));
  return Array.from(topics).sort();
}

export function countByTopic(cards: Card[], topic: string): number {
  return cards.filter((c) => c.topic === topic).length;
}