import { useCallback, useState, useEffect, useRef } from "react";
import { useLLM } from "react-native-executorch";
import { buildJudgePrompt } from "../lib/judgePrompt";
import type { Card } from "../lib/cards";

export interface Verdict {
  verdict: "correct" | "partial" | "incorrect";
  matched: number[];
  coverage: number;
  hint: string;
  requeue: boolean;
}

export function useJudge() {
  const [isReady, setIsReady] = useState(false);
  const llm = useLLM({ model: "LLAMA3_2_1B_SPINQUANT" });

  // Poll for model readiness
  useEffect(() => {
    const check = setInterval(() => {
      if (llm.isReady) {
        setIsReady(true);
        clearInterval(check);
      }
    }, 500);
    return () => clearInterval(check);
  }, [llm.isReady]);

  const grade = useCallback(
    async (card: Card, transcript: string): Promise<Verdict | null> => {
      if (!llm.isReady) return null;

      try {
        const prompt = buildJudgePrompt(card, transcript);
        const out = await llm.generate(prompt, {
          temperature: 0,
          maxNewTokens: 128,
        });

        // Extract the first complete JSON object
        const start = out.indexOf("{");
        const end = out.lastIndexOf("}") + 1;
        if (start === -1 || end <= start) return null;

        const json = out.slice(start, end);
        const parsed = JSON.parse(json);

        // Validate and clamp
        const verdict: Verdict = {
          verdict: parsed.verdict ?? "incorrect",
          matched: Array.isArray(parsed.matched) ? parsed.matched : [],
          coverage: Math.max(0, Math.min(1, Number(parsed.coverage) || 0)),
          hint: String(parsed.hint ?? "").slice(0, 120),
          requeue: parsed.verdict !== "correct",
        };

        // Clamp matched indices to valid range
        verdict.matched = verdict.matched.filter(
          (i: number) =>
            Number.isInteger(i) && i >= 0 && i < card.answers.length
        );

        return verdict;
      } catch {
        return null; // parse failure -> self-grade
      }
    },
    [llm]
  );

  return { ready: isReady, grade };
}