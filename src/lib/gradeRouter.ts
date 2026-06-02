import type { Card } from "./cards";
import type { Verdict } from "../hooks/useJudge";

/**
 * Determines whether the card should be graded by the LLM.
 * MCQ_single can be graded deterministically by matching meaning;
 * everything open-ended goes to the LLM.
 */
export function shouldUseLLM(card: Card): boolean {
  return (
    card.mode === "open_single" ||
    card.mode === "open_multi" ||
    card.mode === "mcq_multi" // mcq_single can try exact first, LLM as backup
  );
}

export type GradeResult = Verdict | { needsSelfGrade: true };

/**
 * Grade a card by delegating to the LLM judge.
 * If the LLM is not ready or parsing fails, return needsSelfGrade.
 */
export async function gradeCard(
  card: Card,
  transcript: string,
  grade: (c: Card, t: string) => Promise<Verdict | null>
): Promise<GradeResult> {
  const v = await grade(card, transcript);
  if (v) return v;
  return { needsSelfGrade: true };
}