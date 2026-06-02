export const testIDs = {
  // Deck
  cardDeck: "card-deck",
  cardFront: "card-front",
  cardBack: "card-back",
  revealButton: "reveal-button",
  speakButton: "speak-button",
  micMeter: "mic-meter",
  transcriptText: "transcript-text",
  transcriptEdit: "transcript-edit",
  confirmButton: "confirm-button",
  sessionProgress: "session-progress",

  // Verdict
  verdictBadge: "verdict-badge",
  verdictCorrect: "verdict-correct",
  verdictPartial: "verdict-partial",
  verdictIncorrect: "verdict-incorrect",
  verdictHint: "verdict-hint",

  // Self-grade
  selfgradeGot: "selfgrade-got",
  selfgradePartly: "selfgrade-partly",
  selfgradeMissed: "selfgrade-missed",

  // Pathway
  pathwayPicker: "pathway-picker",
  modeDefault: "mode-default",
  modeAdaptive: "mode-adaptive",
  modeManual: "mode-manual",

  // Progress tab
  tabProgress: "tab-progress",
  chartAccuracy: "chart-accuracy",
  exportJsonButton: "export-json-button",
  exportSuccess: "export-success",
} as const;

export function yieldBadgeId(yield_: number): string {
  return `yield-badge-${yield_}`;
}

export function deckCountId(count: number): string {
  return `deck-count-${count}`;
}

export function filterTopicId(topic: string): string {
  // e.g. "Multiple Sklerose" -> "filter-topic-multiple-sklerose"
  const sanitized = topic
    .toLowerCase()
    .replace(/[^a-z0-9\u00e4\u00f6\u00fc\u00df]+/g, "-")
    .replace(/^-|-$/g, "");
  return `filter-topic-${sanitized}`;
}