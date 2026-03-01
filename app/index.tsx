import { View, Text } from "react-native";

export default function LoginScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-white">
      <Text className="text-xl font-bold text-gray-900">Login Screen</Text>
      <Text className="mt-2 text-gray-500">Bluesky authentication (Phase 2)</Text>
    </View>
  );
}
