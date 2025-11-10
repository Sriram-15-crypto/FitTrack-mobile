import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import ActiveWorkoutScreen from '../screens/workout-screen';

export default function ActiveWorkoutPage() {
  const { id } = useLocalSearchParams();
  
  return <ActiveWorkoutScreen />;
}