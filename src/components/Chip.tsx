import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { radius, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

interface ChipProps {
  label: string;
  active?: boolean;
  onPress?: () => void;
  color?: string;
}

export function Chip({ label, active = false, onPress, color }: ChipProps) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const resolvedColor = color ?? colors.primary;
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      style={[
        styles.base,
        { borderColor: active ? resolvedColor : colors.border, backgroundColor: active ? resolvedColor : colors.surface },
      ]}
    >
      <Text style={[styles.text, { color: active ? colors.white : colors.textSecondary }]}>{label}</Text>
    </TouchableOpacity>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
    base: {
      paddingVertical: 8,
      paddingHorizontal: spacing.md,
      borderRadius: radius.pill,
      borderWidth: 1,
      marginRight: spacing.sm,
    },
    text: { ...typography.smallMedium },
  });
}
