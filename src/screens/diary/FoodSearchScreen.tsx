import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { radius, spacing, typography } from '../../theme/theme';
import { useTheme } from '../../theme/ThemeContext';
import { BUILTIN_FOODS } from '../../data/builtinFoods';
import { getCustomFoods, getRecentFoods } from '../../storage/foodRepo';
import { searchFoods } from '../../services/openFoodFacts';
import { FoodTemplate } from '../../types';
import { EmptyState } from '../../components/EmptyState';

export function FoodSearchScreen({ navigation, route }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { date, mealType } = route.params;
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState<FoodTemplate[]>([]);
  const [custom, setCustom] = useState<FoodTemplate[]>([]);
  const [onlineResults, setOnlineResults] = useState<FoodTemplate[]>([]);
  const [onlineLoading, setOnlineLoading] = useState(false);
  const [onlineError, setOnlineError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setRecent(await getRecentFoods());
      setCustom(await getCustomFoods());
    })();
  }, []);

  useEffect(() => {
    if (query.trim().length < 2) {
      setOnlineResults([]);
      setOnlineError(null);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setOnlineLoading(true);
      setOnlineError(null);
      try {
        const results = await searchFoods(query.trim(), controller.signal);
        setOnlineResults(results);
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          setOnlineError('Could not reach online food database. Showing local results only.');
          setOnlineResults([]);
        }
      } finally {
        setOnlineLoading(false);
      }
    }, 450);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const localResults = useMemo(() => {
    const pool = [...custom, ...BUILTIN_FOODS];
    if (!query.trim()) return [];
    const q = query.trim().toLowerCase();
    return pool.filter((f) => f.name.toLowerCase().includes(q)).slice(0, 20);
  }, [query, custom]);

  const showSuggestions = query.trim().length === 0;

  const openPortion = (food: FoodTemplate) => {
    navigation.navigate('FoodPortion', { date, mealType, food });
  };

  const renderFood = ({ item }: { item: FoodTemplate }) => (
    <TouchableOpacity style={styles.row} onPress={() => openPortion(item)}>
      <View style={styles.rowIcon}>
        <Ionicons name="restaurant-outline" size={16} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.rowSubtitle}>
          {item.brand ? `${item.brand} • ` : ''}
          {item.servingLabel} • {Math.round(item.calories)} kcal
        </Text>
      </View>
      <Ionicons name="add-circle" size={24} color={colors.primary} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.searchBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.inputWrap}>
          <Ionicons name="search" size={18} color={colors.textTertiary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search foods (e.g. chicken breast)"
            placeholderTextColor={colors.textTertiary}
            style={styles.input}
            autoFocus
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          onPress={() => navigation.navigate('BarcodeScan', { date, mealType })}
          style={styles.scanBtn}
        >
          <Ionicons name="barcode-outline" size={22} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {showSuggestions ? (
        <FlatList
          data={recent}
          keyExtractor={(item, i) => `${item.id}-${i}`}
          renderItem={renderFood}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            recent.length > 0 ? <Text style={styles.sectionLabel}>Recently logged</Text> : null
          }
          ListEmptyComponent={
            <EmptyState
              icon="search-outline"
              title="Search for a food"
              subtitle="Try 'banana', 'chicken breast', or scan a packaged product by name."
            />
          }
        />
      ) : (
        <FlatList
          data={[...localResults, ...onlineResults.filter((o) => !localResults.some((l) => l.name === o.name))]}
          keyExtractor={(item, i) => `${item.id}-${i}`}
          renderItem={renderFood}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            onlineLoading ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={styles.loadingText}>Searching online database…</Text>
              </View>
            ) : onlineError ? (
              <Text style={styles.errorText}>{onlineError}</Text>
            ) : null
          }
          ListEmptyComponent={
            !onlineLoading ? (
              <EmptyState
                icon="nutrition-outline"
                title="No matches yet"
                subtitle="Try a simpler search term, or add it as a custom food."
                action={
                  <TouchableOpacity
                    style={styles.customBtn}
                    onPress={() => navigation.navigate('CustomFood', { date, mealType, prefillName: query })}
                  >
                    <Text style={styles.customBtnText}>+ Add "{query}" as custom food</Text>
                  </TouchableOpacity>
                }
              />
            ) : null
          }
          ListFooterComponent={
            !onlineLoading && (localResults.length > 0 || onlineResults.length > 0) ? (
              <TouchableOpacity
                style={styles.customBtnFooter}
                onPress={() => navigation.navigate('CustomFood', { date, mealType, prefillName: query })}
              >
                <Ionicons name="add" size={16} color={colors.primary} />
                <Text style={styles.customBtnText}>Can't find it? Add custom food</Text>
              </TouchableOpacity>
            ) : null
          }
        />
      )}
    </SafeAreaView>
  );
}

function getStyles(colors: any) {
  return StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  searchBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, gap: spacing.sm },
  backBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  scanBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  input: { flex: 1, paddingVertical: 10, fontSize: 15, color: colors.textPrimary },
  listContent: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  sectionLabel: { ...typography.smallMedium, color: colors.textSecondary, marginBottom: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.md,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: { ...typography.bodyMedium, color: colors.textPrimary },
  rowSubtitle: { ...typography.small, color: colors.textSecondary, marginTop: 1 },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  loadingText: { ...typography.small, color: colors.textSecondary },
  errorText: { ...typography.small, color: colors.textTertiary, paddingVertical: spacing.sm },
  customBtn: {
    paddingVertical: 10,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
  },
  customBtnFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: spacing.lg,
  },
  customBtnText: { ...typography.smallMedium, color: colors.primary },
  });
}
