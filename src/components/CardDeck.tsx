import React, { useState, useCallback } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import TinderCard from "react-tinder-card";
import { Flashcard } from "./Flashcard";
import { AnswerCapture } from "./AnswerCapture";
import { VerdictBadge } from "./VerdictBadge";
import type { Card } from "../lib/cards";
import { testIDs } from "../lib/testIDs";
import type { GradeResult } from "../lib/gradeRouter";
import type { VerdictValue } from "../lib/store";

interface CardDeckProps {
  cards: Card[];
  onSwipe: (card: Card, direction: "left" | "right") => void;
  onGrade: (card: Card, transcript: string) => Promise<GradeResult>;
  onVerdictReceived: (
    card: Card,
    verdict: VerdictValue,
    grader: "llm" | "self",
    transcript: string,
    hint: string
  ) => void;
  sessionProgress: string;
}

export function CardDeck({
  cards,
  onSwipe,
  onGrade,
  onVerdictReceived,
  sessionProgress,
}: CardDeckProps) {
  const [revealed, setRevealed] = useState(false);
  const [verdict, setVerdict] = useState<GradeResult | null>(null);
  const [lastTranscript, setLastTranscript] = useState("");
  const progressText =
    sessionProgress ||
    (cards.length > 0 ? `${cards.length} cards` : "");
  const currentCard = cards[0];

  const handleReveal = useCallback(() => {
    setRevealed(true);
  }, []);

  const handleGrade = useCallback(
    async (transcript: string) => {
      if (!currentCard) return;
      const result = await onGrade(currentCard, transcript);
      setVerdict(result);
      setLastTranscript(transcript);

      if (!("needsSelfGrade" in result)) {
        onVerdictReceived(
          currentCard,
          result.verdict,
          "llm",
          transcript,
          result.hint
        );
      }
    },
    [currentCard, onGrade, onVerdictReceived]
  );

  const handleSelfGrade = useCallback(
    (v: VerdictValue) => {
      if (!currentCard) return;
      setVerdict({ needsSelfGrade: true });
      onVerdictReceived(currentCard, v, "self", lastTranscript, "");
    },
    [currentCard, onVerdictReceived, lastTranscript]
  );

  const handleSwipe = useCallback(
    (direction: string) => {
      if (!currentCard) return;
      if (direction === "left" || direction === "right") {
        onSwipe(currentCard, direction);
      }
      setRevealed(false);
      setVerdict(null);
      setLastTranscript("");
    },
    [currentCard, onSwipe]
  );

  if (!currentCard) {
    return (
      <View style={styles.empty} testID={testIDs.cardDeck}>
        <Text style={styles.emptyText}>No more cards!</Text>
      </View>
    );
  }

  return (
    <View style={styles.container} testID={testIDs.cardDeck}>
      {/* Session progress */}
      <View style={styles.progressContainer} testID={testIDs.sessionProgress}>
        <Text style={styles.progressText}>{progressText}</Text>
      </View>

      {/* Swipe deck — key on TinderCard ensures fresh PanResponder per card */}
      <View style={styles.deckContainer}>
        <View style={styles.cardWrapper}>
          <TinderCard
            key={currentCard.id}
            onSwipe={handleSwipe}
            preventSwipe={["up", "down"]}
          >
            <Flashcard card={currentCard} isRevealed={revealed} />
          </TinderCard>
        </View>
      </View>

      {/* Reveal button */}
      {!revealed && (
        <TouchableOpacity
          style={styles.revealButton}
          onPress={handleReveal}
          testID={testIDs.revealButton}
        >
          <Text style={styles.revealButtonText}>Reveal Answer</Text>
        </TouchableOpacity>
      )}

      {/* Answer capture + grading */}
      {revealed && !verdict && (
        <AnswerCapture
          onGrade={handleGrade}
          onSelfGrade={handleSelfGrade}
        />
      )}

      {/* Verdict */}
      {verdict && !("needsSelfGrade" in verdict) && (
        <VerdictBadge verdict={verdict} />
      )}

      {/* Self-grade for open_multi: show alongside LLM verdict (spec §8) */}
      {verdict && !("needsSelfGrade" in verdict) && currentCard.mode === "open_multi" && (
        <View style={styles.selfGradeConfirmContainer}>
          <Text style={styles.selfGradeConfirmTitle}>
            Self-confirm your coverage:
          </Text>
          <View style={styles.selfGradeConfirmRow}>
            <TouchableOpacity
              style={[styles.selfGradeConfirmBtn, { backgroundColor: "#2ecc71" }]}
              onPress={() => {
                setVerdict({ needsSelfGrade: true });
                onVerdictReceived(currentCard, "correct", "self", lastTranscript, "");
              }}
              testID={testIDs.selfgradeGot}
            >
              <Text style={styles.selfGradeConfirmBtnText}>Got it</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.selfGradeConfirmBtn, { backgroundColor: "#f39c12" }]}
              onPress={() => {
                setVerdict({ needsSelfGrade: true });
                onVerdictReceived(currentCard, "partial", "self", lastTranscript, "");
              }}
              testID={testIDs.selfgradePartly}
            >
              <Text style={styles.selfGradeConfirmBtnText}>Partly</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.selfGradeConfirmBtn, { backgroundColor: "#e74c3c" }]}
              onPress={() => {
                setVerdict({ needsSelfGrade: true });
                onVerdictReceived(currentCard, "incorrect", "self", lastTranscript, "");
              }}
              testID={testIDs.selfgradeMissed}
            >
              <Text style={styles.selfGradeConfirmBtnText}>Missed</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Self-grade confirmation */}
      {verdict && "needsSelfGrade" in verdict && (
        <View style={styles.selfGradeConfirmation}>
          <Text style={styles.selfGradeConfirmText}>
            Self-graded. Swipe to continue.
          </Text>
        </View>
      )}

      {/* Swipe hint */}
      {verdict && (
        <Text style={styles.swipeHint}>
          ← Re-queue (left) | File (right) →
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  empty: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyText: {
    fontSize: 20,
    color: "#95a5a6",
  },
  progressContainer: {
    alignItems: "center",
    marginBottom: 8,
  },
  progressText: {
    fontSize: 14,
    color: "#7f8c8d",
  },
  deckContainer: {
    flex: 1,
    justifyContent: "center",
    marginBottom: 16,
  },
  cardWrapper: {
    flex: 1,
    justifyContent: "center",
  },
  revealButton: {
    backgroundColor: "#3498db",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 12,
  },
  revealButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  selfGradeConfirmation: {
    backgroundColor: "#f8f9fa",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
  },
  selfGradeConfirmContainer: {
    backgroundColor: "#fef9e7",
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
  },
  selfGradeConfirmTitle: {
    fontSize: 12,
    color: "#7f8c8d",
    marginBottom: 8,
    textAlign: "center",
  },
  selfGradeConfirmRow: {
    flexDirection: "row",
    gap: 8,
  },
  selfGradeConfirmBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  selfGradeConfirmBtnText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },
  selfGradeConfirmText: {
    fontSize: 14,
    color: "#7f8c8d",
    fontStyle: "italic",
  },
  swipeHint: {
    textAlign: "center",
    fontSize: 13,
    color: "#95a5a6",
    marginTop: 8,
  },
});