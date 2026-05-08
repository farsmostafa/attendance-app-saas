import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { colors, spacing, borderRadius, borderWidth, typography } from '../tokens/design-tokens';
import { OpsButton, OpsButtonProps } from './ops-button';

export interface OpsEmptyStateProps {
  title?: string;
  description: string;
  icon?: React.ReactNode;
  action?: OpsButtonProps;
  style?: ViewStyle;
  titleStyle?: TextStyle;
  descriptionStyle?: TextStyle;
}

export function OpsEmptyState({
  title,
  description,
  icon,
  action,
  style,
  titleStyle,
  descriptionStyle,
}: OpsEmptyStateProps) {
  return (
    <View
      style={[styles.container, style]}
      accessibilityRole="text"
      accessibilityLabel={title || description}
    >
      {icon && <View style={styles.iconContainer}>{icon}</View>}
      {title && <Text style={[styles.title, titleStyle]}>{title}</Text>}
      <Text style={[styles.description, descriptionStyle]}>{description}</Text>
      {action && (
        <View style={styles.actionContainer}>
          <OpsButton {...action} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing['3xl'],
    backgroundColor: colors.surface,
    borderWidth: borderWidth.md,
    borderColor: colors.borderLight,
    borderRadius: borderRadius.lg,
    borderStyle: 'dashed',
  },
  iconContainer: {
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.heading.sm,
    color: colors.ink,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  description: {
    ...typography.body.md,
    color: colors.gray500,
    textAlign: 'center',
    maxWidth: 320,
  },
  actionContainer: {
    marginTop: spacing.lg,
  },
});
