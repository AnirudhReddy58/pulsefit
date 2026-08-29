import React, { useCallback, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '../../components/EmptyState';
import { radius, spacing, typography } from '../../theme/theme';
import { useTheme } from '../../theme/ThemeContext';
import { WorkoutTemplate } from '../../types';
import { getWorkoutTemplates, deleteWorkoutTemplate } from '../../storage/workoutRepo';
import { useActiveWorkout } from '../../hooks/useActiveWorkout';
import { useAppData } from '../../context/AppDataContext';

export function WorkoutTemplatesScreen({ navigation }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { bumpDataVersion } = useAppData();
  const { getActiveWorkout, startWorkoutFromTemplate } = useActiveWorkout();
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setTemplates(await getWorkoutTemplates());
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const startFromTemplate = async (template: WorkoutTemplate) => {
    const active = await getActiveWorkout();
    const begin = async () => {
      await startWorkoutFromTemplate(template);
      bumpDataVersion();
      navigation.navigate('WorkoutActive');
    };
    if (active && active.exercises.length > 0) {
      Alert.alert(
        'Replace workout in progress?',
        'Starting from this template will discard your current in-progress workout.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Replace', style: 'destructive', onPress: begin },
        ]
      );
    } else {
      await begin();
    }
  };

  const remove = (template: WorkoutTemplate) => {
    Alert.alert('Delete template', `Delete "${template.name}"? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteWorkoutTemplate(template.id);
          load();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Templates</Text>
        <View style={styles.backBtn} />
      </View>

      {!loading && templates.length === 0 ? (
        <EmptyState
          icon="bookmark-outline"
          title="No templates yet"
          subtitle="Save any workout as a template from the active workout screen to reuse it later."
        />
      ) : (
        <View style={styles.content}>
          {templates.map((template) => (
            <View key={template.id} style={styles.card}>
              <TouchableOpacity style={styles.cardMain} onPress={() => startFromTemplate(template)}>
                <View style={styles.cardIcon}>
                  <Ionicons name="bookmark" size={18} color={colors.purple} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{template.name}</Text>
                  <Text style={styles.cardSubtitle}>
                    {template.exercises.length} exercise{template.exercises.length === 1 ? '' : 's'}
                  </Text>
                </View>
                <Ionicons name="play-circle" size={28} color={colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.deleteBtn} onPress={() => remove(template)}>
                <Ionicons name="trash-outline" size={16} color={colors.danger} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
    </SafeAreaView>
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
      marginBottom: spacing.sm,
    },
    backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { ...typography.h3, color: colors.textPrimary },
    content: { padding: spacing.lg },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: spacing.md,
    },
    cardMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
    cardIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.purpleLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardTitle: { ...typography.bodyMedium, color: colors.textPrimary },
    cardSubtitle: { ...typography.small, color: colors.textSecondary, marginTop: 1 },
    deleteBtn: { paddingHorizontal: spacing.md, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  });
}
