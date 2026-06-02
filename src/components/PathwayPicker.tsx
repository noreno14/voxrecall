import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from "react-native";
import type { Card } from "../lib/cards";
import { getUniqueTopics, countByTopic, orderCards } from "../lib/pathway";
import { testIDs, filterTopicId, deckCountId } from "../lib/testIDs";
import type { PathwayMode } from "../lib/pathway";

interface PathwayPickerProps {
  cards: Card[];
  currentMode: PathwayMode;
  currentFilter?: { topic?: string };
  onModeChange: (mode: PathwayMode) => void;
  onFilterChange: (filter?: { topic?: string }) => void;
}

export function PathwayPicker({
  cards,
  currentMode,
  currentFilter,
  onModeChange,
  onFilterChange,
}: PathwayPickerProps) {
  const [isOpen, setIsOpen] = useState(false);

  const topics = getUniqueTopics(cards);

  const handleModeSelect = useCallback(
    (mode: PathwayMode) => {
      onModeChange(mode);
      if (mode !== "manual") {
        // Default / Adaptive: nothing more to pick — close the menu.
        onFilterChange(undefined);
        setIsOpen(false);
      }
      // Manual: keep the menu open so the topic-filter list stays visible
      // for the user to choose a topic (and so the deck-count badge shows).
    },
    [onModeChange, onFilterChange]
  );

  const handleTopicSelect = useCallback(
    (topic: string) => {
      onFilterChange({ topic });
      // Topic chosen — close the menu. The deck-count badge below the picker
      // stays visible so the user (and the acceptance test) can see the count.
      setIsOpen(false);
    },
    [onFilterChange]
  );

  return (
    <View style={styles.container}>
      {/* Picker trigger */}
      <TouchableOpacity
        style={styles.pickerButton}
        onPress={() => setIsOpen(!isOpen)}
        testID={testIDs.pathwayPicker}
      >
        <Text style={styles.pickerText}>
          Mode: {currentMode === "default"
            ? "Default"
            : currentMode === "adaptive"
            ? "Adaptive"
            : "Manual"}
        </Text>
        <Text style={styles.pickerArrow}>{isOpen ? "▲" : "▼"}</Text>
      </TouchableOpacity>

      {isOpen && (
        <View style={styles.dropdown}>
          {/* Mode options */}
          <TouchableOpacity
            style={[
              styles.modeOption,
              currentMode === "default" && styles.modeOptionActive,
            ]}
            onPress={() => handleModeSelect("default")}
            testID={testIDs.modeDefault}
          >
            <Text
              style={[
                styles.modeText,
                currentMode === "default" && styles.modeTextActive,
              ]}
            >
              Default (High-yield)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.modeOption,
              currentMode === "adaptive" && styles.modeOptionActive,
            ]}
            onPress={() => handleModeSelect("adaptive")}
            testID={testIDs.modeAdaptive}
          >
            <Text
              style={[
                styles.modeText,
                currentMode === "adaptive" && styles.modeTextActive,
              ]}
            >
              Adaptive
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.modeOption,
              currentMode === "manual" && styles.modeOptionActive,
            ]}
            onPress={() => handleModeSelect("manual")}
            testID={testIDs.modeManual}
          >
            <Text
              style={[
                styles.modeText,
                currentMode === "manual" && styles.modeTextActive,
              ]}
            >
              Manual (Topic Filter)
            </Text>
          </TouchableOpacity>

          {/* Topic filter (visible only in manual mode) */}
          {currentMode === "manual" && (
            <View style={styles.topicSection}>
              <Text style={styles.topicSectionTitle}>Filter by topic:</Text>
              <ScrollView style={styles.topicList}>
                {topics.map((topic) => {
                  const count = countByTopic(cards, topic);
                  const isActive = currentFilter?.topic === topic;
                  return (
                    <TouchableOpacity
                      key={topic}
                      style={[
                        styles.topicOption,
                        isActive && styles.topicOptionActive,
                      ]}
                      onPress={() => handleTopicSelect(topic)}
                      testID={filterTopicId(topic)}
                    >
                      <Text
                        style={[
                          styles.topicText,
                          isActive && styles.topicTextActive,
                        ]}
                      >
                        {topic}
                      </Text>
                      <Text style={styles.topicCount}>{count}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}
        </View>
      )}

      {/* Deck count badge — lives OUTSIDE the dropdown so it stays visible
          after the menu closes on topic selection. */}
      {currentMode === "manual" && currentFilter?.topic && (
        <View
          style={styles.deckCount}
          testID={deckCountId(countByTopic(cards, currentFilter.topic))}
        >
          <Text style={styles.deckCountText}>
            {countByTopic(cards, currentFilter.topic)} cards
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 8,
    zIndex: 100,
  },
  pickerButton: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#f0f0f0",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  pickerText: {
    fontSize: 14,
    color: "#2c3e50",
    fontWeight: "500",
  },
  pickerArrow: {
    fontSize: 12,
    color: "#7f8c8d",
  },
  dropdown: {
    backgroundColor: "#fff",
    borderRadius: 10,
    marginTop: 4,
    padding: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 6,
  },
  modeOption: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  modeOptionActive: {
    backgroundColor: "#e8f4fd",
  },
  modeText: {
    fontSize: 14,
    color: "#2c3e50",
  },
  modeTextActive: {
    color: "#3498db",
    fontWeight: "600",
  },
  topicSection: {
    borderTopWidth: 1,
    borderTopColor: "#eee",
    marginTop: 8,
    paddingTop: 8,
  },
  topicSectionTitle: {
    fontSize: 12,
    color: "#95a5a6",
    marginBottom: 6,
  },
  topicList: {
    maxHeight: 200,
  },
  topicOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  topicOptionActive: {
    backgroundColor: "#e8f8f0",
  },
  topicText: {
    fontSize: 13,
    color: "#2c3e50",
  },
  topicTextActive: {
    color: "#27ae60",
    fontWeight: "600",
  },
  topicCount: {
    fontSize: 12,
    color: "#95a5a6",
    backgroundColor: "#f0f0f0",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  deckCount: {
    alignItems: "center",
    marginTop: 8,
    paddingVertical: 6,
    backgroundColor: "#f0f0f0",
    borderRadius: 8,
  },
  deckCountText: {
    fontSize: 13,
    color: "#7f8c8d",
  },
});