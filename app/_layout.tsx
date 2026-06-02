import React from "react";
import { Text } from "react-native";
import { Tabs } from "expo-router";
import { StatusBar } from "expo-status-bar";

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: "#3498db",
          tabBarInactiveTintColor: "#95a5a6",
          headerStyle: { backgroundColor: "#fff" },
          headerTitleStyle: { color: "#2c3e50", fontWeight: "600" },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Deck",
            tabBarLabel: "Deck",
            tabBarIcon: ({ color }) => (
              <TabIcon label="📋" color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="progress"
          options={{
            title: "Progress",
            tabBarLabel: "Progress",
            tabBarButtonTestID: "tab-progress",
            tabBarIcon: ({ color }) => (
              <TabIcon label="📊" color={color} />
            ),
          }}
        />
      </Tabs>
    </>
  );
}

function TabIcon({ label, color }: { label: string; color: string }) {
  return <Text style={{ fontSize: 18, color }}>{label}</Text>;
}