import { Stack } from 'expo-router';
export default function ManagerLayout() {
  return <Stack screenOptions={{ headerShown: false }}><Stack.Screen name="overview" /></Stack>;
}
