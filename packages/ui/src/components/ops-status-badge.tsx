import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { colors, spacing, borderRadius, borderWidth, typography } from '../tokens/design-tokens';

export type OpsStatusType =
  | 'final'
  | 'rejected'
  | 'adjusted'
  | 'pendingVerification'
  | 'pending'
  | 'approved'
  | 'active';

export interface OpsStatusBadgeProps {
  status: OpsStatusType;
  label?: string;
  style?: ViewStyle;
  labelStyle?: TextStyle;
}

const statusConfig: Record<
  OpsStatusType,
  { backgroundColor: string; borderColor: string; textColor: string; defaultLabel: string }
> = {
  final: {
    backgroundColor: colors.surface,
    borderColor: colors.ink,
    textColor: colors.ink,
    defaultLabel: 'Final',
  },
  rejected: {
    backgroundColor: colors.red,
    borderColor: colors.redPressed,
    textColor: '#FFFFFF',
    defaultLabel: 'Rejected',
  },
  adjusted: {
    backgroundColor: colors.amber,
    borderColor: colors.amberPressed,
    textColor: colors.ink,
    defaultLabel: 'Adjusted',
  },
  pendingVerification: {
    backgroundColor: colors.blue,
    borderColor: colors.bluePressed,
    textColor: '#FFFFFF',
    defaultLabel: 'Pending Verification',
  },
  pending: {
    backgroundColor: colors.amber,
    borderColor: colors.amberPressed,
    textColor: colors.ink,
    defaultLabel: 'Pending',
  },
  approved: {
    backgroundColor: '#22C55E',
    borderColor: '#15803D',
    textColor: '#FFFFFF',
    defaultLabel: 'Approved',
  },
  active: {
    backgroundColor: colors.teal,
    borderColor: colors.tealPressed,
    textColor: '#FFFFFF',
    defaultLabel: 'Active',
  },
};

export function OpsStatusBadge({ status, label, style, labelStyle }: OpsStatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: config.backgroundColor, borderColor: config.borderColor },
        style,
      ]}
      accessibilityRole="text"
      accessibilityLabel={`Status: ${label || config.defaultLabel}`}
    >
      <Text style={[styles.label, { color: config.textColor }, labelStyle]}>
        {label || config.defaultLabel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    borderWidth: borderWidth.sm,
    alignSelf: 'flex-start',
  },
  label: {
    ...typography.body.xs,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
