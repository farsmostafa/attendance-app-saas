import { Stack } from 'expo-router';
export default function HrLayout() {
  return <Stack screenOptions={{ headerShown: false }}><Stack.Screen name="overview" /></Stack>;
}
