import { Stack } from 'expo-router';

export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="sign-in" />
      <Stack.Screen name="password-reset" />
      <Stack.Screen name="device-bind" />
      <Stack.Screen name="tenant-setup" />
      <Stack.Screen name="setup-wizard" />
    </Stack>
  );
}
