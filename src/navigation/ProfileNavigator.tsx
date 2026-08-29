import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ProfileScreen } from '../screens/ProfileScreen';
import { EditProfileScreen } from '../screens/EditProfileScreen';
import { ProgressScreen } from '../screens/ProgressScreen';
import { BodyMeasurementsScreen } from '../screens/progress/BodyMeasurementsScreen';
import { ProgressPhotosScreen } from '../screens/progress/ProgressPhotosScreen';
import { AchievementsScreen } from '../screens/AchievementsScreen';
import { WeeklySummaryScreen } from '../screens/WeeklySummaryScreen';
import { ReminderSettingsScreen } from '../screens/ReminderSettingsScreen';

const Stack = createNativeStackNavigator();

export function ProfileNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ProfileHome" component={ProfileScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="ProgressHome" component={ProgressScreen} />
      <Stack.Screen name="BodyMeasurements" component={BodyMeasurementsScreen} />
      <Stack.Screen name="ProgressPhotos" component={ProgressPhotosScreen} />
      <Stack.Screen name="Achievements" component={AchievementsScreen} />
      <Stack.Screen name="WeeklySummary" component={WeeklySummaryScreen} />
      <Stack.Screen name="ReminderSettings" component={ReminderSettingsScreen} />
    </Stack.Navigator>
  );
}
