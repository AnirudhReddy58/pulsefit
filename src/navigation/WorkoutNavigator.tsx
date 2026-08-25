import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { WorkoutHomeScreen } from '../screens/workout/WorkoutHomeScreen';
import { WorkoutActiveScreen } from '../screens/workout/WorkoutActiveScreen';
import { WorkoutDetailScreen } from '../screens/workout/WorkoutDetailScreen';

const Stack = createNativeStackNavigator();

export function WorkoutNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="WorkoutHome" component={WorkoutHomeScreen} />
      <Stack.Screen name="WorkoutActive" component={WorkoutActiveScreen} />
      <Stack.Screen name="WorkoutDetail" component={WorkoutDetailScreen} />
    </Stack.Navigator>
  );
}
