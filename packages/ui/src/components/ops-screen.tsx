import React from 'react';
import { View, StyleSheet, ScrollView, SafeAreaView, ViewStyle } from 'react-native';
import { colors, spacing } from '../tokens/design-tokens';
import { useRTL } from '../hooks/use-rtl';

export interface OpsScreenProps {
  children: React.ReactNode;
  scrollable?: boolean;
  style?: ViewStyle;
  contentContainerStyle?: ViewStyle;
}

export function OpsScreen({
  children,
  scrollable = false,
  style,
  contentContainerStyle,
}: OpsScreenProps) {
  const { direction } = useRTL();

  const screenStyle: ViewStyle = {
    flex: 1,
    backgroundColor: colors.canvas,
    flexDirection: 'column',
  };

  if (scrollable) {
    return (
      <SafeAreaView style={[styles.safeArea, { direction: direction as 'rtl' | 'ltr' }]}>
        <ScrollView
          style={[screenStyle, style]}
          contentContainerStyle={[styles.scrollContent, contentContainerStyle]}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { direction: direction as 'rtl' | 'ltr' }]}>
      <View style={[screenStyle, style]}>
        <View style={[styles.content, contentContainerStyle]}>{children}</View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
});
