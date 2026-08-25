import React from 'react';
import { Alert, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Screen } from '../components/Screen';
import { Card } from '../components/Card';
import { colors, radius, spacing, typography } from '../theme/theme';
import { useAppData } from '../context/AppDataContext';
import { ACTIVITY_LABELS } from '../utils/calorieMath';

export function ProfileScreen({ navigation }: any) {
  const { profile, refreshProfile } = useAppData();
  if (!profile) return null;

  const resetAllData = () => {
    Alert.alert(
      'Reset all data',
      'This permanently deletes your profile, food/water logs, workouts, and weight history from this device. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset everything',
          style: 'destructive',
          onPress: async () => {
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

      <TouchableOpacity style={styles.linkRow} onPress={() => navigation.navigate('ProgressHome')}>
        <Ionicons name="trending-up-outline" size={18} color={colors.textSecondary} />
        <Text style={styles.linkText}>View progress & weight trend</Text>
        <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
      </TouchableOpacity>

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

      <TouchableOpacity style={styles.dangerRow} onPress={resetAllData}>
        <Ionicons name="trash-outline" size={18} color={colors.danger} />
        <Text style={styles.dangerText}>Reset all data</Text>
      </TouchableOpacity>
    </Screen>
  );
}

function SectionTitle({ title }: { title: string }) {
  return <Text style={styles.sectionTitle}>{title}</Text>;
}

function InfoRow({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={[styles.infoRow, !last && styles.infoRowBorder]}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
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
});
