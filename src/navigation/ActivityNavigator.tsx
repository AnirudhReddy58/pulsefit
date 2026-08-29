import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ActivityHomeScreen } from '../screens/activity/ActivityHomeScreen';
import { ActivityTrackingScreen } from '../screens/activity/ActivityTrackingScreen';
import { ActivityDetailScreen } from '../screens/activity/ActivityDetailScreen';

const Stack = createNativeStackNavigator();

export function ActivityNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ActivityHome" component={ActivityHomeScreen} />
      <Stack.Screen name="ActivityTracking" component={ActivityTrackingScreen} />
      <Stack.Screen name="ActivityDetail" component={ActivityDetailScreen} />
    </Stack.Navigator>
  );
}
