import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ExerciseLibraryScreen } from '../screens/exercise/ExerciseLibraryScreen';
import { ExerciseDetailScreen } from '../screens/exercise/ExerciseDetailScreen';

const Stack = createNativeStackNavigator();

export function ExerciseNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ExerciseLibrary" component={ExerciseLibraryScreen} />
      <Stack.Screen name="ExerciseDetail" component={ExerciseDetailScreen} />
    </Stack.Navigator>
  );
}
