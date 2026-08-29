import React, { useCallback, useState } from 'react';
import { Dimensions, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Chip } from '../../components/Chip';
import { LineChart } from '../../components/LineChart';
import { EmptyState } from '../../components/EmptyState';
import { radius, spacing, typography } from '../../theme/theme';
import { useTheme } from '../../theme/ThemeContext';
import { useAppData } from '../../context/AppDataContext';
import { getMeasurements, addMeasurement, deleteMeasurement } from '../../storage/measurementsRepo';
import { BodyMeasurement, MeasurementType } from '../../types';
import { format, parseISO } from 'date-fns';
import { friendlyDateLabel, todayStr } from '../../utils/dates';

const { width } = Dimensions.get('window');

const MEASUREMENT_TYPES: MeasurementType[] = ['waist', 'chest', 'hips', 'arm', 'thigh', 'neck'];

function typeLabel(type: MeasurementType): string {
  return type.charAt(0).toUpperCase() + type.slice(1);
}

export function BodyMeasurementsScreen({ navigation }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { dataVersion, bumpDataVersion } = useAppData();
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([]);
  const [selectedType, setSelectedType] = useState<MeasurementType>('waist');
  const [newValue, setNewValue] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const all = await getMeasurements();
    setMeasurements(all);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, dataVersion])
  );

  const filtered = measurements.filter((m) => m.type === selectedType);
  const chartData = filtered.slice(-14).map((m) => ({
    label: format(parseISO(m.date), 'MMM d'),
    value: m.valueCm,
  }));

  const logMeasurement = async () => {
    const v = parseFloat(newValue);
    if (!v || v <= 0) return;
    setSaving(true);
    await addMeasurement(todayStr(), selectedType, v);
    setNewValue('');
    await load();
    bumpDataVersion();
    setSaving(false);
  };

  const removeMeasurement = async (id: string) => {
    await deleteMeasurement(id);
    await load();
    bumpDataVersion();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Body measurements</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.chipRow}>
          {MEASUREMENT_TYPES.map((t) => (
            <Chip key={t} label={typeLabel(t)} active={selectedType === t} onPress={() => setSelectedType(t)} />
          ))}
        </View>

        <Card style={{ marginTop: spacing.lg }}>
          <Text style={styles.sectionTitle}>{typeLabel(selectedType)} trend</Text>
          {chartData.length > 0 ? (
            <LineChart data={chartData} width={width - spacing.lg * 4} />
          ) : (
            <EmptyState
              icon="resize-outline"
              title="No entries yet"
              subtitle={`Log your ${selectedType} to see a trend.`}
            />
          )}
          <View style={styles.addRow}>
            <TextInput
              value={newValue}
              onChangeText={setNewValue}
              keyboardType="decimal-pad"
              placeholder="e.g. 32.5"
              placeholderTextColor={colors.textTertiary}
              style={styles.input}
            />
            <Button title="Log" onPress={logMeasurement} loading={saving} disabled={!newValue} />
          </View>
        </Card>

        <Card style={{ marginTop: spacing.lg }}>
          <Text style={styles.sectionTitle}>History</Text>
          {filtered.length === 0 ? (
            <Text style={styles.emptyText}>No {selectedType} measurements logged yet.</Text>
          ) : (
            [...filtered]
              .reverse()
              .map((m) => (
                <View key={m.id} style={styles.historyRow}>
                  <Text style={styles.historyDate}>{friendlyDateLabel(m.date)}</Text>
                  <Text style={styles.historyValue}>{m.valueCm} cm</Text>
                  <TouchableOpacity onPress={() => removeMeasurement(m.id)}>
                    <Ionicons name="close" size={16} color={colors.textTertiary} />
                  </TouchableOpacity>
                </View>
              ))
          )}
        </Card>
      </ScrollView>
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
    },
    backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { ...typography.h3, color: colors.textPrimary },
    content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap' },
    sectionTitle: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.md },
    addRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg, alignItems: 'center' },
    input: {
      flex: 1,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingHorizontal: spacing.md,
      paddingVertical: 12,
      color: colors.textPrimary,
      backgroundColor: colors.surface,
    },
    emptyText: { ...typography.small, color: colors.textTertiary },
    historyRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: spacing.sm,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    historyDate: { ...typography.small, color: colors.textSecondary, flex: 1 },
    historyValue: { ...typography.smallMedium, color: colors.textPrimary, marginRight: spacing.md },
  });
}
