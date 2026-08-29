import React from 'react';
import { StyleSheet, View, ViewProps } from 'react-native';
import { radius, shadow, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

interface CardProps extends ViewProps {
  padded?: boolean;
  raised?: boolean;
}

export function Card({ style, padded = true, raised = false, children, ...rest }: CardProps) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <View
      style={[styles.base, padded && styles.padded, raised ? shadow.raised : shadow.card, style]}
      {...rest}
    >
      {children}
    </View>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
    base: {
      backgroundColor: colors.surface,
      borderRadius: radius.md,
    },
    padded: {
      padding: spacing.lg,
    },
  });
}
