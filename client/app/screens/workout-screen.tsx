import React, { useState, useEffect } from 'react';
import { Alert, ScrollView, Platform } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { getItem } from '@/utils/storage';
import { Box } from '@/components/ui/box';
import { Spinner } from '@/components/ui/spinner';
import { Text } from '@/components/ui/text';
import { HStack } from '@/components/ui/hstack';
import { VStack } from '@/components/ui/vstack';
import { Button, ButtonText } from '@/components/ui/button';
import { Input, InputField } from '@/components/ui/input';
import { AlertDialog, AlertDialogBackdrop, AlertDialogBody, AlertDialogContent, AlertDialogFooter, AlertDialogHeader } from '@/components/ui/alert-dialog';
import { CheckCircleIcon, ChevronLeftIcon, CircleIcon, ClockIcon, CloseCircleIcon, Icon } from '@/components/ui/icon';

interface ExerciseSet {
  setNumber?: number;
  targetReps?: number;
  reps?: number;
  weight?: number;
  notes?: string;
  completed?: boolean;
  completedAt?: string | null;
}

interface ExerciseDetails {
  _id: string;
  name: string;
  muscleGroup?: string;
  equipment?: string;
}

interface SessionExercise {
  exercise: string;
  sets: ExerciseSet[];
  exerciseDetails?: ExerciseDetails | null;
}

interface WorkoutTemplate {
  _id: string;
  name: string;
}

interface Session {
  _id: string;
  startedAt: string;
  status: 'active' | 'completed' | 'cancelled';
  workoutTemplate?: WorkoutTemplate;
  exercises: SessionExercise[];
  endedAt?: string;
  duration?: number;
  notes?: string;
}

interface UpdateSessionData {
  exercises: {
    exercise: string;
    sets: {
      setNumber: number;
      targetReps: number;
      reps: number;
      weight: number;
      notes: string;
      completed: boolean;
      completedAt: string | null;
    }[];
  }[];
  status: 'active' | 'completed';
  endedAt?: string;
  duration?: number;
}

const BACKEND_URL = Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';

export default function ActiveWorkoutScreen() {
  const { id: sessionId } = useLocalSearchParams<{ id: string }>();
  const [session, setSession] = useState<Session | null>(null);
  const [exercises, setExercises] = useState<SessionExercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showEndDialog, setShowEndDialog] = useState(false);
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  useEffect(() => {
    if (sessionId) {
      loadSession();
    }
  }, [sessionId]);

  const loadSession = async () => {
    try {
      const token = await getItem("token");
      if (!token) {
        Alert.alert("Error", "Please log in again.");
        router.back();
        return;
      }

      console.log("🔹 Loading session:", sessionId);

      const sessionResponse = await fetch(`${BACKEND_URL}/api/sessions/${sessionId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (sessionResponse.ok) {
        const sessionData: Session = await sessionResponse.json();
        console.log("🔹 Session data loaded:", sessionData);
        setSession(sessionData);
        
        const exerciseIds = sessionData.exercises.map(ex => ex.exercise).filter(Boolean);
        if (exerciseIds.length > 0) {
          await fetchExerciseDetails(exerciseIds, sessionData);
        } else {
          setExercises(sessionData.exercises);
        }
      } else {
        const errorData = await sessionResponse.json();
        Alert.alert("Error", errorData.message || "Failed to load session");
        router.back();
      }
    } catch (error) {
      console.error("Load session error:", error);
      Alert.alert("Error", "Failed to load workout session");
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const fetchExerciseDetails = async (exerciseIds: string[], sessionData: Session) => {
    try {
      const token = await getItem("token");
      const response = await fetch(`${BACKEND_URL}/api/exercises?ids=${exerciseIds.join(',')}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const exercisesData: ExerciseDetails[] = await response.json();
        const exerciseMap: Record<string, ExerciseDetails> = {};
        exercisesData.forEach(ex => exerciseMap[ex._id] = ex);

        const enrichedExercises: SessionExercise[] = sessionData.exercises.map(sessionEx => ({
          ...sessionEx,
          exerciseDetails: exerciseMap[sessionEx.exercise] || null
        }));

        setExercises(enrichedExercises);
      } else {
        setExercises(sessionData.exercises);
      }
    } catch (error) {
      console.error("Fetch exercise details error:", error);
      setExercises(sessionData.exercises);
    }
  };

  const updateSet = (exerciseIndex: number, setIndex: number, field: keyof ExerciseSet, value: string | number) => {
    const updatedExercises = [...exercises];
    
    if (updatedExercises[exerciseIndex] && updatedExercises[exerciseIndex].sets[setIndex]) {
      const currentSet = updatedExercises[exerciseIndex].sets[setIndex];
      
      const updatedSet = {
        ...currentSet,
        [field]: field === 'weight' ? (parseFloat(value as string) || 0) :
                 field === 'reps' ? (parseInt(value as string) || 0) :
                 field === 'setNumber' ? (parseInt(value as string) || setIndex + 1) :
                 field === 'targetReps' ? (parseInt(value as string) || 10) :
                 value
      };
      
      updatedExercises[exerciseIndex].sets[setIndex] = updatedSet;
      setExercises(updatedExercises);
      setHasUnsavedChanges(true);
    }
  };

  const toggleSetCompleted = (exerciseIndex: number, setIndex: number) => {
    const updatedExercises = [...exercises];
    
    if (updatedExercises[exerciseIndex] && updatedExercises[exerciseIndex].sets[setIndex]) {
      const set = updatedExercises[exerciseIndex].sets[setIndex];
      const updatedSet = {
        ...set,
        completed: !set.completed,
        completedAt: !set.completed ? new Date().toISOString() : null
      };
      
      updatedExercises[exerciseIndex].sets[setIndex] = updatedSet;
      setExercises(updatedExercises);
      setHasUnsavedChanges(true);
    }
  };

  const handleBackPress = () => {
    if (hasUnsavedChanges) {
      setShowExitDialog(true);
    } else {
      router.back();
    }
  };

  const saveSession = async (status: 'active' | 'completed' = 'active') => {
    try {
      setSaving(true);
      const token = await getItem("token");
      if (!token) {
        Alert.alert("Error", "Please log in again.");
        return;
      }

      const updateData: UpdateSessionData = {
        exercises: exercises.map(ex => ({
          exercise: ex.exercise,
          sets: ex.sets.map((set, index) => ({
            setNumber: set.setNumber || index + 1,
            targetReps: set.targetReps || 10,
            reps: set.reps || 0,
            weight: set.weight || 0,
            notes: set.notes || "",
            completed: set.completed || false,
            completedAt: set.completedAt || null
          }))
        })),
        status: status
      };

      if (status === 'completed') {
        // Add endedAt and duration only when completing the workout
        (updateData as UpdateSessionData & { endedAt: string; duration?: number }).endedAt = new Date().toISOString();
        if (session?.startedAt) {
          (updateData as UpdateSessionData & { endedAt: string; duration: number }).duration = Math.floor(
            (new Date().getTime() - new Date(session.startedAt).getTime()) / 1000 / 60
          );
        }
      }

      console.log("🔹 Saving session with data:", updateData);

      const response = await fetch(`${BACKEND_URL}/api/sessions/${sessionId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(updateData),
      });

      if (response.ok) {
        const updatedSession: Session = await response.json();
        setSession(updatedSession);
        setHasUnsavedChanges(false);
        
        if (status === 'completed') {
          Alert.alert("Success", "Workout completed and saved!");
          router.replace('/workouts');
        } else {
          Alert.alert("Success", "Progress saved!");
        }
      } else {
        const errorData = await response.json();
        Alert.alert("Error", errorData.message || "Failed to save session");
      }
    } catch (error) {
      console.error("Save session error:", error);
      Alert.alert("Error", "Failed to save session");
    } finally {
      setSaving(false);
      setShowEndDialog(false);
    }
  };

  const exitWithoutSaving = () => {
    setShowExitDialog(false);
    router.back();
  };

  const saveAndExit = async () => {
    setShowExitDialog(false);
    await saveSession('active');
    router.back();
  };

  const calculateExerciseVolume = (sets: ExerciseSet[]): number => {
    if (!sets || !Array.isArray(sets)) return 0;
    return sets.reduce((total, set) => total + ((set.reps || 0) * (set.weight || 0)), 0);
  };

  const calculateTotalVolume = (): number => {
    if (!exercises || !Array.isArray(exercises)) return 0;
    return exercises.reduce((total, exercise) => total + calculateExerciseVolume(exercise.sets), 0);
  };

  const getSafeValue = (value: unknown, defaultValue: string | number = ''): string => {
    if (value === null || value === undefined) return defaultValue.toString();
    return value.toString();
  };

  if (loading) {
    return (
      <Box className="flex-1 justify-center items-center bg-background-50">
        <Spinner size="large" />
        <Text className="mt-2 text-gray-600">Loading workout session...</Text>
      </Box>
    );
  }

  if (!session) {
    return (
      <Box className="flex-1 justify-center items-center bg-background-50">
        <Text className="text-red-500">Failed to load workout session</Text>
        <Button onPress={() => router.back()} className="mt-4">
          <ButtonText>Go Back</ButtonText>
        </Button>
      </Box>
    );
  }

  return (
    <Box className="flex-1 bg-background-50">
      <Box className="bg-primary-500 p-4">
        <HStack className="justify-between items-center">
          <Button 
            variant="link" 
            onPress={handleBackPress}
            className="p-0"
          >
            <HStack className="items-center space-x-1">
              <Icon as={ChevronLeftIcon} size="lg" color="$white" />
              <Text className="text-white text-sm">Back</Text>
            </HStack>
          </Button>
          <VStack className="items-center">
            <Text className="text-white font-bold text-lg">Active Workout</Text>
            <Text className="text-primary-100 text-sm">
              Started: {session.startedAt ? new Date(session.startedAt).toLocaleTimeString() : 'Unknown'}
            </Text>
          </VStack>
          <Button 
            onPress={() => setShowEndDialog(true)}
            className="bg-success-500 px-4 py-2 rounded-lg"
          >
            <ButtonText className="text-white font-medium">Finish</ButtonText>
          </Button>
        </HStack>

        {hasUnsavedChanges && (
          <HStack className="justify-center mt-2">
            <Box className="bg-yellow-100 px-3 py-1 rounded-full">
              <Text className="text-yellow-800 text-xs font-medium">
                ⚠️ Unsaved changes
              </Text>
            </Box>
          </HStack>
        )}
      </Box>

      <ScrollView className="flex-1 p-4">
        <VStack className="space-y-6">
          <Box className="bg-white p-4 rounded-xl shadow-sm">
            <Text className="text-lg font-bold text-gray-800 mb-2">
              {session.workoutTemplate?.name || 'Custom Workout'}
            </Text>
            <HStack className="justify-between">
              <Text className="text-gray-600">
                {exercises.length} exercises
              </Text>
              <Text className="text-gray-600">
                Total Volume: {calculateTotalVolume()} lbs
              </Text>
            </HStack>
          </Box>

          {exercises.map((exercise, exerciseIndex) => (
            <Box key={exerciseIndex} className="bg-white rounded-xl shadow-sm border border-gray-200">
              <Box className="bg-gray-50 p-4 rounded-t-xl">
                <Text className="font-bold text-gray-800 text-lg">
                  {exercise.exerciseDetails?.name || `Exercise ${exerciseIndex + 1}`}
                </Text>
                {exercise.exerciseDetails && (
                  <Text className="text-gray-500 text-sm">
                    {exercise.exerciseDetails.muscleGroup} • {exercise.exerciseDetails.equipment}
                  </Text>
                )}
              </Box>

              <VStack className="p-4 space-y-3">
                {exercise.sets?.map((set, setIndex) => (
                  <Box key={setIndex} className={`p-3 rounded-lg border ${
                    set.completed ? 'bg-success-50 border-success-200' : 'bg-gray-50 border-gray-200'
                  }`}>
                    <HStack className="justify-between items-center">
                      <Text className="font-medium text-gray-700">
                        Set {set.setNumber || setIndex + 1}
                      </Text>
                      <Button
                        variant="link"
                        onPress={() => toggleSetCompleted(exerciseIndex, setIndex)}
                        className="p-0"
                      >
                        <Icon 
                          as={set.completed ? CheckCircleIcon : CircleIcon} 
                          size="lg" 
                          color={set.completed ? "$success-500" : "$gray-400"} 
                        />
                      </Button>
                    </HStack>

                    <HStack className="mt-2 space-x-3">
                      <VStack className="flex-1">
                        <Text className="text-gray-500 text-xs">Weight (lbs)</Text>
                        <Input variant="outline" size="sm" className="border-gray-300 rounded">
                          <InputField
                            value={getSafeValue(set.weight, 0)}
                            onChangeText={(value: string) => updateSet(exerciseIndex, setIndex, 'weight', value)}
                            keyboardType="numeric"
                            placeholder="0"
                          />
                        </Input>
                      </VStack>

                      <VStack className="flex-1">
                        <Text className="text-gray-500 text-xs">Reps</Text>
                        <Input variant="outline" size="sm" className="border-gray-300 rounded">
                          <InputField
                            value={getSafeValue(set.reps, 0)}
                            onChangeText={(value: string) => updateSet(exerciseIndex, setIndex, 'reps', value)}
                            keyboardType="numeric"
                            placeholder="0"
                          />
                        </Input>
                      </VStack>
                    </HStack>

                    <VStack className="mt-2">
                      <Text className="text-gray-500 text-xs">Notes</Text>
                      <Input variant="outline" size="sm" className="border-gray-300 rounded">
                        <InputField
                          value={set.notes || ""}
                          onChangeText={(value: string) => updateSet(exerciseIndex, setIndex, 'notes', value)}
                          placeholder="Add notes..."
                        />
                      </Input>
                    </VStack>

                    {set.completed && (
                      <Text className="text-success-500 text-xs mt-2">
                        Completed • Volume: {((set.reps || 0) * (set.weight || 0))} lbs
                      </Text>
                    )}
                  </Box>
                ))}
              </VStack>
            </Box>
          ))}
        </VStack>
      </ScrollView>

      <Box className="p-4 border-t border-gray-200 bg-white">
        <HStack className="space-x-2">
          <Button 
            onPress={() => router.push('/history')}
            className="bg-primary-500 px-3 py-2 rounded-lg flex-1"
          >
            <ButtonText className="text-white font-semibold text-sm">History</ButtonText>
          </Button>
          <Button 
            onPress={() => saveSession('active')}
            disabled={saving || !hasUnsavedChanges}
            className={`py-2 rounded-lg flex-1 ${!hasUnsavedChanges ? 'bg-gray-400' : 'bg-primary-500'}`}
          >
            {saving ? (
              <Spinner color="$white" />
            ) : (
              <HStack className="space-x-2 items-center">
                <Icon as={ClockIcon} size="sm" color="$white" />
                <ButtonText className="text-white font-medium text-sm">
                  {hasUnsavedChanges ? 'Save Progress' : 'All Changes Saved'}
                </ButtonText>
              </HStack>
            )}
          </Button>
        </HStack>
      </Box>

      <AlertDialog isOpen={showEndDialog} onClose={() => setShowEndDialog(false)}>
        <AlertDialogBackdrop />
        <AlertDialogContent>
          <AlertDialogHeader>
            <Text className="text-lg font-bold">Finish Workout?</Text>
          </AlertDialogHeader>
          <AlertDialogBody>
            <Text className="text-gray-600">
              Are you sure you want to end this workout? Your progress will be saved and the session will be marked as completed.
            </Text>
            <Text className="text-gray-500 text-sm mt-2">
              Total Volume: {calculateTotalVolume()} lbs
            </Text>
          </AlertDialogBody>
          <AlertDialogFooter>
            <Button
              variant="outline"
              onPress={() => setShowEndDialog(false)}
              className="mr-3 border-gray-300 rounded-lg"
            >
              <ButtonText className="text-gray-700">Cancel</ButtonText>
            </Button>
            <Button
              onPress={() => saveSession('completed')}
              disabled={saving}
              className="bg-success-500 rounded-lg"
            >
              {saving ? <Spinner color="$white" /> : <ButtonText className="text-white">Finish Workout</ButtonText>}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog isOpen={showExitDialog} onClose={() => setShowExitDialog(false)}>
        <AlertDialogBackdrop />
        <AlertDialogContent>
          <AlertDialogHeader>
            <Text className="text-lg font-bold">Unsaved Changes</Text>
          </AlertDialogHeader>
          <AlertDialogBody>
            <Text className="text-gray-600">
              You have unsaved changes. What would you like to do?
            </Text>
          </AlertDialogBody>
          <AlertDialogFooter>
            <Button
              variant="outline"
              onPress={exitWithoutSaving}
              className="mr-2 border-red-300 rounded-lg flex-1"
            >
              <ButtonText className="text-red-600">Exit Without Saving</ButtonText>
            </Button>
            <Button
              onPress={saveAndExit}
              disabled={saving}
              className="bg-primary-500 rounded-lg flex-1"
            >
              {saving ? <Spinner color="$white" /> : <ButtonText className="text-white">Save & Exit</ButtonText>}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Box>
  );
}