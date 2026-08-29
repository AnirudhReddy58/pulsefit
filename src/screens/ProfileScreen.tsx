import React, { useState } from 'react';
import { Alert, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { radius, spacing, typography } from '../theme/theme';
import { ThemeMode, useTheme } from '../theme/ThemeContext';
import { useAppData } from '../context/AppDataContext';
import { ACTIVITY_LABELS } from '../utils/calorieMath';
import { exportBackup, importBackup } from '../storage/backupService';
import { deleteAllProgressPhotoFiles } from '../storage/progressPhotosRepo';
import { cancelAllReminders } from '../services/notifications';

const TOOL_TILES: {
  key: string;
  route: string;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  colorKey: 'blue' | 'purple' | 'amber' | 'primary' | 'accent';
}[] = [
  { key: 'measurements', route: 'BodyMeasurements', icon: 'resize-outline', label: 'Measurements', colorKey: 'blue' },
  { key: 'photos', route: 'ProgressPhotos', icon: 'images-outline', label: 'Progress photos', colorKey: 'purple' },
  { key: 'achievements', route: 'Achievements', icon: 'ribbon-outline', label: 'Achievements', colorKey: 'amber' },
  { key: 'weekly', route: 'WeeklySummary', icon: 'stats-chart-outline', label: 'Weekly summary', colorKey: 'primary' },
  { key: 'reminders', route: 'ReminderSettings', icon: 'notifications-outline', label: 'Reminders', colorKey: 'accent' },
];

export function ProfileScreen({ navigation }: any) {
  const { colors, mode, setMode } = useTheme();
  const styles = getStyles(colors);
  const { profile, refreshProfile } = useAppData();
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  if (!profile) return null;

  const doExport = async () => {
    setExporting(true);
    const result = await exportBackup();
    setExporting(false);
    if (!result.success) {
      Alert.alert('Backup failed', result.error ?? 'Something went wrong creating the backup file.');
    }
  };

  const doImport = () => {
    Alert.alert(
      'Restore from backup?',
      'This will overwrite your current data on this device with the contents of the backup file.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore',
          style: 'destructive',
          onPress: async () => {
            setImporting(true);
            const result = await importBackup();
            setImporting(false);
            if (result.success) {
              await refreshProfile();
              Alert.alert('Restore complete', `Restored ${result.restoredKeys ?? 0} data categories from the backup.`);
            } else if (result.error !== 'canceled') {
              Alert.alert('Restore failed', result.error ?? 'Could not read that backup file.');
            }
          },
        },
      ]
    );
  };

  const resetAllData = () => {
    Alert.alert(
      'Reset all data',
      'This permanently deletes your profile, food and water logs, workouts, weight history and progress photos from this device, and cancels any reminders. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset everything',
          style: 'destructive',
          onPress: async () => {
            // Photos are files on disk and reminders are OS-scheduled, so
            // neither is touched by clearing AsyncStorage. Both have to go
            // explicitly or "delete everything" leaves the two most personal
            // things behind.
            await deleteAllProgressPhotoFiles();
            await cancelAllReminders();
            await AsyncStorage.clear();
            await refreshProfile();
          },
        },
      ]
    );
  };

  return (
    <Screen>
      <Text style={styles.title}>Profile</Text>

      <Card style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{profile.name.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{profile.name}</Text>
          <Text style={styles.meta}>
            {profile.age} yrs • {profile.heightCm} cm • {profile.weightKg} kg
          </Text>
        </View>
        <TouchableOpacity style={styles.editBtn} onPress={() => navigation.navigate('EditProfile')}>
          <Ionicons name="create-outline" size={18} color={colors.primary} />
        </TouchableOpacity>
      </Card>

      <SectionTitle title="Appearance" />
      <Card style={styles.appearanceCard}>
        <View style={styles.row}>
          {(
            [
              { value: 'system', label: 'System' },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ] as { value: ThemeMode; label: string }[]
          ).map((opt) => (
            <ThemePill
              key={opt.value}
              label={opt.label}
              active={mode === opt.value}
              onPress={() => setMode(opt.value)}
            />
          ))}
        </View>
      </Card>

      <TouchableOpacity style={styles.linkRow} onPress={() => navigation.navigate('ProgressHome')}>
        <Ionicons name="trending-up-outline" size={18} color={colors.textSecondary} />
        <Text style={styles.linkText}>View progress & weight trend</Text>
        <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
      </TouchableOpacity>

      <SectionTitle title="More tools" />
      <View style={styles.toolGrid}>
        {TOOL_TILES.map((tile) => (
          <TouchableOpacity
            key={tile.key}
            style={styles.toolTile}
            activeOpacity={0.75}
            onPress={() => navigation.navigate(tile.route)}
          >
            <View style={[styles.toolIcon, { backgroundColor: `${colors[tile.colorKey]}22` }]}>
              <Ionicons name={tile.icon} size={20} color={colors[tile.colorKey]} />
            </View>
            <Text style={styles.toolLabel}>{tile.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <SectionTitle title="Daily targets" />
      <Card>
        <InfoRow label="Calories" value={`${profile.calorieGoal} kcal`} />
        <InfoRow label="Protein" value={`${profile.proteinGoalG} g`} />
        <InfoRow label="Carbs" value={`${profile.carbGoalG} g`} />
        <InfoRow label="Fat" value={`${profile.fatGoalG} g`} />
        <InfoRow label="Water" value={`${(profile.waterGoalMl / 1000).toFixed(1)} L`} last />
      </Card>

      <SectionTitle title="About you" />
      <Card>
        <InfoRow label="Goal" value={profile.goal === 'lose' ? 'Lose fat' : profile.goal === 'gain' ? 'Gain muscle' : 'Maintain'} />
        <InfoRow label="Activity level" value={ACTIVITY_LABELS[profile.activityLevel]} last />
      </Card>

      <TouchableOpacity style={styles.linkRow} onPress={() => navigation.navigate('EditProfile')}>
        <Ionicons name="options-outline" size={18} color={colors.textSecondary} />
        <Text style={styles.linkText}>Edit goals & recalculate targets</Text>
        <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
      </TouchableOpacity>

      <SectionTitle title="About PulseFit" />
      <Card>
        <Text style={styles.aboutText}>
          PulseFit stores everything on your device — no account, no cloud, no ads. Exercise data comes from the
          open-source wger project; food data comes from Open Food Facts. Both are free, community-driven databases.
        </Text>
        <TouchableOpacity style={styles.aboutLink} onPress={() => Linking.openURL('https://wger.de')}>
          <Text style={styles.aboutLinkText}>wger.de — exercise database</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.aboutLink} onPress={() => Linking.openURL('https://world.openfoodfacts.org')}>
          <Text style={styles.aboutLinkText}>openfoodfacts.org — nutrition database</Text>
        </TouchableOpacity>
      </Card>

      <SectionTitle title="Backup & restore" />
      <Card>
        <Text style={styles.aboutText}>
          There's no cloud sync, so a reinstall or a new phone means starting over unless you save a backup file
          yourself. Export writes everything to a JSON file you can save anywhere; restore reads one back in.
        </Text>
        <View style={styles.backupRow}>
          <Button title="Export backup" variant="outline" size="sm" loading={exporting} onPress={doExport} style={{ flex: 1 }} />
          <Button title="Restore" variant="ghost" size="sm" loading={importing} onPress={doImport} style={{ flex: 1 }} />
        </View>
      </Card>

      <TouchableOpacity style={styles.dangerRow} onPress={resetAllData}>
        <Ionicons name="trash-outline" size={18} color={colors.danger} />
        <Text style={styles.dangerText}>Reset all data</Text>
      </TouchableOpacity>
    </Screen>
  );
}

function SectionTitle({ title }: { title: string }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return <Text style={styles.sectionTitle}>{title}</Text>;
}

function InfoRow({ label, value, last }: { label: string; value: string; last?: boolean }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <View style={[styles.infoRow, !last && styles.infoRowBorder]}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function ThemePill({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <TouchableOpacity style={[styles.pill, active && styles.pillActive]} onPress={onPress}>
      <Text style={[styles.pillText, active && styles.pillTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
  title: { ...typography.h1, color: colors.textPrimary, marginBottom: spacing.lg },
  profileCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.lg },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { ...typography.h2, color: colors.white },
  name: { ...typography.h3, color: colors.textPrimary },
  meta: { ...typography.small, color: colors.textSecondary, marginTop: 2 },
  editBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: { ...typography.smallMedium, color: colors.textSecondary, marginTop: spacing.xl, marginBottom: spacing.sm, textTransform: 'uppercase', letterSpacing: 0.5 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm },
  infoRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  infoLabel: { ...typography.body, color: colors.textSecondary },
  infoValue: { ...typography.bodyMedium, color: colors.textPrimary },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.lg,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  linkText: { ...typography.bodyMedium, color: colors.textPrimary, flex: 1 },
  toolGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  toolTile: {
    width: '31%',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    gap: 6,
  },
  toolIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolLabel: { ...typography.tiny, color: colors.textSecondary, fontWeight: '600', textAlign: 'center' },
  backupRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  aboutText: { ...typography.small, color: colors.textSecondary, lineHeight: 20 },
  aboutLink: { marginTop: spacing.md },
  aboutLinkText: { ...typography.smallMedium, color: colors.primary },
  dangerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.xxl,
    padding: spacing.lg,
  },
  dangerText: { ...typography.bodyMedium, color: colors.danger },
  appearanceCard: { marginBottom: 0 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  pill: {
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pillActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  pillText: { ...typography.smallMedium, color: colors.textSecondary },
  pillTextActive: { color: colors.primaryDark },
  });
}
