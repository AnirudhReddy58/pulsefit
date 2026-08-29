import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { radius, spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

// Presentational card meant to be rendered off-screen and captured with
// shareViewAsImage()/captureRef -- not part of normal scroll flow, which is
// why it has fixed dimensions instead of flexing to its container. Keep it
// visually simple: this is a screenshot, not an interactive screen, so
// there's nothing here that needs to respond to touch.

export interface ShareCardProps {
  title: string;
  stats: { label: string; value: string }[];
  subtitle?: string;
}

const CARD_WIDTH = 340;

export const ShareCard = React.forwardRef<View, ShareCardProps>(({ title, stats, subtitle }, ref) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  return (
    <View ref={ref} style={styles.card} collapsable={false}>
      <View style={styles.accentBar} />
      <Text style={styles.title}>{title}</Text>

      <View style={styles.statsRow}>
        {stats.map((stat, i) => (
          <View key={i} style={styles.statTile}>
            <Text style={styles.statLabel}>{stat.label}</Text>
            <Text style={styles.statValue}>{stat.value}</Text>
          </View>
        ))}
      </View>

      <View style={styles.footer}>
        <Text style={styles.wordmark}>PulseFit</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
    </View>
  );
});

ShareCard.displayName = 'ShareCard';

function getStyles(colors: any) {
  return StyleSheet.create({
    card: {
      width: CARD_WIDTH,
      backgroundColor: colors.surface,
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.xl,
      overflow: 'hidden',
    },
    accentBar: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 6,
      backgroundColor: colors.primary,
    },
    title: {
      ...typography.h1,
      color: colors.textPrimary,
      marginTop: spacing.sm,
      marginBottom: spacing.xl,
    },
    statsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.md,
    },
    statTile: {
      flexGrow: 1,
      flexBasis: '30%',
      backgroundColor: colors.surfaceAlt,
      borderRadius: radius.md,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.sm,
      alignItems: 'center',
      gap: 4,
    },
    statLabel: {
      ...typography.tiny,
      color: colors.textTertiary,
      textTransform: 'uppercase',
    },
    statValue: {
      ...typography.h2,
      color: colors.textPrimary,
    },
    footer: {
      marginTop: spacing.xl,
      alignItems: 'center',
    },
    wordmark: {
      ...typography.bodyMedium,
      color: colors.primary,
      letterSpacing: 0.5,
    },
    subtitle: {
      ...typography.tiny,
      color: colors.textTertiary,
      marginTop: 2,
    },
  });
}
