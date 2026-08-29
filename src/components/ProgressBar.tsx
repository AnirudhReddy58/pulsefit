import React from 'react';
import { StyleSheet, View } from 'react-native';
import { radius } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

interface ProgressBarProps {
  progress: number; // 0..1
  color?: string;
  trackColor?: string;
  height?: number;
}

export function ProgressBar({
  progress,
  color,
  trackColor,
  height = 8,
}: ProgressBarProps) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const resolvedColor = color ?? colors.primary;
  const resolvedTrackColor = trackColor ?? colors.surfaceAlt;
  const pct = Math.max(0, Math.min(progress, 1)) * 100;
  return (
    <View style={[styles.track, { backgroundColor: resolvedTrackColor, height, borderRadius: height / 2 }]}>
      <View
        style={[
          styles.fill,
          { width: `${pct}%`, backgroundColor: resolvedColor, height, borderRadius: height / 2 },
        ]}
      />
    </View>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
    track: {
      width: '100%',
      overflow: 'hidden',
    },
    fill: {
      borderRadius: radius.pill,
    },
  });
}
