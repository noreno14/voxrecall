import React, { useState, useCallback } from "react";
import { View, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CardDeck } from "../src/components/CardDeck";
import { PathwayPicker } from "../src/components/PathwayPicker";
import { loadCards, type Card } from "../src/lib/cards";
import { orderCards, requeueCard, type PathwayMode } from "../src/lib/pathway";
import { gradeCard } from "../src/lib/gradeRouter";
import { useJudge } from "../src/hooks/useJudge";
import {
  saveAttempt,
  type VerdictValue,
} from "../src/lib/store";
import type { GradeResult } from "../src/lib/gradeRouter";

export default function DeckScreen() {
  const [allCards] = useState(() => loadCards());
  const [queue, setQueue] = useState<Card[]>(() => orderCards(loadCards(), "default"));
  const [mode, setMode] = useState<PathwayMode>("default");
  const [filter, setFilter] = useState<{ topic?: string } | undefined>();
  const [history, setHistory] = useState<Record<number, VerdictValue>>({});
  const judge = useJudge();

  // Rebuild the deck from the full card set whenever the pathway changes, and
  // feed the live attempt `history` to the orderer so Adaptive can actually
  // float missed/partial cards forward (previously it always got `{}`).
  const handleModeChange = useCallback((newMode: PathwayMode) => {
    setMode(newMode);
    if (newMode === "manual") {
      const topic = filter?.topic;
      setFilter(topic ? { topic } : undefined);
      setQueue(orderCards(allCards, "manual", history, topic ? { topic } : undefined));
    } else {
      setFilter(undefined);
      setQueue(orderCards(allCards, newMode, history));
    }
  }, [filter, history, allCards]);

  const handleFilterChange = useCallback((newFilter?: { topic?: string }) => {
    setFilter(newFilter);
    setQueue(orderCards(allCards, "manual", history, newFilter));
  }, [history, allCards]);

  const handleGrade = useCallback(
    async (card: Card, transcript: string): Promise<GradeResult> => {
      return gradeCard(card, transcript, judge.grade);
    },
    [judge.grade]
  );

  const handleVerdictReceived = useCallback(
    async (
      card: Card,
      verdict: VerdictValue,
      grader: "llm" | "self",
      transcript: string,
      hint: string
    ) => {
      await saveAttempt({
        cardId: card.id,
        topic: card.topic,
        mode: card.mode,
        transcript,
        verdict,
        grader,
        hint,
        timestamp: Date.now(),
        requeue: verdict !== "correct",
      });
      setHistory((prev) => ({ ...prev, [card.id]: verdict }));
    },
    []
  );

  const handleSwipe = useCallback(
    (card: Card, direction: "left" | "right") => {
      setQueue((prev) => {
        if (direction === "left") {
          return requeueCard(card, prev.slice(1), mode, history);
        }
        return prev.slice(1);
      });
    },
    [mode, history]
  );

  const progressText =
    queue.length > 0 ? `${queue.length} cards remaining` : "";

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <PathwayPicker
        cards={allCards}
        currentMode={mode}
        currentFilter={filter}
        onModeChange={handleModeChange}
        onFilterChange={handleFilterChange}
      />
      <CardDeck
        cards={queue}
        onSwipe={handleSwipe}
        onGrade={handleGrade}
        onVerdictReceived={handleVerdictReceived}
        sessionProgress={progressText}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f6fa",
  },
});