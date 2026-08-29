import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../../components/Screen';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { radius, spacing, typography } from '../../theme/theme';
import { useTheme } from '../../theme/ThemeContext';
import { CardioActivity, CardioActivityType } from '../../types';
import { getCardioActivities } from '../../storage/cardioRepo';
import { useAppData } from '../../context/AppDataContext';
import { friendlyDateLabel } from '../../utils/dates';
import { formatDistance, formatDuration } from '../../utils/geo';

const ACTIVITY_META: Record<
  CardioActivityType,
  { label: string; icon: keyof typeof Ionicons.glyphMap; colorKey: 'accent' | 'primary' | 'blue' }
> = {
  run: { label: 'Run', icon: 'flame', colorKey: 'accent' },
  walk: { label: 'Walk', icon: 'walk', colorKey: 'primary' },
  cycle: { label: 'Cycle', icon: 'bicycle', colorKey: 'blue' },
};

export function ActivityHomeScreen({ navigation }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { dataVersion } = useAppData();
  const [activities, setActivities] = useState<CardioActivity[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const all = await getCardioActivities();
    setActivities(all);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, dataVersion])
  );

  const startTracking = (type: CardioActivityType) => {
    navigation.navigate('ActivityTracking', { type });
  };

  return (
    <Screen onRefresh={load} refreshing={loading}>
      <View style={styles.header}>
        <Text style={styles.title}>Activity</Text>
      </View>

      <View style={styles.startRow}>
        {(Object.keys(ACTIVITY_META) as CardioActivityType[]).map((type) => {
          const meta = ACTIVITY_META[type];
          const tint = colors[meta.colorKey];
          return (
            <TouchableOpacity
              key={type}
              activeOpacity={0.8}
              style={styles.startCardWrap}
              onPress={() => startTracking(type)}
            >
              <Card style={styles.startCard}>
                <View style={[styles.startIcon, { backgroundColor: tint + '22' }]}>
                  <Ionicons name={meta.icon} size={24} color={tint} />
                </View>
                <Text style={styles.startLabel}>{meta.label}</Text>
              </Card>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.sectionTitle}>History</Text>
      {activities.length === 0 ? (
        <EmptyState
          icon="navigate-outline"
          title="No activities logged yet"
          subtitle="Start a run, walk, or ride above to begin tracking with GPS."
        />
      ) : (
        activities.map((activity) => {
          const meta = ACTIVITY_META[activity.type];
          const tint = colors[meta.colorKey];
          return (
            <TouchableOpacity
              key={activity.id}
              style={styles.historyCard}
              onPress={() => navigation.navigate('ActivityDetail', { activity })}
            >
              <View style={[styles.historyIcon, { backgroundColor: tint + '22' }]}>
                <Ionicons name={meta.icon} size={18} color={tint} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.historyTitle}>{meta.label}</Text>
                <Text style={styles.historySubtitle}>
                  {friendlyDateLabel(activity.date)} • {formatDuration(activity.durationSec)} •{' '}
                  {formatDistance(activity.distanceM)}
                </Text>
              </View>
              <Text style={styles.historyCals}>{activity.caloriesBurned} kcal</Text>
            </TouchableOpacity>
          );
        })
      )}
    </Screen>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
    header: { marginBottom: spacing.lg },
    title: { ...typography.h1, color: colors.textPrimary },
    startRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.xl },
    startCardWrap: { flex: 1 },
    startCard: { alignItems: 'center', paddingVertical: spacing.lg },
    startIcon: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: spacing.sm,
    },
    startLabel: { ...typography.bodyMedium, color: colors.textPrimary },
    sectionTitle: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.md },
    historyCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      padding: spacing.md,
      marginBottom: spacing.md,
      borderWidth: 1,
      borderColor: colors.border,
      gap: spacing.md,
    },
    historyIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    historyTitle: { ...typography.bodyMedium, color: colors.textPrimary },
    historySubtitle: { ...typography.small, color: colors.textSecondary, marginTop: 1 },
    historyCals: { ...typography.smallMedium, color: colors.textPrimary },
  });
}
