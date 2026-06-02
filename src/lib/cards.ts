export interface CardAnswer {
  key: string | null;
  text: string;
}

export type CardMode = "mcq_single" | "mcq_multi" | "open_single" | "open_multi";
export type CardType = "case_vignette" | "conceptual_question";

export interface Card {
  id: number;
  topic: string;
  type: CardType;
  prompt: string;
  answers: CardAnswer[];
  mode: CardMode;
  expectedCount: number;
  yield: number;
  lastSeen: string | null;
  examAppearances: string[];
  citations: number[];
  hasMedia: boolean;
  mediaUrl: string | null;
}

import cardsData from "../../assets/data/cards.json";

let loadedCards: Card[] | null = null;

export function loadCards(): Card[] {
  if (loadedCards) return loadedCards;
  loadedCards = cardsData as Card[];
  return loadedCards;
}