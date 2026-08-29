import React, { useCallback, useState } from 'react';
import { Alert, Dimensions, FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { EmptyState } from '../../components/EmptyState';
import { radius, spacing, typography } from '../../theme/theme';
import { useTheme } from '../../theme/ThemeContext';
import { useAppData } from '../../context/AppDataContext';
import { getProgressPhotos, addProgressPhotoFromUri, deleteProgressPhoto } from '../../storage/progressPhotosRepo';
import { ProgressPhoto } from '../../types';
import { friendlyDateLabel, todayStr } from '../../utils/dates';

const { width } = Dimensions.get('window');
const NUM_COLUMNS = 3;
const GRID_GAP = spacing.sm;
const THUMB_SIZE = (width - spacing.lg * 2 - GRID_GAP * (NUM_COLUMNS - 1)) / NUM_COLUMNS;

export function ProgressPhotosScreen({ navigation }: any) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { dataVersion, bumpDataVersion } = useAppData();
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [viewingPhoto, setViewingPhoto] = useState<ProgressPhoto | null>(null);

  const load = useCallback(async () => {
    const all = await getProgressPhotos();
    setPhotos(all);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, dataVersion])
  );

  const savePicked = async (uri: string) => {
    await addProgressPhotoFromUri(uri, todayStr());
    await load();
    bumpDataVersion();
  };

  const pickFromCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (perm.status !== 'granted') {
      Alert.alert('Camera access needed', 'Allow camera access in Settings to take a progress photo.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: 'images', allowsEditing: false, quality: 0.7 });
    if (!result.canceled) {
      await savePicked(result.assets[0].uri);
    }
  };

  const pickFromLibrary = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (perm.status !== 'granted') {
      Alert.alert('Photo library access needed', 'Allow photo library access in Settings to add a progress photo.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsEditing: false,
      quality: 0.7,
    });
    if (!result.canceled) {
      await savePicked(result.assets[0].uri);
    }
  };

  const addPhoto = () => {
    Alert.alert('Add progress photo', undefined, [
      { text: 'Take photo', onPress: pickFromCamera },
      { text: 'Choose from library', onPress: pickFromLibrary },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const removePhoto = async (id: string) => {
    setViewingPhoto(null);
    await deleteProgressPhoto(id);
    await load();
    bumpDataVersion();
  };

  const confirmDelete = (photo: ProgressPhoto) => {
    Alert.alert('Delete photo', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => removePhoto(photo.id) },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Progress photos</Text>
        <TouchableOpacity onPress={addPhoto} style={styles.backBtn}>
          <Ionicons name="add" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={photos}
        keyExtractor={(p) => p.id}
        numColumns={NUM_COLUMNS}
        contentContainerStyle={styles.gridContent}
        columnWrapperStyle={styles.gridRow}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.thumbWrap} onPress={() => setViewingPhoto(item)} activeOpacity={0.85}>
            <Image source={{ uri: item.uri }} style={styles.thumb} resizeMode="cover" />
            <View style={styles.captionWrap}>
              <Text style={styles.caption} numberOfLines={1}>
                {friendlyDateLabel(item.date)}
              </Text>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="images-outline"
            title="No progress photos yet"
            subtitle="Add a photo to start tracking changes over time."
          />
        }
      />

      {viewingPhoto && (
        <View style={styles.overlay}>
          <View style={styles.overlayHeader}>
            <TouchableOpacity onPress={() => setViewingPhoto(null)} style={styles.overlayBtn}>
              <Ionicons name="close" size={26} color={colors.white} />
            </TouchableOpacity>
            <Text style={styles.overlayDate}>{friendlyDateLabel(viewingPhoto.date)}</Text>
            <TouchableOpacity onPress={() => confirmDelete(viewingPhoto)} style={styles.overlayBtn}>
              <Ionicons name="trash-outline" size={22} color={colors.white} />
            </TouchableOpacity>
          </View>
          <Image source={{ uri: viewingPhoto.uri }} style={styles.fullImage} resizeMode="contain" />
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
    },
    backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { ...typography.h3, color: colors.textPrimary },
    gridContent: { padding: spacing.lg, paddingBottom: spacing.xxxl, flexGrow: 1 },
    gridRow: { gap: GRID_GAP, marginBottom: GRID_GAP },
    thumbWrap: {
      width: THUMB_SIZE,
      height: THUMB_SIZE,
      borderRadius: radius.sm,
      overflow: 'hidden',
      backgroundColor: colors.surfaceAlt,
    },
    thumb: { width: '100%', height: '100%' },
    captionWrap: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.55)',
      paddingVertical: 4,
      paddingHorizontal: 6,
    },
    caption: { ...typography.tiny, color: colors.white, textAlign: 'center', letterSpacing: 0 },
    overlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.92)',
      justifyContent: 'center',
    },
    overlayHeader: {
      position: 'absolute',
      top: spacing.xl,
      left: 0,
      right: 0,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.lg,
      zIndex: 1,
    },
    overlayBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    overlayDate: { ...typography.bodyMedium, color: colors.white },
    fullImage: { width: '100%', height: '75%' },
  });
}
