import React, { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { spacing, typography } from '../../theme/theme';
import { useTheme } from '../../theme/ThemeContext';
import { CardioActivity, CardioActivityType } from '../../types';
import { deleteCardioActivity } from '../../storage/cardioRepo';
import { useAppData } from '../../context/AppDataContext';
import { friendlyDateLabel } from '../../utils/dates';
import { formatDistance, formatDuration, formatPace } from '../../utils/geo';
import { RouteMap } from './RouteMap';
import { ShareCard } from '../../components/ShareCard';
import { shareViewAsImage } from '../../utils/shareImage';

const ACTIVITY_LABEL: Record<CardioActivityType, string> = {
  run: 'Run',
  walk: 'Walk',
  cycle: 'Cycle',
};

export function ActivityDetailScreen({ navigation, route }: any) {
  const activity: CardioActivity = route.params.activity;
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { bumpDataVersion } = useAppData();
  const shareRef = useRef<View>(null);
  const [sharing, setSharing] = useState(false);

  const share = async () => {
    setSharing(true);
    await shareViewAsImage(shareRef, 'Share activity');
    setSharing(false);
  };

  const remove = () => {
    Alert.alert('Delete activity', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteCardioActivity(activity.id);
          bumpDataVersion();
          navigation.goBack();
        },
      },
    ]);
  };

  const width = Dimensions.get('window').width - spacing.lg * 2;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{friendlyDateLabel(activity.date)}</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={share} style={styles.backBtn} disabled={sharing}>
            {sharing ? (
              <ActivityIndicator size="small" color={colors.textSecondary} />
            ) : (
              <Ionicons name="share-outline" size={20} color={colors.textSecondary} />
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={remove} style={styles.backBtn}>
            <Ionicons name="trash-outline" size={20} color={colors.danger} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Rendered off-screen purely to be captured as a shareable image. */}
      <View style={styles.offscreen} pointerEvents="none">
        <ShareCard
          ref={shareRef}
          title={`${ACTIVITY_LABEL[activity.type]} · ${friendlyDateLabel(activity.date)}`}
          subtitle="via PulseFit"
          stats={[
            { label: 'Distance', value: formatDistance(activity.distanceM) },
            { label: 'Duration', value: formatDuration(activity.durationSec) },
            { label: activity.type === 'cycle' ? 'Speed' : 'Pace', value: formatPace(activity.avgPaceSecPerKm, activity.type) },
          ]}
        />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{ACTIVITY_LABEL[activity.type]}</Text>
        <View style={styles.statsRow}>
          <Stat colors={colors} icon="navigate-outline" label={formatDistance(activity.distanceM)} />
          <Stat colors={colors} icon="time-outline" label={formatDuration(activity.durationSec)} />
          <Stat
            colors={colors}
            icon="speedometer-outline"
            label={formatPace(activity.avgPaceSecPerKm, activity.type)}
          />
          <Stat colors={colors} icon="flame-outline" label={`${activity.caloriesBurned} kcal`} />
          {activity.steps != null && (
            <Stat colors={colors} icon="footsteps-outline" label={`${activity.steps} steps`} />
          )}
        </View>

        <Text style={styles.routeHeading}>Route</Text>
        <RouteMap route={activity.route} width={width} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ colors, icon, label }: { colors: any; icon: keyof typeof Ionicons.glyphMap; label: string }) {
  const styles = getStyles(colors);
  return (
    <View style={styles.stat}>
      <Ionicons name={icon} size={16} color={colors.textSecondary} />
      <Text style={styles.statText}>{label}</Text>
    </View>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.lg,
    },
    backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    headerActions: { flexDirection: 'row', alignItems: 'center' },
    offscreen: { position: 'absolute', top: -9999, left: 0 },
    headerTitle: { ...typography.h3, color: colors.textPrimary },
    content: { padding: spacing.lg },
    title: { ...typography.h1, color: colors.textPrimary },
    statsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.lg,
      marginTop: spacing.md,
      marginBottom: spacing.xl,
    },
    stat: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    statText: { ...typography.small, color: colors.textSecondary },
    routeHeading: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.sm },
  });
}
