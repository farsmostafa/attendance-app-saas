import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors, spacing, borderRadius, borderWidth, typography } from '../tokens/design-tokens';

export interface OpsPanelProps {
  title?: string;
  children: React.ReactNode;
  headerAction?: React.ReactNode;
  style?: ViewStyle;
  contentStyle?: ViewStyle;
  variant?: 'default' | 'compact';
}

export function OpsPanel({
  title,
  children,
  headerAction,
  style,
  contentStyle,
  variant = 'default',
}: OpsPanelProps) {
  return (
    <View style={[styles.container, style]}>
      {title && (
        <View style={styles.header}>
          <Text style={styles.title}>{title}</Text>
          {headerAction && <View>{headerAction}</View>}
        </View>
      )}
      <View style={[variant === 'compact' ? styles.compactContent : styles.content, contentStyle]}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderWidth: borderWidth.md,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.ink,
    borderBottomWidth: borderWidth.md,
    borderBottomColor: colors.border,
  },
  title: {
    ...typography.label.md,
    color: colors.inkInverse,
    fontWeight: '600',
  },
  content: {
    padding: spacing.lg,
  },
  compactContent: {
    padding: spacing.md,
  },
});
