import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { WorkoutHomeScreen } from '../screens/workout/WorkoutHomeScreen';
import { WorkoutActiveScreen } from '../screens/workout/WorkoutActiveScreen';
import { WorkoutDetailScreen } from '../screens/workout/WorkoutDetailScreen';
import { WorkoutTemplatesScreen } from '../screens/workout/WorkoutTemplatesScreen';
import { SaveTemplateScreen } from '../screens/workout/SaveTemplateScreen';
import { PersonalRecordsScreen } from '../screens/workout/PersonalRecordsScreen';
import { BuildCircuitScreen } from '../screens/workout/circuit/BuildCircuitScreen';
import { CircuitTimerScreen } from '../screens/workout/circuit/CircuitTimerScreen';

const Stack = createNativeStackNavigator();

export function WorkoutNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="WorkoutHome" component={WorkoutHomeScreen} />
      <Stack.Screen name="WorkoutActive" component={WorkoutActiveScreen} />
      <Stack.Screen name="WorkoutDetail" component={WorkoutDetailScreen} />
      <Stack.Screen name="WorkoutTemplates" component={WorkoutTemplatesScreen} />
      <Stack.Screen name="SaveTemplate" component={SaveTemplateScreen} options={{ presentation: 'modal' }} />
      <Stack.Screen name="PersonalRecords" component={PersonalRecordsScreen} />
      <Stack.Screen name="BuildCircuit" component={BuildCircuitScreen} />
      <Stack.Screen name="CircuitTimer" component={CircuitTimerScreen} />
    </Stack.Navigator>
  );
}
