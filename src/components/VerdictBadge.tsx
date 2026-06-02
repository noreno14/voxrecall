import React from "react";
import { View, Text, StyleSheet } from "react-native";
import type { Verdict } from "../hooks/useJudge";
import { testIDs } from "../lib/testIDs";

interface VerdictBadgeProps {
  verdict: Verdict;
}

export function VerdictBadge({ verdict }: VerdictBadgeProps) {
  const getVerdictStyle = () => {
    switch (verdict.verdict) {
      case "correct":
        return styles.verdictCorrect;
      case "partial":
        return styles.verdictPartial;
      case "incorrect":
        return styles.verdictIncorrect;
    }
  };

  const getTestId = () => {
    switch (verdict.verdict) {
      case "correct":
        return testIDs.verdictCorrect;
      case "partial":
        return testIDs.verdictPartial;
      case "incorrect":
        return testIDs.verdictIncorrect;
    }
  };

  const label =
    verdict.verdict === "correct"
      ? "Correct!"
      : verdict.verdict === "partial"
      ? "Partial"
      : "Incorrect";

  return (
    <View style={styles.container} testID={testIDs.verdictBadge}>
      <View style={[styles.badge, getVerdictStyle()]} testID={getTestId()}>
        <Text style={styles.verdictText}>{label}</Text>
        <Text style={styles.coverageText}>
          Coverage: {Math.round(verdict.coverage * 100)}%
        </Text>
      </View>

      {verdict.hint ? (
        <Text style={styles.hintText} testID={testIDs.verdictHint}>
          {verdict.hint}
        </Text>
      ) : null}

      {verdict.requeue && (
        <Text style={styles.requeueText}>Card will be re-queued</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#f8f9fa",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
  },
  badge: {
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
    alignItems: "center",
    minWidth: 140,
  },
  verdictCorrect: {
    backgroundColor: "#2ecc71",
  },
  verdictPartial: {
    backgroundColor: "#f39c12",
  },
  verdictIncorrect: {
    backgroundColor: "#e74c3c",
  },
  verdictText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  coverageText: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 12,
    marginTop: 2,
  },
  hintText: {
    fontSize: 14,
    color: "#2c3e50",
    marginTop: 10,
    textAlign: "center",
    lineHeight: 20,
  },
  requeueText: {
    fontSize: 12,
    color: "#e74c3c",
    marginTop: 6,
    fontStyle: "italic",
  },
});