import React, { useEffect, useState } from 'react';
import { Dimensions, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useVideoPlayer, VideoView } from 'expo-video';
import { radius, spacing, typography } from '../../theme/theme';
import { useTheme } from '../../theme/ThemeContext';
import { Button } from '../../components/Button';
import { Exercise } from '../../types';
import { getFavoriteExerciseIds, toggleFavoriteExercise } from '../../storage/workoutRepo';
import { useActiveWorkout } from '../../hooks/useActiveWorkout';

const { width } = Dimensions.get('window');
const MEDIA_HEIGHT = width * 0.75;

export function ExerciseDetailScreen({ navigation, route }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const exercise: Exercise = route.params.exercise;
  const [isFav, setIsFav] = useState(false);
  const { addExerciseToActiveWorkout } = useActiveWorkout();

  const mainVideo = exercise.videos.find((v) => v.isMain) ?? exercise.videos[0];
  const player = useVideoPlayer(mainVideo?.url ?? null, (p) => {
    p.loop = true;
  });

  useEffect(() => {
    getFavoriteExerciseIds().then((favs) => setIsFav(favs.includes(exercise.id)));
  }, [exercise.id]);

  const toggleFav = async () => {
    const favs = await toggleFavoriteExercise(exercise.id);
    setIsFav(favs.includes(exercise.id));
  };

  const steps = exercise.description
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  const addToWorkout = async () => {
    await addExerciseToActiveWorkout(exercise);
    navigation.navigate('WorkoutsTab', { screen: 'WorkoutActive' });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <View style={styles.mediaWrap}>
          {mainVideo ? (
            <VideoView player={player} style={styles.media} contentFit="cover" nativeControls />
          ) : exercise.images.length > 0 ? (
            <Image source={{ uri: exercise.images[0].url }} style={styles.media} resizeMode="cover" />
          ) : (
            <View style={[styles.media, styles.mediaPlaceholder]}>
              <Ionicons name="barbell" size={48} color={colors.purple} />
              <Text style={styles.mediaPlaceholderText}>No demo media available</Text>
            </View>
          )}
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={22} color={colors.white} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.favBtn} onPress={toggleFav}>
            <Ionicons name={isFav ? 'heart' : 'heart-outline'} size={22} color={isFav ? colors.accent : colors.white} />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <Text style={styles.title}>{exercise.name}</Text>
          <View style={styles.tagRow}>
            <Tag label={exercise.categoryName} color={colors.purple} />
            {exercise.equipmentNames.slice(0, 2).map((eq) => (
              <Tag key={eq} label={eq} color={colors.blue} />
            ))}
          </View>

          {exercise.muscleNames.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Target muscles</Text>
              <Text style={styles.bodyText}>{exercise.muscleNames.join(', ')}</Text>
            </View>
          )}
          {exercise.secondaryMuscleNames.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Secondary muscles</Text>
              <Text style={styles.bodyText}>{exercise.secondaryMuscleNames.join(', ')}</Text>
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>How to perform it</Text>
            {steps.length > 0 ? (
              steps.map((step, i) => (
                <View key={i} style={styles.stepRow}>
                  <Text style={styles.stepNumber}>{step.match(/^\d/) ? '' : `${i + 1}.`}</Text>
                  <Text style={styles.stepText}>{step}</Text>
                </View>
              ))
            ) : (
              <Text style={styles.bodyText}>
                No written instructions available for this exercise yet. Watch the demo above and start with light
                resistance to learn the movement pattern.
              </Text>
            )}
          </View>

          <View style={styles.tipBox}>
            <Ionicons name="bulb-outline" size={18} color={colors.amber} />
            <Text style={styles.tipText}>
              New to this move? Start with a light weight (or bodyweight) and focus on slow, controlled form before
              adding load.
            </Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button title="Add to workout" fullWidth size="lg" onPress={addToWorkout} />
      </View>
    </SafeAreaView>
  );
}

function Tag({ label, color }: { label: string; color: string }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <View style={[styles.tag, { backgroundColor: `${color}1A` }]}>
      <Text style={[styles.tagText, { color }]}>{label}</Text>
    </View>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  mediaWrap: { width, height: MEDIA_HEIGHT, backgroundColor: colors.textPrimary },
  media: { width, height: MEDIA_HEIGHT },
  mediaPlaceholder: { alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: colors.purpleLight },
  mediaPlaceholderText: { ...typography.small, color: colors.purple },
  backBtn: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.lg,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  favBtn: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.lg,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { padding: spacing.lg },
  title: { ...typography.h1, color: colors.textPrimary },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  tag: { paddingVertical: 5, paddingHorizontal: spacing.md, borderRadius: radius.pill },
  tagText: { ...typography.smallMedium },
  section: { marginTop: spacing.xl },
  sectionTitle: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.sm },
  bodyText: { ...typography.body, color: colors.textSecondary, lineHeight: 22 },
  stepRow: { flexDirection: 'row', marginBottom: spacing.sm, gap: spacing.sm },
  stepNumber: { ...typography.bodyMedium, color: colors.primary, minWidth: 18 },
  stepText: { ...typography.body, color: colors.textSecondary, flex: 1, lineHeight: 22 },
  tipBox: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.amberLight,
    padding: spacing.lg,
    borderRadius: radius.md,
    marginTop: spacing.xl,
    alignItems: 'flex-start',
  },
  tipText: { ...typography.small, color: colors.textSecondary, flex: 1, lineHeight: 19 },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.lg,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  });
}
