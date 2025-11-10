import { Box } from '@/components/ui/box';
import { Button, ButtonText } from '@/components/ui/button';
import { HStack } from '@/components/ui/hstack';
import { AlertCircleIcon, ChevronDownIcon, Icon } from '@/components/ui/icon';
import { Input, InputField } from '@/components/ui/input';
import { Modal, ModalBackdrop, ModalBody, ModalContent, ModalFooter, ModalHeader } from '@/components/ui/modal';
import { Select, SelectBackdrop, SelectContent, SelectDragIndicator, SelectDragIndicatorWrapper, SelectIcon, SelectInput, SelectItem, SelectPortal, SelectTrigger } from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import { isOnline, updateSessionOffline, saveSessionOffline } from '@/utils/offlineStorage';
import { getItem } from '@/utils/storage';
import { useRouter } from 'expo-router';
import React, { useState, useEffect } from 'react';
import { Alert, Platform, ScrollView } from 'react-native';

interface User {
  _id: string;
  name: string;
  email: string;
}

interface Exercise {
  _id: string;
  name: string;
  muscleGroup: string;
  defaultSets: number;
  defaultReps: number;
  equipment: string;
}

interface Workout {
  _id: string;
  name: string;
  description?: string;
  exercises: string[] | Exercise[];
  createdBy?: string;
}

interface NewWorkout {
  name: string;
  description: string;
  exercises: string[];
}

interface NewExercise {
  name: string;
  muscleGroup: string;
  defaultSets: number;
  defaultReps: number;
  equipment: string;
}

function isError(error: unknown): error is Error {
  return error instanceof Error;
}

function getErrorMessage(error: unknown): string {
  if (isError(error)) {
    return error.message;
  }
  return String(error);
}

const BACKEND_URL = Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';

export default function WorkoutsScreen() {
  const router = useRouter();
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCreateExerciseModal, setShowCreateExerciseModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [creatingExercise, setCreatingExercise] = useState(false);
  const [newWorkout, setNewWorkout] = useState<NewWorkout>({
    name: '',
    description: '',
    exercises: []
  });
  const [newExercise, setNewExercise] = useState<NewExercise>({
    name: '',
    muscleGroup: '',
    defaultSets: 3,
    defaultReps: 10,
    equipment: ''
  });
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setError('');
      await fetchCurrentUser();
      await Promise.all([fetchWorkouts(), fetchExercises()]);
    } catch (error) {
      console.error("Load data error:", error);
      setError('Failed to load data. Please check your connection.');
      setLoading(false);
    }
  };

  const fetchCurrentUser = async () => {
    try {
      const token = await getItem("token");
      if (!token) {
        setError('Please log in again.');
        return;
      }

      console.log("Fetching current user from /me endpoint");
      const res = await fetch(`${BACKEND_URL}/api/users/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: Failed to fetch user`);
      }

      const data: User = await res.json();
      console.log("Current user data:", data);

      setCurrentUser(data);
      return data;
    } catch (err) {
      console.error("Fetch current user error:", err);
      setError('Failed to load user data. Please check if backend is running.');
      throw err;
    }
  };

  const fetchWorkouts = async () => {
    try {
      const token = await getItem("token");
      if (!token) {
        setError('Please log in again.');
        return;
      }

      console.log("Fetching workouts from:", `${BACKEND_URL}/api/workouts`);
      
      const response = await fetch(`${BACKEND_URL}/api/workouts`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      console.log("🔹 Workouts response status:", response.status);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: Failed to load workouts`);
      }

      const data: Workout[] = await response.json();
      console.log("Workouts data:", data);
      
      setWorkouts(data);
      console.log("🔹 Workouts set successfully, count:", data.length);
    } catch (error) {
      console.error("Fetch workouts error:", error);
      setError(`Workouts: ${getErrorMessage(error)}. Check if /api/workouts endpoint exists.`);
    }
  };

  const fetchExercises = async () => {
    try {
      const token = await getItem("token");
      if (!token) {
        setError('Please log in again.');
        return;
      }

      console.log("Fetching exercises from:", `${BACKEND_URL}/api/exercises`);
      
      const response = await fetch(`${BACKEND_URL}/api/exercises`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      console.log("exercises response status:", response.status);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: Failed to load exercises`);
      }

      const data: Exercise[] = await response.json();
      console.log("Exercises data:", data);
      
      setExercises(data);
      console.log("Exercises set successfully, count:", data.length);
    } catch (error) {
      console.error("Fetch exercises error:", error);
      setError(`Exercises: ${getErrorMessage(error)}. Check if /api/exercises endpoint exists.`);
    } finally {
      setLoading(false);
    }
  };

  const createWorkout = async () => {
    try {
      setCreating(true);
      setError('');
      const token = await getItem("token");

      if (!token || !currentUser) {
        setError('Please log in again.');
        return;
      }

      console.log("Creating workout as user:", currentUser._id);
      console.log("Workout data:", newWorkout);
      
      const response = await fetch(`${BACKEND_URL}/api/workouts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(newWorkout),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `HTTP ${response.status}: Failed to create workout`);
      }

      const data: Workout = await response.json();
      console.log("Create workout response:", data);

      setShowCreateModal(false);
      setNewWorkout({ name: '', description: '', exercises: [] });
      await fetchWorkouts();
      Alert.alert("Success", "Workout created successfully!");
    } catch (error) {
      console.error("Create workout error:", error);
      setError(getErrorMessage(error));
    } finally {
      setCreating(false);
    }
  };

  const createExercise = async () => {
    try {
      setCreatingExercise(true);
      setError('');
      const token = await getItem("token");

      if (!token || !currentUser) {
        setError('Please log in again.');
        return;
      }

      if (!newExercise.name || !newExercise.muscleGroup) {
        setError('Exercise name and muscle group are required');
        return;
      }

      console.log("Creating exercise as user:", currentUser._id);
      console.log("Exercise data:", newExercise);
      
      const response = await fetch(`${BACKEND_URL}/api/exercises`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(newExercise),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `HTTP ${response.status}: Failed to create exercise`);
      }

      const data: Exercise = await response.json();
      console.log("Create exercise response:", data);

      setShowCreateExerciseModal(false);
      setNewExercise({
        name: '',
        muscleGroup: '',
        defaultSets: 3,
        defaultReps: 10,
        equipment: ''
      });
      await fetchExercises();
      Alert.alert("Success", "Exercise created successfully!");
    } catch (error) {
      console.error("Create exercise error:", error);
      setError(getErrorMessage(error));
    } finally {
      setCreatingExercise(false);
    }
  };

  const startWorkout = async (workout: Workout) => {
    try {
      const token = await getItem("token");
      const online = await isOnline();

      const exerciseIds = workout.exercises?.map(ex => {
        return typeof ex === 'object' ? (ex as Exercise)._id || (ex as any) : ex;
      }).filter(id => id) || [];

      if (online) {
        // Online mode
        const response = await fetch(`${BACKEND_URL}/api/sessions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            workoutTemplateId: workout._id,
            exercises: exerciseIds,
          }),
        });

        const data = await response.json();

        if (response.ok) {
          Alert.alert("Workout Started", `Session started for ${workout.name}`);
          router.push(`/active-workout/${data._id}`);
        } else {
          Alert.alert("Error", data.message || "Failed to start workout");
        }
      } else {
        // Offline mode
        const offlineSession = await saveSessionOffline({
          workoutTemplateId: workout._id,
          workoutTemplate: workout,
          exercises: exerciseIds.map(exerciseId => ({
            exercise: exerciseId,
            sets: Array(3).fill(null).map((_, index) => ({
              setNumber: index + 1,
              targetReps: 10,
              reps: 0,
              weight: 0,
              notes: "",
              completed: false
            }))
          })),
          status: 'active',
          startedAt: new Date().toISOString()
        });

        Alert.alert(
          "Workout Started (Offline)", 
          `Session started for ${workout.name}. Changes will sync when you're back online.`
        );
        router.push(`/active-workout/${offlineSession._id}`);
      }
    } catch (error) {
      console.error("startWorkout error:", error);
      Alert.alert("Error", getErrorMessage(error));
    }
  };

  const muscleGroups = [
    'Chest', 'Back', 'Shoulders', 'Legs', 'Arms', 'Core', 
    'Full Body', 'Upper Body', 'Lower Body', 'Cardio'
  ];

  const equipmentOptions = [
    'Barbell', 'Dumbbell', 'Machine', 'Cable', 'Bodyweight', 
    'Kettlebell', 'Resistance Band', 'Medicine Ball', 'None'
  ];

  if (loading) {
    return (
      <Box className="flex-1 justify-center items-center bg-background-50">
        <Spinner size="large" />
        <Text className="mt-2 text-gray-600">Loading workouts...</Text>
      </Box>
    );
  }

  return (
    <Box className="flex-1 bg-background-50">
      <ScrollView className="flex-1 p-4">
        <VStack className="space-y-4">
          <HStack className="justify-between items-center mb-4">
            <VStack>
              <Text className="text-2xl font-bold text-gray-800">Workouts</Text>
              {currentUser && (
                <Text className="text-gray-500 text-sm">
                  Welcome, {currentUser.name}
                </Text>
              )}
            </VStack>
            <HStack className="space-x-3">
<Button
  className="bg-primary-500 px-3 py-2 rounded-lg"
  onPress={() => router.push("/screens/user-profile")}
>
  <ButtonText className="text-white font-semibold text-sm">
    Update Profile
  </ButtonText>
</Button>
              <Button 
                onPress={() => setShowCreateExerciseModal(true)} 
                className="bg-primary-500 px-3 py-2 rounded-lg"
              >
                <ButtonText className="text-white font-semibold text-sm">New Exercise</ButtonText>
              </Button>
              <Button 
                onPress={() => setShowCreateModal(true)} 
                className="bg-primary-500 px-3 py-2 rounded-lg"
              >
                <ButtonText className="text-white font-semibold text-sm">New Workout</ButtonText>
              </Button>
            </HStack>
          </HStack>

          {error && (
            <Box className="bg-red-100 p-4 rounded-lg border border-red-300">
              <HStack className="space-x-2 items-center">
                <Icon as={AlertCircleIcon} size="md" color="$red600" />
                <VStack className="flex-1">
                  <Text className="text-red-800 font-medium">Error</Text>
                  <Text className="text-red-600 text-sm">{error}</Text>
                </VStack>
                <Button 
                  variant="outline" 
                  size="sm"
                  onPress={loadData}
                  className="border-red-300 rounded-lg"
                >
                  <ButtonText className="text-red-600">Retry</ButtonText>
                </Button>
              </HStack>
            </Box>
          )}

          {!error && workouts.map((workout) => (
            <Box key={workout._id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
              <VStack className="space-y-2">
                <Text className="text-lg font-semibold text-gray-800">{workout.name}</Text>
                {workout.description && (
                  <Text className="text-gray-600 text-sm">{workout.description}</Text>
                )}
                <Text className="text-gray-500 text-xs">
                  {Array.isArray(workout.exercises) ? workout.exercises.length : 0} exercises
                </Text>
                <Button 
                  onPress={() => startWorkout(workout)}
                  className="bg-success-500 mt-2 py-2 rounded-lg"
                >
                  <ButtonText className="text-white font-medium">Start Workout</ButtonText>
                </Button>
              </VStack>
            </Box>
          ))}

          {!error && workouts.length === 0 && (
            <Box className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 items-center">
              <Text className="text-gray-500 text-center">No workouts found</Text>
              <Text className="text-gray-400 text-sm text-center mt-1">
                Create your first workout template to get started
              </Text>
            </Box>
          )}
        </VStack>
      </ScrollView>

      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)}>
        <ModalBackdrop />
        <ModalContent className="bg-white rounded-2xl mx-4">
          <ModalHeader>
            <Text className="text-xl font-bold text-gray-800">Create Workout</Text>
          </ModalHeader>
          <ModalBody>
            <VStack className="space-y-4">
              <VStack className="space-y-2">
                <Text className="text-gray-700 font-medium">Workout Name *</Text>
                <Input variant="outline" className="border-gray-300 rounded-lg">
                  <InputField
                    value={newWorkout.name}
                    onChangeText={(text: string) => setNewWorkout({...newWorkout, name: text})}
                    placeholder="Enter workout name"
                  />
                </Input>
              </VStack>

              <VStack className="space-y-2">
                <Text className="text-gray-700 font-medium">Description</Text>
                <Input variant="outline" className="border-gray-300 rounded-lg">
                  <InputField
                    value={newWorkout.description}
                    onChangeText={(text: string) => setNewWorkout({...newWorkout, description: text})}
                    placeholder="Enter description (optional)"
                  />
                </Input>
              </VStack>

              <VStack className="space-y-2">
                <HStack className="justify-between items-center">
                  <Text className="text-gray-700 font-medium">Add Exercises</Text>
                  <Text className="text-gray-500 text-xs">
                    {exercises.length} exercises available
                  </Text>
                </HStack>
                <Select
                  onValueChange={(value: string) => {
                    if (value && !newWorkout.exercises.includes(value)) {
                      setNewWorkout({
                        ...newWorkout,
                        exercises: [...newWorkout.exercises, value]
                      });
                    }
                  }}
                >
                  <SelectTrigger className="border-gray-300 rounded-lg">
                    <SelectInput placeholder="Select exercises" />
                    <SelectIcon>
                      <Icon as={ChevronDownIcon} />
                    </SelectIcon>
                  </SelectTrigger>
                  <SelectPortal>
                    <SelectBackdrop />
                    <SelectContent>
                      <SelectDragIndicatorWrapper>
                        <SelectDragIndicator />
                      </SelectDragIndicatorWrapper>
                      {exercises.map((exercise) => (
                        <SelectItem
                          key={exercise._id}
                          label={exercise.name}
                          value={exercise._id}
                        />
                      ))}
                    </SelectContent>
                  </SelectPortal>
                </Select>
              </VStack>

              {newWorkout.exercises.length > 0 && (
                <VStack className="space-y-2">
                  <Text className="text-gray-700 font-medium">
                    Selected Exercises ({newWorkout.exercises.length})
                  </Text>
                  {newWorkout.exercises.map((exerciseId, index) => {
                    const exercise = exercises.find(e => e._id === exerciseId);
                    return exercise ? (
                      <HStack key={exerciseId || index} className="bg-gray-100 p-3 rounded-lg justify-between items-center">
                        <VStack>
                          <Text className="text-gray-800 font-medium">{exercise.name}</Text>
                          <Text className="text-gray-500 text-xs">
                            {exercise.muscleGroup} • {exercise.defaultSets}x{exercise.defaultReps}
                            {exercise.equipment ? ` • ${exercise.equipment}` : ''}
                          </Text>
                        </VStack>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onPress={() => {
                            setNewWorkout({
                              ...newWorkout,
                              exercises: newWorkout.exercises.filter(id => id !== exerciseId)
                            });
                          }}
                          className="border-red-300 rounded-full w-8 h-8"
                        >
                          <ButtonText className="text-red-500 text-xs">×</ButtonText>
                        </Button>
                      </HStack>
                    ) : (
                      <Box key={exerciseId || index} className="bg-yellow-100 p-2 rounded-lg">
                        <Text className="text-yellow-800 text-sm">Exercise not found</Text>
                      </Box>
                    );
                  })}
                </VStack>
              )}
            </VStack>
          </ModalBody>
          <ModalFooter>
            <Button
              variant="outline"
              onPress={() => setShowCreateModal(false)}
              className="mr-3 border-gray-300 rounded-lg"
            >
              <ButtonText className="text-gray-700">Cancel</ButtonText>
            </Button>
            <Button
              onPress={createWorkout}
              disabled={!newWorkout.name || creating}
              className="bg-primary-500 rounded-lg"
            >
              {creating ? <Spinner color="$white" /> : <ButtonText className="text-white">Create</ButtonText>}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      <Modal isOpen={showCreateExerciseModal} onClose={() => setShowCreateExerciseModal(false)}>
        <ModalBackdrop />
        <ModalContent className="bg-white rounded-2xl mx-4">
          <ModalHeader>
            <Text className="text-xl font-bold text-gray-800">Create Exercise</Text>
          </ModalHeader>
          <ModalBody>
            <VStack className="space-y-4">
              <VStack className="space-y-2">
                <Text className="text-gray-700 font-medium">Exercise Name *</Text>
                <Input variant="outline" className="border-gray-300 rounded-lg">
                  <InputField
                    value={newExercise.name}
                    onChangeText={(text: string) => setNewExercise({...newExercise, name: text})}
                    placeholder="e.g., Bench Press, Squat, Pull-up"
                  />
                </Input>
              </VStack>

              <VStack className="space-y-2">
                <Text className="text-gray-700 font-medium">Muscle Group *</Text>
                <Select
                  onValueChange={(value: string) => setNewExercise({...newExercise, muscleGroup: value})}
                >
                  <SelectTrigger className="border-gray-300 rounded-lg">
                    <SelectInput placeholder="Select muscle group" />
                    <SelectIcon>
                      <Icon as={ChevronDownIcon} />
                    </SelectIcon>
                  </SelectTrigger>
                  <SelectPortal>
                    <SelectBackdrop />
                    <SelectContent>
                      <SelectDragIndicatorWrapper>
                        <SelectDragIndicator />
                      </SelectDragIndicatorWrapper>
                      {muscleGroups.map((group) => (
                        <SelectItem
                          key={group}
                          label={group}
                          value={group}
                        />
                      ))}
                    </SelectContent>
                  </SelectPortal>
                </Select>
              </VStack>

              <HStack className="space-x-4">
                <VStack className="flex-1 space-y-2">
                  <Text className="text-gray-700 font-medium">Default Sets</Text>
                  <Input variant="outline" className="border-gray-300 rounded-lg">
                    <InputField
                      value={newExercise.defaultSets.toString()}
                      onChangeText={(text: string) => {
                        const sets = parseInt(text) || 3;
                        setNewExercise({...newExercise, defaultSets: sets});
                      }}
                      keyboardType="numeric"
                      placeholder="3"
                    />
                  </Input>
                </VStack>

                <VStack className="flex-1 space-y-2">
                  <Text className="text-gray-700 font-medium">Default Reps</Text>
                  <Input variant="outline" className="border-gray-300 rounded-lg">
                    <InputField
                      value={newExercise.defaultReps.toString()}
                      onChangeText={(text: string) => {
                        const reps = parseInt(text) || 10;
                        setNewExercise({...newExercise, defaultReps: reps});
                      }}
                      keyboardType="numeric"
                      placeholder="10"
                    />
                  </Input>
                </VStack>
              </HStack>

              <VStack className="space-y-2">
                <Text className="text-gray-700 font-medium">Equipment</Text>
                <Select
                  onValueChange={(value: string) => setNewExercise({...newExercise, equipment: value})}
                >
                  <SelectTrigger className="border-gray-300 rounded-lg">
                    <SelectInput placeholder="Select equipment" />
                    <SelectIcon>
                      <Icon as={ChevronDownIcon} />
                    </SelectIcon>
                  </SelectTrigger>
                  <SelectPortal>
                    <SelectBackdrop />
                    <SelectContent>
                      <SelectDragIndicatorWrapper>
                        <SelectDragIndicator />
                      </SelectDragIndicatorWrapper>
                      {equipmentOptions.map((equipment) => (
                        <SelectItem
                          key={equipment}
                          label={equipment}
                          value={equipment}
                        />
                      ))}
                    </SelectContent>
                  </SelectPortal>
                </Select>
              </VStack>
            </VStack>
          </ModalBody>
          <ModalFooter>
            <Button
              variant="outline"
              onPress={() => setShowCreateExerciseModal(false)}
              className="mr-3 border-gray-300 rounded-lg"
            >
              <ButtonText className="text-gray-700">Cancel</ButtonText>
            </Button>
            <Button
              onPress={createExercise}
              disabled={!newExercise.name || !newExercise.muscleGroup || creatingExercise}
              className="bg-secondary-500 rounded-lg"
            >
              {creatingExercise ? <Spinner color="$white" /> : <ButtonText className="text-white">Create Exercise</ButtonText>}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Box>
  );
}