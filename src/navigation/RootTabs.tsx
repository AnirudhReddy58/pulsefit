import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { HomeNavigator } from './HomeNavigator';
import { DiaryNavigator } from './DiaryNavigator';
import { ActivityNavigator } from './ActivityNavigator';
import { ExerciseNavigator } from './ExerciseNavigator';
import { WorkoutNavigator } from './WorkoutNavigator';
import { ProfileNavigator } from './ProfileNavigator';

const Tab = createBottomTabNavigator();

const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  HomeTab: 'home',
  DiaryTab: 'book',
  ActivityTab: 'walk',
  ExerciseTab: 'barbell',
  WorkoutsTab: 'stopwatch',
  ProfileTab: 'person',
};

const ICONS_OUTLINE: Record<string, keyof typeof Ionicons.glyphMap> = {
  HomeTab: 'home-outline',
  DiaryTab: 'book-outline',
  ActivityTab: 'walk-outline',
  ExerciseTab: 'barbell-outline',
  WorkoutsTab: 'stopwatch-outline',
  ProfileTab: 'person-outline',
};

export function RootTabs() {
  const { colors } = useTheme();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
        tabBarIcon: ({ focused, color, size }) => (
          <Ionicons name={focused ? ICONS[route.name] : ICONS_OUTLINE[route.name]} size={size ?? 20} color={color} />
        ),
      })}
    >
      <Tab.Screen name="HomeTab" component={HomeNavigator} options={{ title: 'Home' }} />
      <Tab.Screen name="DiaryTab" component={DiaryNavigator} options={{ title: 'Diary' }} />
      <Tab.Screen name="ActivityTab" component={ActivityNavigator} options={{ title: 'Activity' }} />
      <Tab.Screen name="ExerciseTab" component={ExerciseNavigator} options={{ title: 'Exercises' }} />
      <Tab.Screen name="WorkoutsTab" component={WorkoutNavigator} options={{ title: 'Workouts' }} />
      <Tab.Screen name="ProfileTab" component={ProfileNavigator} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}
