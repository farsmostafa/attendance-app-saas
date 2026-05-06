import { Stack } from 'expo-router';
export default function PlatformLayout() {
  return <Stack screenOptions={{ headerShown: false }}><Stack.Screen name="dashboard" /></Stack>;
}
