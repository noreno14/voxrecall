import { useCallback, useEffect, useRef } from "react";
import {
  useLLM,
  LLAMA3_2_1B_SPINQUANT,
  LLAMA3_2_1B_TOKENIZER,
} from "react-native-executorch";
import { buildJudgePrompt } from "../lib/judgePrompt";
import type { Card } from "../lib/cards";

export interface Verdict {
  verdict: "correct" | "partial" | "incorrect";
  matched: number[];
  coverage: number;
  hint: string;
  requeue: boolean;
}

/**
 * On-device LLM grader backed by react-native-executorch 0.3.x.
 *
 * API notes (0.3.x):
 *  - `useLLM` takes `{ modelSource, tokenizerSource }` (NOT `{ model: "<name>" }`).
 *    The `.pte` + tokenizer are fetched/loaded on first use.
 *  - `generate(prompt)` returns `Promise<void>` and streams tokens into
 *    `llm.response`; there is no `generate(prompt, { temperature, maxNewTokens })`.
 *  - Because the `llm` captured in a callback closure holds a stale `response`,
 *    we mirror the reactive fields into refs and read those after generation
 *    settles. (Determinism/length are governed by the few-shot prompt, not by
 *    generation params, which 0.3.x does not expose here.)
 */
export function useJudge() {
  const llm = useLLM({
    modelSource: LLAMA3_2_1B_SPINQUANT,
    tokenizerSource: LLAMA3_2_1B_TOKENIZER,
  });

  // Mirror reactive hook state into refs so the (otherwise stale) grade()
  // closure can read the latest values after `await generate()`.
  const responseRef = useRef("");
  const generatingRef = useRef(false);
  const readyRef = useRef(false);
  useEffect(() => {
    responseRef.current = llm.response;
  }, [llm.response]);
  useEffect(() => {
    generatingRef.current = llm.isGenerating;
  }, [llm.isGenerating]);
  useEffect(() => {
    readyRef.current = llm.isReady;
  }, [llm.isReady]);

  const grade = useCallback(
    async (card: Card, transcript: string): Promise<Verdict | null> => {
      // Model not loaded yet, or a generation is in flight -> caller falls back
      // to the always-visible self-grade controls.
      if (!readyRef.current || generatingRef.current) return null;

      try {
        const prompt = buildJudgePrompt(card, transcript);
        const before = responseRef.current;

        await llm.generate(prompt);

        // `generate()` resolves when inference is done, but the final token
        // state still needs a render tick to flush into our ref. Wait until
        // generation has settled (not generating, response changed from the
        // pre-call value, and stable across two reads), with a safety timeout.
        const out = await new Promise<string>((resolve) => {
          let last = responseRef.current;
          let stable = 0;
          let elapsed = 0;
          const step = 40;
          const timer = setInterval(() => {
            elapsed += step;
            const cur = responseRef.current;
            const settled =
              !generatingRef.current && cur !== before && cur === last;
            stable = settled ? stable + 1 : 0;
            last = cur;
            if ((settled && stable >= 2) || elapsed >= 8000) {
              clearInterval(timer);
              resolve(cur);
            }
          }, step);
        });

        // Extract the first complete JSON object from the model output.
        const start = out.indexOf("{");
        const end = out.lastIndexOf("}") + 1;
        if (start === -1 || end <= start) return null;

        const parsed = JSON.parse(out.slice(start, end));

        const verdictValue: Verdict["verdict"] =
          parsed.verdict === "correct" || parsed.verdict === "partial"
            ? parsed.verdict
            : "incorrect";

        const verdict: Verdict = {
          verdict: verdictValue,
          matched: Array.isArray(parsed.matched) ? parsed.matched : [],
          coverage: Math.max(0, Math.min(1, Number(parsed.coverage) || 0)),
          hint: String(parsed.hint ?? "").slice(0, 120),
          // Never trust the model on re-queue: derive it from the verdict.
          requeue: verdictValue !== "correct",
        };

        // Clamp matched indices to the valid answer range.
        verdict.matched = verdict.matched.filter(
          (i: number) =>
            Number.isInteger(i) && i >= 0 && i < card.answers.length
        );

        return verdict;
      } catch {
        return null; // parse / inference failure -> self-grade
      }
    },
    [llm]
  );

  return {
    ready: llm.isReady,
    downloadProgress: llm.downloadProgress,
    error: llm.error,
    grade,
  };
}
