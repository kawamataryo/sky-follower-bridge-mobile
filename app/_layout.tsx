// Polyfills must be imported first, in this exact order (Hermes engine compatibility)
import "react-native-get-random-values";
import "react-native-url-polyfill/auto";
import "fast-text-encoding";

import "../global.css";

import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: true,
      }}
    >
      <Stack.Screen name="index" options={{ title: "Sky Follower Bridge" }} />
      <Stack.Screen name="webview" options={{ title: "X (Twitter)" }} />
      <Stack.Screen name="results" options={{ title: "Results" }} />
    </Stack>
  );
}
