import React from 'react';
import { Text, StyleSheet, Pressable, PressableProps, ViewStyle, TextStyle } from 'react-native';
import {
  colors,
  spacing,
  borderRadius,
  borderWidth,
  typography,
  shadow,
  touchTarget,
} from '../tokens/design-tokens';

export type OpsButtonVariant = 'primary' | 'secondary' | 'destructive' | 'ghost';
export type OpsButtonSize = 'sm' | 'md' | 'lg';

export interface OpsButtonProps extends Omit<PressableProps, 'style'> {
  label: string;
  variant?: OpsButtonVariant;
  size?: OpsButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: ViewStyle;
  labelStyle?: TextStyle;
}

const variantStyles: Record<
  OpsButtonVariant,
  { default: ViewStyle; pressed: ViewStyle; label: TextStyle }
> = {
  primary: {
    default: { backgroundColor: colors.teal, borderColor: colors.ink },
    pressed: { backgroundColor: colors.tealPressed, opacity: 0.9 },
    label: { color: colors.ink, fontWeight: '600' },
  },
  secondary: {
    default: { backgroundColor: colors.blue, borderColor: colors.ink },
    pressed: { backgroundColor: colors.bluePressed, opacity: 0.9 },
    label: { color: '#FFFFFF', fontWeight: '600' },
  },
  destructive: {
    default: { backgroundColor: colors.red, borderColor: colors.ink },
    pressed: { backgroundColor: colors.redPressed, opacity: 0.9 },
    label: { color: '#FFFFFF', fontWeight: '600' },
  },
  ghost: {
    default: { backgroundColor: 'transparent', borderColor: 'transparent' },
    pressed: { backgroundColor: colors.gray100 },
    label: { color: colors.ink, fontWeight: '500' },
  },
};

const sizeStyles: Record<OpsButtonSize, { container: ViewStyle; label: TextStyle }> = {
  sm: {
    container: {
      paddingVertical: spacing.xs,
      paddingHorizontal: spacing.sm,
      minHeight: touchTarget.minimum,
    },
    label: { ...typography.body.sm },
  },
  md: {
    container: {
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
      minHeight: touchTarget.comfortable,
    },
    label: { ...typography.body.md },
  },
  lg: {
    container: { paddingVertical: spacing.md, paddingHorizontal: spacing.lg, minHeight: 56 },
    label: { ...typography.label.md },
  },
};

export function OpsButton({
  label,
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  rightIcon,
  disabled = false,
  accessibilityLabel,
  style,
  labelStyle,
  ...pressableProps
}: OpsButtonProps) {
  const vStyles = variantStyles[variant];
  const sStyles = sizeStyles[size];

  const isDisabled = disabled || loading;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.base,
        vStyles.default,
        sStyles.container,
        isDisabled && styles.disabled,
        pressed && !isDisabled && vStyles.pressed,
        style,
      ]}
      disabled={isDisabled}
      accessibilityLabel={accessibilityLabel || label}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      {...pressableProps}
    >
      {loading && <Text style={[styles.loader, sStyles.label]}>...</Text>}
      {!loading && leftIcon && <>{leftIcon}</>}
      {!loading && (
        <Text
          style={[
            styles.label,
            vStyles.label,
            sStyles.label,
            isDisabled && styles.disabledLabel,
            labelStyle,
          ]}
        >
          {label}
        </Text>
      )}
      {!loading && rightIcon && <>{rightIcon}</>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: borderWidth.sm,
    borderRadius: borderRadius.sm,
    gap: spacing.xs,
  },
  disabled: {
    opacity: 0.5,
  },
  disabledLabel: {
    opacity: 0.6,
  },
  label: {
    textAlign: 'center',
  },
  loader: {
    marginEnd: spacing.xs,
  },
});
