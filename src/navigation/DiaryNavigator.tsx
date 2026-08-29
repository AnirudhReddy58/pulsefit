import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { DiaryHomeScreen } from '../screens/diary/DiaryHomeScreen';
import { FoodSearchScreen } from '../screens/diary/FoodSearchScreen';
import { FoodPortionScreen } from '../screens/diary/FoodPortionScreen';
import { CustomFoodScreen } from '../screens/diary/CustomFoodScreen';
import { BarcodeScanScreen } from '../screens/diary/BarcodeScanScreen';

const Stack = createNativeStackNavigator();

export function DiaryNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="DiaryHome" component={DiaryHomeScreen} />
      <Stack.Screen name="FoodSearch" component={FoodSearchScreen} />
      <Stack.Screen name="FoodPortion" component={FoodPortionScreen} />
      <Stack.Screen name="CustomFood" component={CustomFoodScreen} />
      <Stack.Screen name="BarcodeScan" component={BarcodeScanScreen} />
    </Stack.Navigator>
  );
}
