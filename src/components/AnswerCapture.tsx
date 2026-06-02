import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { useSpeech } from "../hooks/useSpeech";
import type { VerdictValue } from "../lib/store";
import { testIDs } from "../lib/testIDs";

interface AnswerCaptureProps {
  // AnswerCapture only triggers grading; the resulting verdict is owned by
  // CardDeck via state, so this callback resolves with no value.
  onGrade: (transcript: string) => Promise<void>;
  onSelfGrade: (verdict: VerdictValue) => void;
}

export function AnswerCapture({ onGrade, onSelfGrade }: AnswerCaptureProps) {
  const speech = useSpeech();
  const [editedTranscript, setEditedTranscript] = useState("");
  const [isGrading, setIsGrading] = useState(false);

  const displayTranscript = editedTranscript || speech.transcript;

  const handleSpeakStart = useCallback(async () => {
    await speech.start();
  }, [speech]);

  const handleSpeakStop = useCallback(() => {
    speech.stop();
  }, [speech]);

  const handleConfirm = useCallback(async () => {
    if (!displayTranscript.trim()) return;
    setIsGrading(true);
    await onGrade(displayTranscript);
    setIsGrading(false);
  }, [displayTranscript, onGrade]);

  const handleTranscriptChange = useCallback(
    (text: string) => {
      setEditedTranscript(text);
    },
    []
  );

  return (
    <View style={styles.container}>
      {/* Speak button */}
      <TouchableOpacity
        style={[
          styles.speakButton,
          speech.isListening && styles.speakButtonActive,
        ]}
        onPressIn={handleSpeakStart}
        onPressOut={handleSpeakStop}
        testID={testIDs.speakButton}
      >
        <Text style={styles.speakButtonText}>
          {speech.isListening ? "Listening..." : "Hold to Speak"}
        </Text>
      </TouchableOpacity>

      {/* Mic meter */}
      {speech.isListening && (
        <View style={styles.meterContainer} testID={testIDs.micMeter}>
          <View
            style={[styles.meterBar, { width: `${Math.min(speech.level * 100, 100)}%` }]}
          />
        </View>
      )}

      {/* Error */}
      {speech.error && (
        <Text style={styles.errorText}>{speech.error}</Text>
      )}

      {/* Transcript */}
      <Text style={styles.transcriptLabel}>Your Answer:</Text>
      <Text style={styles.transcriptText} testID={testIDs.transcriptText}>
        {displayTranscript || "(speak or type your answer)"}
      </Text>

      {/* Editable transcript field */}
      <TextInput
        style={styles.transcriptInput}
        value={displayTranscript}
        onChangeText={handleTranscriptChange}
        placeholder="Edit or type your answer..."
        placeholderTextColor="#bdc3c7"
        testID={testIDs.transcriptEdit}
      />

      {/* Confirm button */}
      <TouchableOpacity
        style={[
          styles.confirmButton,
          (!displayTranscript.trim() || isGrading) && styles.confirmButtonDisabled,
        ]}
        onPress={handleConfirm}
        disabled={!displayTranscript.trim() || isGrading}
        testID={testIDs.confirmButton}
      >
        <Text style={styles.confirmButtonText}>
          {isGrading ? "Grading..." : "Confirm & Grade"}
        </Text>
      </TouchableOpacity>

      {/* Self-grade fallback */}
      <View style={styles.selfGradeContainer}>
        <Text style={styles.selfGradeLabel}>Or grade yourself:</Text>
        <View style={styles.selfGradeRow}>
          <TouchableOpacity
            style={[styles.selfGradeButton, styles.selfGradeGot]}
            onPress={() => onSelfGrade("correct")}
            testID={testIDs.selfgradeGot}
          >
            <Text style={styles.selfGradeText}>Got it</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.selfGradeButton, styles.selfGradePartly]}
            onPress={() => onSelfGrade("partial")}
            testID={testIDs.selfgradePartly}
          >
            <Text style={styles.selfGradeText}>Partly</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.selfGradeButton, styles.selfGradeMissed]}
            onPress={() => onSelfGrade("incorrect")}
            testID={testIDs.selfgradeMissed}
          >
            <Text style={styles.selfGradeText}>Missed</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#f8f9fa",
    borderRadius: 12,
    padding: 16,
  },
  speakButton: {
    backgroundColor: "#2ecc71",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 8,
  },
  speakButtonActive: {
    backgroundColor: "#27ae60",
  },
  speakButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  meterContainer: {
    height: 6,
    backgroundColor: "#ecf0f1",
    borderRadius: 3,
    marginBottom: 8,
    overflow: "hidden",
  },
  meterBar: {
    height: "100%",
    backgroundColor: "#2ecc71",
    borderRadius: 3,
  },
  errorText: {
    color: "#e74c3c",
    fontSize: 12,
    marginBottom: 8,
  },
  transcriptLabel: {
    fontSize: 12,
    color: "#7f8c8d",
    marginBottom: 4,
  },
  transcriptText: {
    fontSize: 15,
    color: "#2c3e50",
    marginBottom: 8,
    fontStyle: "italic",
  },
  transcriptInput: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#dcdde1",
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    color: "#2c3e50",
    marginBottom: 12,
  },
  confirmButton: {
    backgroundColor: "#3498db",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 12,
  },
  confirmButtonDisabled: {
    opacity: 0.5,
  },
  confirmButtonText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
  },
  selfGradeContainer: {
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
    paddingTop: 12,
  },
  selfGradeLabel: {
    fontSize: 12,
    color: "#95a5a6",
    marginBottom: 8,
    textAlign: "center",
  },
  selfGradeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  selfGradeButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  selfGradeGot: {
    backgroundColor: "#2ecc71",
  },
  selfGradePartly: {
    backgroundColor: "#f39c12",
  },
  selfGradeMissed: {
    backgroundColor: "#e74c3c",
  },
  selfGradeText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600",
  },
});