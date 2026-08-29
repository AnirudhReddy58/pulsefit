import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ExerciseLibraryScreen } from '../screens/exercise/ExerciseLibraryScreen';
import { ExerciseDetailScreen } from '../screens/exercise/ExerciseDetailScreen';
import { CreateExerciseScreen } from '../screens/exercise/CreateExerciseScreen';

const Stack = createNativeStackNavigator();

export function ExerciseNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ExerciseLibrary" component={ExerciseLibraryScreen} />
      <Stack.Screen name="ExerciseDetail" component={ExerciseDetailScreen} />
      <Stack.Screen name="CreateExercise" component={CreateExerciseScreen} options={{ presentation: 'modal' }} />
    </Stack.Navigator>
  );
}
