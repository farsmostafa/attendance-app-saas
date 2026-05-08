import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { colors, spacing, fontSize, fontWeight, typography } from '../tokens/design-tokens';

export interface OpsHeroProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  statusChip?: React.ReactNode;
  style?: ViewStyle;
  titleStyle?: TextStyle;
  subtitleStyle?: TextStyle;
}

export function OpsHero({
  title,
  subtitle,
  actions,
  statusChip,
  style,
  titleStyle,
  subtitleStyle,
}: OpsHeroProps) {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.headerRow}>
        <View style={styles.titleSection}>
          <Text style={[styles.title, titleStyle]}>{title}</Text>
          {subtitle && <Text style={[styles.subtitle, subtitleStyle]}>{subtitle}</Text>}
        </View>
        {statusChip && <View style={styles.statusChipContainer}>{statusChip}</View>}
      </View>
      {actions && <View style={styles.actionsContainer}>{actions}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.xl,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  titleSection: {
    flex: 1,
  },
  title: {
    ...typography.heading.lg,
    color: colors.ink,
  },
  subtitle: {
    ...typography.body.md,
    color: colors.gray500,
    marginTop: spacing.xs,
  },
  statusChipContainer: {
    marginStart: spacing.md,
  },
  actionsContainer: {
    marginTop: spacing.md,
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
