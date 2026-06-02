import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import { AccuracyChart } from "../src/components/AccuracyChart";
import {
  getStats,
  exportAttemptsJSON,
  clearAttempts,
  type SessionStats,
} from "../src/lib/store";
import { testIDs } from "../src/lib/testIDs";

export default function ProgressScreen() {
  const [stats, setStats] = useState<SessionStats | null>(null);
  const [exported, setExported] = useState(false);

  const refresh = useCallback(async () => {
    const s = await getStats();
    setStats(s);
  }, []);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 5000);
    return () => clearInterval(interval);
  }, [refresh]);

  const handleExport = useCallback(async () => {
    const json = await exportAttemptsJSON();
    const fileName = `voxrecall-export-${Date.now()}.json`;
    const fileUri = FileSystem.documentDirectory + fileName;
    await FileSystem.writeAsStringAsync(fileUri, json, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, {
        mimeType: "application/json",
        dialogTitle: "Export Attempt Log",
      });
    } else {
      Alert.alert("Export", `Saved to ${fileUri}`);
    }
    setExported(true);
    setTimeout(() => setExported(false), 3000);
  }, []);

  const handleClear = useCallback(() => {
    Alert.alert(
      "Clear All Data",
      "This will delete all your attempts. Are you sure?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: async () => {
            await clearAttempts();
            setStats(null);
          },
        },
      ]
    );
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Summary */}
        {stats && (
          <View style={styles.summaryContainer}>
            <Text style={styles.summaryTitle}>Session Summary</Text>
            <View style={styles.summaryRow}>
              <SummaryCard
                label="Total"
                value={stats.total}
                color="#3498db"
              />
              <SummaryCard
                label="Correct"
                value={stats.correct}
                color="#2ecc71"
              />
              <SummaryCard
                label="Partial"
                value={stats.partial}
                color="#f39c12"
              />
              <SummaryCard
                label="Incorrect"
                value={stats.incorrect}
                color="#e74c3c"
              />
            </View>
            <View style={styles.accuracyContainer}>
              <Text style={styles.accuracyText}>
                Overall Accuracy:{" "}
                {stats.total > 0
                  ? Math.round(
                      ((stats.correct + stats.partial * 0.5) /
                        stats.total) *
                        100
                    )
                  : 0}
                %
              </Text>
            </View>
          </View>
        )}

        {/* Chart */}
        <AccuracyChart stats={stats} />

        {/* Export */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={styles.exportButton}
            onPress={handleExport}
            testID={testIDs.exportJsonButton}
          >
            <Text style={styles.exportButtonText}>Export JSON</Text>
          </TouchableOpacity>

          {exported && (
            <View testID={testIDs.exportSuccess}>
              <Text style={styles.exportSuccessText}>
                Export successful!
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={styles.clearButton}
            onPress={handleClear}
          >
            <Text style={styles.clearButtonText}>Clear All Data</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SummaryCard({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <View style={[styles.summaryCard, { borderTopColor: color }]}>
      <Text style={[styles.summaryCardValue, { color }]}>{value}</Text>
      <Text style={styles.summaryCardLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f6fa",
  },
  scrollContent: {
    paddingBottom: 40,
  },
  summaryContainer: {
    padding: 16,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#2c3e50",
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
    borderTopWidth: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  summaryCardValue: {
    fontSize: 24,
    fontWeight: "bold",
  },
  summaryCardLabel: {
    fontSize: 11,
    color: "#95a5a6",
    marginTop: 2,
  },
  accuracyContainer: {
    marginTop: 12,
    alignItems: "center",
  },
  accuracyText: {
    fontSize: 16,
    color: "#2c3e50",
    fontWeight: "500",
  },
  actionsContainer: {
    padding: 16,
    alignItems: "center",
    gap: 12,
  },
  exportButton: {
    backgroundColor: "#3498db",
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 10,
  },
  exportButtonText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
  },
  exportSuccessText: {
    color: "#27ae60",
    fontSize: 13,
    fontWeight: "500",
  },
  clearButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  clearButtonText: {
    color: "#e74c3c",
    fontSize: 13,
  },
});