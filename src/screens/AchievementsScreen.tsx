import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../components/Card';
import { spacing, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { UnlockedAchievement } from '../types';
import { ACHIEVEMENTS, AchievementDef } from '../data/achievements';
import { checkAndUnlockAchievements, getUnlockedAchievements } from '../storage/achievementsRepo';
import { getFoodEntriesInRange } from '../storage/foodRepo';
import { getWorkoutSessions } from '../storage/workoutRepo';
import { computeLoggingStreak } from '../utils/streaks';
import { friendlyDateLabel, shiftDate, todayStr } from '../utils/dates';
import { useAppData } from '../context/AppDataContext';

const STREAK_WINDOW_DAYS = 90;

export function AchievementsScreen({ navigation }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { dataVersion } = useAppData();
  const [unlocked, setUnlocked] = useState<UnlockedAchievement[]>([]);
  const [foodStreak, setFoodStreak] = useState(0);
  const [workoutStreak, setWorkoutStreak] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    // Re-evaluating on every visit is cheap and keeps this screen honest --
    // it both unlocks anything newly earned and refreshes the list below.
    await checkAndUnlockAchievements();

    const today = todayStr();
    const windowStart = shiftDate(today, -STREAK_WINDOW_DAYS);
    const [list, foodEntries, sessions] = await Promise.all([
      getUnlockedAchievements(),
      getFoodEntriesInRange(windowStart, today),
      getWorkoutSessions(),
    ]);

    setUnlocked(list);
    setFoodStreak(computeLoggingStreak([...new Set(foodEntries.map((e) => e.date))]));
    setWorkoutStreak(computeLoggingStreak([...new Set(sessions.map((s) => s.date))]));
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, dataVersion])
  );

  const unlockedById = new Map(unlocked.map((u) => [u.id, u]));

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Achievements</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.statRow}>
          <Card style={styles.statCard}>
            <Text style={styles.statValue}>{foodStreak}</Text>
            <Text style={styles.statLabel}>Food streak (days)</Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={styles.statValue}>{workoutStreak}</Text>
            <Text style={styles.statLabel}>Workout streak (days)</Text>
          </Card>
        </View>

        {!loading && (
          <Text style={styles.progressText}>
            {unlocked.length} / {ACHIEVEMENTS.length} unlocked
          </Text>
        )}

        {ACHIEVEMENTS.map((def) => (
          <AchievementRow key={def.id} def={def} unlockedAt={unlockedById.get(def.id)?.unlockedAt} />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function AchievementRow({ def, unlockedAt }: { def: AchievementDef; unlockedAt?: string }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const isUnlocked = !!unlockedAt;

  return (
    <Card style={styles.row}>
      <View style={[styles.iconWrap, { backgroundColor: isUnlocked ? `${colors.amber}1A` : colors.surfaceAlt }]}>
        <Ionicons
          name={def.icon as any}
          size={22}
          color={isUnlocked ? colors.amber : colors.textTertiary}
        />
      </View>
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, !isUnlocked && { color: colors.textTertiary }]}>{def.title}</Text>
        <Text style={styles.rowSubtitle}>{def.description}</Text>
        {isUnlocked ? (
          <Text style={styles.rowDate}>Unlocked {friendlyDateLabel(unlockedAt!.slice(0, 10))}</Text>
        ) : null}
      </View>
      {isUnlocked ? <Ionicons name="checkmark-circle" size={20} color={colors.primary} /> : null}
    </Card>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg },
    backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { ...typography.h3, color: colors.textPrimary },
    content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
    statRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
    statCard: { flex: 1, alignItems: 'center' },
    statValue: { ...typography.h2, color: colors.textPrimary },
    statLabel: { ...typography.small, color: colors.textSecondary, marginTop: 2, textAlign: 'center' },
    progressText: { ...typography.small, color: colors.textTertiary, marginBottom: spacing.md },
    row: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
    iconWrap: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: spacing.md,
    },
    rowText: { flex: 1 },
    rowTitle: { ...typography.bodyMedium, color: colors.textPrimary },
    rowSubtitle: { ...typography.small, color: colors.textSecondary, marginTop: 2 },
    rowDate: { ...typography.small, color: colors.textTertiary, marginTop: 4 },
  });
}
