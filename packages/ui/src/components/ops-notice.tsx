import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { colors, spacing, borderRadius, borderWidth, typography } from '../tokens/design-tokens';

export type OpsNoticeType = 'info' | 'warning' | 'error' | 'success';

export interface OpsNoticeProps {
  type?: OpsNoticeType;
  title?: string;
  message: string;
  action?: React.ReactNode;
  style?: ViewStyle;
  titleStyle?: TextStyle;
  messageStyle?: TextStyle;
  dismissible?: boolean;
  onDismiss?: () => void;
}

const noticeConfig: Record<
  OpsNoticeType,
  { backgroundColor: string; borderColor: string; icon: string }
> = {
  info: {
    backgroundColor: '#EFF6FF',
    borderColor: colors.blue,
    icon: 'ℹ',
  },
  warning: {
    backgroundColor: '#FFFBEB',
    borderColor: colors.amber,
    icon: '⚠',
  },
  error: {
    backgroundColor: '#FEF2F2',
    borderColor: colors.red,
    icon: '✕',
  },
  success: {
    backgroundColor: '#F0FDF4',
    borderColor: '#22C55E',
    icon: '✓',
  },
};

export function OpsNotice({
  type = 'info',
  title,
  message,
  action,
  style,
  titleStyle,
  messageStyle,
  dismissible = false,
  onDismiss,
}: OpsNoticeProps) {
  const config = noticeConfig[type];

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: config.backgroundColor, borderColor: config.borderColor },
        style,
      ]}
      role="alert"
      accessibilityLiveRegion="polite"
    >
      <Text style={styles.icon} accessibilityHidden>
        {config.icon}
      </Text>
      <View style={styles.content}>
        {title && <Text style={[styles.title, titleStyle]}>{title}</Text>}
        <Text style={[styles.message, messageStyle]}>{message}</Text>
        {action && <View style={styles.actionContainer}>{action}</View>}
      </View>
      {dismissible && onDismiss && (
        <Text
          style={styles.dismissButton}
          onPress={onDismiss}
          accessibilityLabel="Dismiss notice"
          accessibilityRole="button"
        >
          ✕
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: borderWidth.md,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginVertical: spacing.sm,
  },
  icon: {
    ...typography.body.lg,
    marginEnd: spacing.sm,
    marginTop: spacing.xs,
  },
  content: {
    flex: 1,
  },
  title: {
    ...typography.label.sm,
    color: colors.ink,
    marginBottom: spacing.xs,
  },
  message: {
    ...typography.body.sm,
    color: colors.gray700,
    lineHeight: 20,
  },
  actionContainer: {
    marginTop: spacing.sm,
  },
  dismissButton: {
    ...typography.body.md,
    color: colors.gray500,
    marginStart: spacing.sm,
    padding: spacing.xs,
  },
});
