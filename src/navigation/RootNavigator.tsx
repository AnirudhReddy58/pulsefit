import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { useAppData } from '../context/AppDataContext';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { RootTabs } from './RootTabs';
import { useTheme } from '../theme/ThemeContext';

export function RootNavigator() {
  const { profile, loading } = useAppData();
  const { colors, isDark } = useTheme();

  const navTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      background: colors.background,
      primary: colors.primary,
      card: colors.surface,
      border: colors.border,
      text: colors.textPrimary,
    },
  };

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navTheme}>
      {!profile || !profile.onboarded ? <OnboardingScreen /> : <RootTabs />}
    </NavigationContainer>
  );
}
