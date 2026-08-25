import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing, typography } from '../../theme/theme';
import { Chip } from '../../components/Chip';
import { EmptyState } from '../../components/EmptyState';
import { Exercise } from '../../types';
import {
  getCachedExercises,
  getExerciseCategories,
  refreshExerciseLibrary,
  searchExercises,
} from '../../storage/exerciseRepo';
import { getFavoriteExerciseIds } from '../../storage/workoutRepo';

export function ExerciseLibraryScreen({ navigation }: any) {
  const [all, setAll] = useState<Exercise[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState<{ fetched: number; total: number } | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const loadCached = useCallback(async () => {
    const [cached, favs] = await Promise.all([getCachedExercises(), getFavoriteExerciseIds()]);
    setAll(cached);
    setFavorites(favs);
  }, []);

  const sync = useCallback(async () => {
    setSyncing(true);
    setSyncError(null);
    const { exercises, error } = await refreshExerciseLibrary((p) => setSyncProgress(p));
    setAll(exercises);
    setSyncError(error);
    setSyncing(false);
    setSyncProgress(null);
  }, []);

  useEffect(() => {
    (async () => {
      await loadCached();
      // Kick off a background sync on first mount so the library grows
      // from the guaranteed local set to the full wger catalog.
      sync();
    })();
  }, []);

  const categories = useMemo(() => getExerciseCategories(all), [all]);

  const filtered = useMemo(() => {
    let results = searchExercises(all, query, category, null);
    if (showFavoritesOnly) results = results.filter((e) => favorites.includes(e.id));
    return results;
  }, [all, query, category, showFavoritesOnly, favorites]);

  const renderItem = ({ item }: { item: Exercise }) => {
    const mainImage = item.images.find((i) => i.isMain) ?? item.images[0];
    const isFav = favorites.includes(item.id);
    return (
      <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('ExerciseDetail', { exercise: item })}>
        {mainImage ? (
          <Image source={{ uri: mainImage.url }} style={styles.thumb} resizeMode="cover" />
        ) : (
          <View style={[styles.thumb, styles.thumbPlaceholder]}>
            <Ionicons name="barbell-outline" size={22} color={colors.purple} />
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.cardSubtitle} numberOfLines={1}>
            {item.categoryName}
            {item.muscleNames.length ? ` • ${item.muscleNames.join(', ')}` : ''}
          </Text>
          <Text style={styles.cardEquip} numberOfLines={1}>
            {item.equipmentNames.length ? item.equipmentNames.join(', ') : 'No equipment'}
          </Text>
        </View>
        {isFav && <Ionicons name="heart" size={18} color={colors.accent} />}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Exercises</Text>
        <TouchableOpacity onPress={sync} disabled={syncing} style={styles.syncBtn}>
          {syncing ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Ionicons name="refresh" size={20} color={colors.primary} />
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={colors.textTertiary} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search exercises or muscles"
          placeholderTextColor={colors.textTertiary}
          style={styles.searchInput}
        />
      </View>

      {syncing && (
        <Text style={styles.syncText}>
          {syncProgress ? `Syncing exercise library… ${syncProgress.fetched}/${syncProgress.total || '?'}` : 'Syncing…'}
        </Text>
      )}
      {syncError && !syncing && <Text style={styles.syncErrorText}>{syncError} — showing cached exercises.</Text>}

      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={['Favorites', ...categories]}
        keyExtractor={(c) => c}
        style={styles.chipRow}
        contentContainerStyle={{ paddingHorizontal: spacing.lg }}
        renderItem={({ item }) =>
          item === 'Favorites' ? (
            <Chip label="❤ Favorites" active={showFavoritesOnly} onPress={() => setShowFavoritesOnly((v) => !v)} color={colors.accent} />
          ) : (
            <Chip
              label={item}
              active={category === item}
              onPress={() => setCategory((c) => (c === item ? null : item))}
            />
          )
        }
      />

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <EmptyState icon="barbell-outline" title="No exercises found" subtitle="Try a different search or filter." />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  title: { ...typography.h1, color: colors.textPrimary },
  syncBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 15, color: colors.textPrimary },
  syncText: { ...typography.small, color: colors.textSecondary, marginHorizontal: spacing.lg, marginTop: spacing.sm },
  syncErrorText: { ...typography.small, color: colors.amber, marginHorizontal: spacing.lg, marginTop: spacing.sm },
  chipRow: { marginTop: spacing.md, flexGrow: 0 },
  listContent: { padding: spacing.lg, paddingTop: spacing.md },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  thumb: { width: 54, height: 54, borderRadius: radius.sm, backgroundColor: colors.surfaceAlt },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.purpleLight },
  cardTitle: { ...typography.bodyMedium, color: colors.textPrimary },
  cardSubtitle: { ...typography.small, color: colors.textSecondary, marginTop: 2 },
  cardEquip: { ...typography.small, color: colors.textTertiary, marginTop: 1 },
});
