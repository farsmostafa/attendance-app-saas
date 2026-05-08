import React from 'react';
import { View, StyleSheet, ViewStyle, Pressable } from 'react-native';
import { colors, spacing, borderRadius, borderWidth, shadow } from '../tokens/design-tokens';

export interface OpsCardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
  contentStyle?: ViewStyle;
  variant?: 'default' | 'elevated' | 'outlined';
}

export function OpsCard({
  children,
  onPress,
  style,
  contentStyle,
  variant = 'default',
}: OpsCardProps) {
  const cardStyle: ViewStyle = {
    backgroundColor: colors.surface,
    borderWidth: borderWidth.md,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
  };

  if (variant === 'elevated') {
    cardStyle.boxShadow = shadow.brutal;
  }

  if (variant === 'outlined') {
    cardStyle.borderWidth = borderWidth.sm;
    cardStyle.borderColor = colors.borderLight;
  }

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [cardStyle, style, pressed && styles.pressed]}
      >
        <View style={contentStyle}>{children}</View>
      </Pressable>
    );
  }

  return (
    <View style={[cardStyle, style]}>
      <View style={contentStyle}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.9,
    transform: [{ translateY: 1 }],
  },
});
