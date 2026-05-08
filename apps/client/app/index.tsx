import { useEffect } from 'react';
import { useRouter, useSegments } from 'expo-router';
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';
import { useAuthStore } from '../src/stores/auth-store';
import type { Role } from '@attendance/contracts';

export default function Index() {
  const router = useRouter();
  const segments = useSegments();
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  useEffect(() => {
    const inAuthGroup = segments[0] === '(auth)';

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/sign-in');
    } else if (isAuthenticated && inAuthGroup) {
      // Redirect based on role
      const role: Role = user?.role || 'Employee';
      switch (role) {
        case 'Owner':
        case 'SuperAdmin':
          router.replace('/(owner)/overview');
          break;
        case 'HR':
          router.replace('/(hr)/overview');
          break;
        case 'Manager':
          router.replace('/(manager)/overview');
          break;
        case 'Employee':
        default:
          router.replace('/(employee)/today');
          break;
      }
    }
  }, [segments, router, isAuthenticated, user]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" />
      <Text style={styles.text}>Loading Attendance SaaS...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F7F5F0',
  },
  text: {
    marginTop: 16,
    fontSize: 16,
    color: '#1A1A1A',
  },
});
