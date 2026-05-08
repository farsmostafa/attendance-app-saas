import React, { useState, useCallback } from 'react';
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  TextInputProps,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { colors, spacing, borderRadius, borderWidth, typography } from '../tokens/design-tokens';

export type OpsInputState = 'default' | 'valid' | 'error' | 'disabled';

export interface OpsInputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  helperText?: string;
  errorText?: string;
  state?: OpsInputState;
  containerStyle?: ViewStyle;
  labelStyle?: TextStyle;
  inputStyle?: TextStyle;
  errorStyle?: TextStyle;
  required?: boolean;
}

const stateBorderColors: Record<OpsInputState, string> = {
  default: colors.borderLight,
  valid: '#22C55E',
  error: colors.red,
  disabled: colors.gray300,
};

const stateFocusColors: Record<OpsInputState, string> = {
  default: colors.blue,
  valid: '#22C55E',
  error: colors.red,
  disabled: colors.gray300,
};

export function OpsInput({
  label,
  helperText,
  errorText,
  state = 'default',
  containerStyle,
  labelStyle,
  inputStyle,
  errorStyle,
  required = false,
  editable = true,
  ...textInputProps
}: OpsInputProps) {
  const [isFocused, setIsFocused] = useState(false);

  const effectiveState = editable ? state : 'disabled';
  const borderColor = stateBorderColors[effectiveState];
  const focusColor = isFocused ? stateFocusColors[effectiveState] : borderColor;

  const handleFocus = useCallback(() => {
    setIsFocused(true);
    textInputProps.onFocus?.();
  }, [textInputProps.onFocus]);

  const handleBlur = useCallback(() => {
    setIsFocused(false);
    textInputProps.onBlur?.();
  }, [textInputProps.onBlur]);

  return (
    <View style={[styles.container, containerStyle]}>
      {label && (
        <Text style={[styles.label, labelStyle]}>
          {label}
          {required && <Text style={styles.requiredIndicator}> *</Text>}
        </Text>
      )}
      <View
        style={[
          styles.inputWrapper,
          { borderColor: focusColor },
          effectiveState === 'error' && styles.errorBorderWidth,
        ]}
      >
        <TextInput
          style={[styles.input, effectiveState === 'disabled' && styles.disabledInput, inputStyle]}
          placeholderTextColor={colors.gray400}
          editable={editable}
          onFocus={handleFocus}
          onBlur={handleBlur}
          {...textInputProps}
        />
      </View>
      {errorText && effectiveState === 'error' && (
        <Text style={[styles.errorText, errorStyle]} accessibilityLiveRegion="polite">
          {errorText}
        </Text>
      )}
      {helperText && !errorText && <Text style={styles.helperText}>{helperText}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  label: {
    ...typography.label.sm,
    color: colors.ink,
    marginBottom: spacing.xs,
  },
  requiredIndicator: {
    color: colors.red,
  },
  inputWrapper: {
    borderWidth: borderWidth.md,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  errorBorderWidth: {
    borderWidth: borderWidth.md,
  },
  input: {
    ...typography.body.md,
    color: colors.ink,
    padding: spacing.md,
    minHeight: 44,
  },
  disabledInput: {
    backgroundColor: colors.gray100,
    color: colors.gray500,
  },
  errorText: {
    ...typography.body.sm,
    color: colors.red,
    marginTop: spacing.xs,
  },
  helperText: {
    ...typography.body.sm,
    color: colors.gray500,
    marginTop: spacing.xs,
  },
});
