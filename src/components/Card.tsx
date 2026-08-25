import React from 'react';
import { StyleSheet, View, ViewProps } from 'react-native';
import { colors, radius, shadow, spacing } from '../theme/theme';

interface CardProps extends ViewProps {
  padded?: boolean;
  raised?: boolean;
}

export function Card({ style, padded = true, raised = false, children, ...rest }: CardProps) {
  return (
    <View
      style={[styles.base, padded && styles.padded, raised ? shadow.raised : shadow.card, style]}
      {...rest}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
  },
  padded: {
    padding: spacing.lg,
  },
});
