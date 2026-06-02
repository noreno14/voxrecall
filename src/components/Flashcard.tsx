import React from "react";
import { View, Text, StyleSheet } from "react-native";
import type { Card } from "../lib/cards";
import { testIDs, yieldBadgeId } from "../lib/testIDs";

interface FlashcardProps {
  card: Card;
  isRevealed: boolean;
}

export function Flashcard({ card, isRevealed }: FlashcardProps) {
  return (
    <View style={styles.card}>
      {/* Yield badge */}
      <View style={styles.yieldBadge} testID={yieldBadgeId(card.yield)}>
        <Text style={styles.yieldText}>Y{card.yield}</Text>
      </View>

      {/* Topic label */}
      <Text style={styles.topic}>{card.topic}</Text>

      {!isRevealed ? (
        /* Front: prompt */
        <View style={styles.face} testID={testIDs.cardFront}>
          <Text style={styles.promptText}>{card.prompt}</Text>
        </View>
      ) : (
        /* Back: reference answers */
        <View style={styles.face} testID={testIDs.cardBack}>
          <Text style={styles.answersTitle}>Reference Answers:</Text>
          {card.answers.map((a, i) => (
            <View key={i} style={styles.answerRow}>
              <Text style={styles.answerIndex}>{i + 1}.</Text>
              <Text style={styles.answerText}>
                {a.key ? `[${a.key}] ` : ""}
                {a.text}
              </Text>
            </View>
          ))}
          <Text style={styles.expectedHint}>
            Expected: {card.expectedCount} answer
            {card.expectedCount !== 1 ? "s" : ""}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 24,
    minHeight: 320,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  yieldBadge: {
    position: "absolute",
    top: 12,
    right: 12,
    backgroundColor: "#e74c3c",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    zIndex: 10,
  },
  yieldText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "bold",
  },
  topic: {
    fontSize: 13,
    color: "#7f8c8d",
    marginBottom: 12,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  face: {
    flex: 1,
    justifyContent: "center",
  },
  promptText: {
    fontSize: 18,
    lineHeight: 26,
    color: "#2c3e50",
    fontWeight: "500",
  },
  answersTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#3498db",
    marginBottom: 8,
  },
  answerRow: {
    flexDirection: "row",
    marginBottom: 6,
  },
  answerIndex: {
    fontSize: 15,
    color: "#7f8c8d",
    marginRight: 6,
    fontWeight: "600",
    minWidth: 20,
  },
  answerText: {
    fontSize: 15,
    lineHeight: 22,
    color: "#2c3e50",
    flex: 1,
  },
  expectedHint: {
    fontSize: 12,
    color: "#95a5a6",
    marginTop: 12,
  },
});