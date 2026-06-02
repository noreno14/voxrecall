import React from "react";
import { View, Text, StyleSheet } from "react-native";
import Svg, { Rect, Line, Text as SvgText, G } from "react-native-svg";
import type { SessionStats } from "../lib/store";
import { testIDs } from "../lib/testIDs";

interface AccuracyChartProps {
  stats: SessionStats | null;
}

export function AccuracyChart({ stats }: AccuracyChartProps) {
  if (!stats || Object.keys(stats.byTopic).length === 0) {
    return (
      <View style={styles.container} testID={testIDs.chartAccuracy}>
        <Text style={styles.emptyText}>
          No data yet. Grade some cards to see your accuracy.
        </Text>
      </View>
    );
  }

  const topics = Object.entries(stats.byTopic).sort(
    ([, a], [, b]) => b.total - a.total
  );

  const barHeight = 120;
  const barWidth = 30;
  const gap = 50;
  const padding = 20;
  const width = padding * 2 + topics.length * gap;
  const maxTotal = Math.max(...topics.map(([, v]) => v.total), 1);

  return (
    <View style={styles.container} testID={testIDs.chartAccuracy}>
      <Text style={styles.title}>Accuracy by Topic</Text>
      <Svg width={width} height={barHeight + 60}>
        {/* Y-axis */}
        <Line
          x1={padding}
          y1={0}
          x2={padding}
          y2={barHeight}
          stroke="#bdc3c7"
          strokeWidth={1}
        />
        {/* Bars */}
        {topics.map(([topic, data], i) => {
          const x = padding + i * gap + (gap - barWidth) / 2;
          const accuracy = data.total > 0 ? data.correct / data.total : 0;
          const barH = barHeight * accuracy;
          return (
            <G key={topic}>
              <Rect
                x={x}
                y={barHeight - barH}
                width={barWidth}
                height={Math.max(barH, 2)}
                fill={accuracy >= 0.7 ? "#2ecc71" : accuracy >= 0.4 ? "#f39c12" : "#e74c3c"}
                rx={3}
              />
              <SvgText
                x={x + barWidth / 2}
                y={barHeight + 14}
                fontSize={9}
                fill="#7f8c8d"
                textAnchor="middle"
              >
                {Math.round(accuracy * 100)}%
              </SvgText>
              <SvgText
                x={x + barWidth / 2}
                y={barHeight + 28}
                fontSize={9}
                fill="#95a5a6"
                textAnchor="middle"
              >
                {topic.length > 12 ? topic.slice(0, 12) + "..." : topic}
              </SvgText>
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    alignItems: "center",
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    color: "#2c3e50",
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 14,
    color: "#95a5a6",
    textAlign: "center",
  },
});