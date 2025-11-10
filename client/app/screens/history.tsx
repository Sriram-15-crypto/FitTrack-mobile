import React, { useState, useEffect } from 'react';
import { Alert, ScrollView, Platform, Dimensions } from 'react-native';
import { router } from 'expo-router';
import { getItem } from '@/utils/storage';
import { Box } from '@/components/ui/box';
import { Spinner } from '@/components/ui/spinner';
import { Text } from '@/components/ui/text';
import { HStack } from '@/components/ui/hstack';
import { VStack } from '@/components/ui/vstack';
import { Button, ButtonText } from '@/components/ui/button';
import { Input, InputField } from '@/components/ui/input';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ChevronLeftIcon, Icon, ArrowRightIcon, ThreeDotsIcon, StarIcon, CheckIcon } from '@/components/ui/icon';
import { Modal, ModalBackdrop, ModalBody, ModalContent, ModalFooter, ModalHeader } from '@/components/ui/modal';

interface Exercise {
  _id: string;
  name: string;
}

interface ExerciseSet {
  reps?: number;
  weight?: number;
  completed?: boolean;
}

interface SessionExercise {
  exercise: string;
  sets: ExerciseSet[];
}

interface WorkoutTemplate {
  _id: string;
  name: string;
}

interface Session {
  _id: string;
  startedAt: string;
  status: 'completed' | 'active' | 'cancelled';
  workoutTemplate?: WorkoutTemplate;
  exercises: SessionExercise[];
  notes?: string;
  duration?: number;
}

interface TrainingVolumeData {
  date: string;
  totalVolume: number;
}

interface PersonalBestData {
  exerciseName: string;
  maxWeight: number;
  exerciseId?: string;
  exercise?: string | { name: string };
}

interface Filters {
  startDate: string;
  endDate: string;
  status: string;
  searchQuery: string;
}

const BACKEND_URL = Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';
const screenWidth = Dimensions.get('window').width;

export default function HistoryScreen() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [filteredSessions, setFilteredSessions] = useState<Session[]>([]);
  const [trainingVolume, setTrainingVolume] = useState<TrainingVolumeData[]>([]);
  const [personalBest, setPersonalBest] = useState<PersonalBestData[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<Filters>({
    startDate: '',
    endDate: '',
    status: '',
    searchQuery: ''
  });
  const [dateRangeSummary, setDateRangeSummary] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [sessions, filters]);

  const loadData = async () => {
    try {
      await Promise.all([
        loadHistory(),
        loadExercises(),
        loadMetrics()
      ]);
    } catch (error) {
      console.error(" Load data error:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async () => {
    try {
      const token = await getItem("token");
      if (!token) {
        Alert.alert("Error", "Please log in again.");
        router.back();
        return;
      }

      const response = await fetch(`${BACKEND_URL}/api/sessions?limit=100`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const sessionsData: Session[] = await response.json();
        console.log("🔹 Sessions loaded:", sessionsData.length);
        setSessions(sessionsData);
      } else {
        const errorData = await response.json();
        Alert.alert("Error", errorData.message || "Failed to load history");
      }
    } catch (error) {
      console.error(" Load history error:", error);
      Alert.alert("Error", "Failed to load workout history");
    }
  };

  const loadExercises = async () => {
    try {
      const token = await getItem("token");
      if (!token) return;

      const response = await fetch(`${BACKEND_URL}/api/exercises`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const exercisesData: Exercise[] = await response.json();
        console.log("🔹 Exercises loaded:", exercisesData.length);
        setExercises(exercisesData);
      }
    } catch (error) {
      console.error("Load exercises error:", error);
    }
  };

  const loadMetrics = async () => {
    try {
      const token = await getItem("token");
      if (!token) return;

      const volumeResponse = await fetch(`${BACKEND_URL}/api/sessions/metrics/volume`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const pbResponse = await fetch(`${BACKEND_URL}/api/sessions/metrics/pb`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (volumeResponse.ok) {
        const volumeData: TrainingVolumeData[] = await volumeResponse.json();
        console.log("🔹 Volume data received:", volumeData);
        setTrainingVolume(volumeData);
      } else {
        console.log(" Volume response not ok");
      }

      if (pbResponse.ok) {
        const pbData: PersonalBestData[] = await pbResponse.json();
        console.log("🔹 PB data received:", pbData);
        setPersonalBest(pbData);
      } else {
        console.log("PB response not ok");
      }
    } catch (error) {
      console.error(" Load metrics error:", error);
    }
  };

  const applyFilters = () => {
    let filtered = [...sessions];

    if (filters.startDate) {
      filtered = filtered.filter(session => 
        new Date(session.startedAt) >= new Date(filters.startDate)
      );
    }

    if (filters.endDate) {
      filtered = filtered.filter(session => 
        new Date(session.startedAt) <= new Date(filters.endDate + 'T23:59:59')
      );
    }

    if (filters.status) {
      filtered = filtered.filter(session => session.status === filters.status);
    }

    if (filters.searchQuery) {
      const query = filters.searchQuery.toLowerCase();
      filtered = filtered.filter(session => {
        const workoutName = session.workoutTemplate?.name?.toLowerCase() || 'custom workout';
        const exerciseNames = getExerciseNames(session).join(' ').toLowerCase();
        
        return workoutName.includes(query) || exerciseNames.includes(query);
      });
    }

    setFilteredSessions(filtered);
    updateDateRangeSummary();
  };

  const updateDateRangeSummary = () => {
    if (!filters.startDate && !filters.endDate) {
      setDateRangeSummary('');
      return;
    }

    let summary = '';
    if (filters.startDate && filters.endDate) {
      summary = `${filters.startDate} to ${filters.endDate}`;
    } else if (filters.startDate) {
      summary = `From ${filters.startDate}`;
    } else if (filters.endDate) {
      summary = `Until ${filters.endDate}`;
    }

    setDateRangeSummary(summary);
  };

  const clearFilters = () => {
    setFilters({
      startDate: '',
      endDate: '',
      status: '',
      searchQuery: ''
    });
    setDateRangeSummary('');
  };

  const quickDateRange = (days: number) => {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    setFilters({
      ...filters,
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0]
    });
  };

  const getExerciseName = (exerciseId: string): string => {
    if (!exerciseId) return 'Unknown Exercise';
    const exercise = exercises.find(ex => ex._id === exerciseId);
    return exercise ? exercise.name : 'Unknown Exercise';
  };

  const calculateSessionVolume = (session: Session): number => {
    if (!session.exercises) return 0;
    let totalVolume = 0;
    
    session.exercises.forEach(exercise => {
      exercise.sets.forEach(set => {
        totalVolume += (set.reps || 0) * (set.weight || 0);
      });
    });
    
    return totalVolume;
  };

  const getExerciseCount = (session: Session): number => {
    return session.exercises?.length || 0;
  };

  const getCompletedSets = (session: Session): number => {
    if (!session.exercises) return 0;
    let completedSets = 0;
    
    session.exercises.forEach(exercise => {
      completedSets += exercise.sets?.filter(set => set.completed).length || 0;
    });
    
    return completedSets;
  };

  const getTotalSets = (session: Session): number => {
    if (!session.exercises) return 0;
    let totalSets = 0;
    
    session.exercises.forEach(exercise => {
      totalSets += exercise.sets?.length || 0;
    });
    
    return totalSets;
  };

  const getExerciseNames = (session: Session): string[] => {
    if (!session.exercises || session.exercises.length === 0) return [];
    return session.exercises.map(exercise => getExerciseName(exercise.exercise));
  };

  const getTotalVolumeInRange = (): number => {
    return filteredSessions.reduce((total, session) => total + calculateSessionVolume(session), 0);
  };

  const getSessionStats = () => {
    const completed = filteredSessions.filter(s => s.status === 'completed').length;
    const active = filteredSessions.filter(s => s.status === 'active').length;
    const totalVolume = getTotalVolumeInRange();
    
    return { completed, active, totalVolume };
  };

  const formatVolumeData = () => {
    console.log("🔹 Formatting volume data:", trainingVolume);
    
    // proper volume data from backend
    if (trainingVolume && Array.isArray(trainingVolume) && trainingVolume.length > 0) {
      const validData = trainingVolume.filter(item => 
        item && item.date && typeof item.totalVolume === 'number'
      );
      
      if (validData.length > 0) {
        const sortedData = [...validData].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        
        const labels = sortedData.slice(-7).map(item => {
          const date = new Date(item.date);
          return `${date.getMonth() + 1}/${date.getDate()}`;
        });
        
        const data = sortedData.slice(-7).map(item => item.totalVolume);
        
        console.log("🔹 Using backend volume data:", { labels, data });
        return { labels, data };
      }
    }

    // Generating the  volume data from sessions
    console.log("🔹 Generating volume data from sessions");
    const last7Days: TrainingVolumeData[] = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateString = date.toISOString().split('T')[0];
      
      const daySessions = sessions.filter(session => {
        const sessionDate = new Date(session.startedAt).toISOString().split('T')[0];
        return sessionDate === dateString;
      });
      
      const dayVolume = daySessions.reduce((total, session) => {
        return total + calculateSessionVolume(session);
      }, 0);
      
      last7Days.push({
        date: dateString,
        totalVolume: dayVolume
      });
    }

    const labels = last7Days.map(item => {
      const date = new Date(item.date);
      return `${date.getMonth() + 1}/${date.getDate()}`;
    });
    
    const data = last7Days.map(item => item.totalVolume);

    console.log("🔹 Generated volume data:", { labels, data });
    return { labels, data };
  };

  const formatPersonalBestData = (): PersonalBestData[] => {
    console.log("🔹 Formatting PB data:", personalBest);
    
    //PB data with proper format form backend
    if (personalBest && Array.isArray(personalBest) && personalBest.length > 0) {
      const validPB = personalBest.filter(pb => 
        pb && (pb.exerciseName || pb.exerciseId || pb.exercise) && typeof pb.maxWeight === 'number'
      );
      
      if (validPB.length > 0) {
        const pbWithNames = validPB.map(pb => {
          let exerciseName = pb.exerciseName;
          
          if (!exerciseName && pb.exerciseId) {
            exerciseName = getExerciseName(pb.exerciseId);
          } else if (!exerciseName && pb.exercise) {
            // If exercise is an object with name
            if (typeof pb.exercise === 'object' && pb.exercise.name) {
              exerciseName = pb.exercise.name;
            } else if (typeof pb.exercise === 'string') {
              // If exercise is just an ID string
              exerciseName = getExerciseName(pb.exercise);
            }
          }
          
          return {
            exerciseName: exerciseName || 'Unknown Exercise',
            maxWeight: pb.maxWeight
          };
        }).filter(pb => pb.maxWeight > 0); 
        
        const sortedPB = pbWithNames.sort((a, b) => b.maxWeight - a.maxWeight).slice(0, 10);
        
        console.log("🔹 Using backend PB data:", sortedPB);
        return sortedPB;
      }
    }

    console.log("🔹 Generating PB data from sessions");
    const pbMap: Record<string, PersonalBestData> = {};
    
    sessions.forEach(session => {
      session.exercises?.forEach(exercise => {
        const exerciseId = exercise.exercise;
        const exerciseName = getExerciseName(exerciseId);
        
        exercise.sets?.forEach(set => {
          const weight = set.weight || 0;
          if (weight > 0) {
            if (!pbMap[exerciseId] || weight > pbMap[exerciseId].maxWeight) {
              pbMap[exerciseId] = {
                exerciseName,
                maxWeight: weight
              };
            }
          }
        });
      });
    });

    const pbData = Object.values(pbMap)
      .sort((a, b) => b.maxWeight - a.maxWeight)
      .slice(0, 10);

    console.log("🔹 Generated PB data:", pbData);
    
    if (pbData.length === 0) {
      return [];
    }

    return pbData;
  };

  const BarChart = ({ data, height = 200 }: { data: PersonalBestData[], height?: number }) => {
    if (!data || data.length === 0) {
      return (
        <Box className="h-32 justify-center items-center">
          <Text className="text-gray-500 text-center">
            No personal best data available.{'\n'}Complete workouts with weights to see your progress.
          </Text>
        </Box>
      );
    }

    const maxWeight = Math.max(...data.map(item => item.maxWeight), 1);
    const chartHeight = height - 60;
    
    return (
      <Box className="border border-gray-200 rounded-lg p-4 bg-white">
        <VStack className="space-y-3">
          {data.map((item, index) => (
            <VStack key={index} className="space-y-1">
              <HStack className="justify-between">
                <Text className="text-gray-700 text-sm font-medium flex-1" numberOfLines={1}>
                  {item.exerciseName}
                </Text>
                <Text className="text-gray-600 text-sm font-bold">
                  {item.maxWeight} lbs
                </Text>
              </HStack>
              <Box className="h-4 bg-gray-200 rounded-full overflow-hidden">
                <Box 
                  className="h-full bg-amber-500 rounded-full" 
                  style={{ width: `${(item.maxWeight / maxWeight) * 100}%` }}
                />
              </Box>
            </VStack>
          ))}
        </VStack>
      </Box>
    );
  };

  const LineChart = ({ data, labels, height = 200 }: { data: number[], labels: string[], height?: number }) => {
    if (!data || data.length === 0 || !labels || labels.length === 0) {
      return (
        <Box className="h-32 justify-center items-center">
          <Text className="text-gray-500 text-center">
            No volume data available.{'\n'}Complete workouts to see your training volume.
          </Text>
        </Box>
      );
    }

    const maxValue = Math.max(...data, 1);
    const chartHeight = height - 40;
    
    return (
 <Box className="border border-gray-200 rounded-lg p-4 bg-white">
      <Box style={{ height: chartHeight }} className="justify-center">
        <Box className="flex-row items-end justify-between" style={{ height: chartHeight - 30 }}>
          {data.map((value, index) => {
            const marginBottomValue = (value / maxValue) * (chartHeight - 30);
            
            return (
              <VStack key={index} className="items-center flex-1" style={{ height: '100%' }}>
                <Box 
                  className="w-3 h-3 bg-primary-500 rounded-full border-2 border-white"
                  style={{ 
                    marginBottom: marginBottomValue,
                    transform: [{ translateY: -marginBottomValue }]
                  }}
                />
                <Text className="text-xs text-gray-600 mt-1">{value}</Text>
              </VStack>
            );
          })}
        </Box>
      </Box>
      <HStack className="justify-between mt-2">
        {labels.map((label, index) => (
          <Text key={index} className="text-xs text-gray-500 flex-1 text-center">{label}</Text>
        ))}
      </HStack>
    </Box>
    );
  };

  if (loading) {
    return (
      <Box className="flex-1 justify-center items-center bg-background-50">
        <Spinner size="large" />
        <Text className="mt-2 text-gray-600">Loading history...</Text>
      </Box>
    );
  }

  const volumeChartData = formatVolumeData();
  const personalBestData = formatPersonalBestData();
  const sessionStats = getSessionStats();

  return (
    <Box className="flex-1 bg-background-50">
      <Box className="bg-primary-500 p-4">
        <HStack className="">
         
          <VStack className="items-center">
            <Text className="text-white font-bold text-lg">Workout History</Text>
            <Text className="text-primary-100 text-sm">{filteredSessions.length} sessions</Text>
          </VStack>
          <Button variant="link" onPress={() => setShowFilters(true)} className="p-0">
            <Icon as={ArrowRightIcon} size="lg" color="$white" />
          </Button>
        </HStack>

        {dateRangeSummary && (
          <HStack className="justify-center mt-2">
            <Badge className="bg-white">
              <BadgeText className="text-primary-700 text-xs">
                <Icon as={CheckIcon} size="xs" className="mr-1" />
                {dateRangeSummary}
              </BadgeText>
            </Badge>
          </HStack>
        )}
      </Box>

      {(filters.startDate || filters.endDate) && (
        <Box className="bg-white border-b border-gray-200 p-3">
          <HStack className="justify-between">
            <VStack className="items-center">
              <Text className="text-lg font-bold text-primary-600">{sessionStats.completed}</Text>
              <Text className="text-gray-500 text-xs">Completed</Text>
            </VStack>
            <VStack className="items-center">
              <Text className="text-lg font-bold text-warning-600">{sessionStats.active}</Text>
              <Text className="text-gray-500 text-xs">Active</Text>
            </VStack>
            <VStack className="items-center">
              <Text className="text-lg font-bold text-gray-700">{sessionStats.totalVolume}</Text>
              <Text className="text-gray-500 text-xs">Total Volume</Text>
            </VStack>
          </HStack>
        </Box>
      )}

      <Modal isOpen={showFilters} onClose={() => setShowFilters(false)}>
        <ModalBackdrop />
        <ModalContent className="bg-white rounded-2xl mx-4 max-h-[90%]">
          <ModalHeader>
            <Text className="text-xl font-bold text-gray-800">Filter & Search</Text>
          </ModalHeader>
          <ModalBody>
            <ScrollView>
              <VStack className="space-y-6">
                <VStack className="space-y-3">
                  <Text className="text-lg font-semibold text-gray-800">Search</Text>
                  <Input variant="outline" className="border-gray-300 rounded-lg">
                    <InputField
                      value={filters.searchQuery}
                      onChangeText={(value: string) => setFilters({...filters, searchQuery: value})}
                      placeholder="Search workouts or exercises..."
                    />
                  </Input>
                </VStack>

                <VStack className="space-y-3">
                  <Text className="text-lg font-semibold text-gray-800">Date Range</Text>
                  <HStack className="space-x-2">
                    <Button variant="outline" onPress={() => quickDateRange(7)} className="flex-1 border-gray-300 rounded-lg">
                      <ButtonText className="text-gray-700 text-xs">Last 7 Days</ButtonText>
                    </Button>
                    <Button variant="outline" onPress={() => quickDateRange(30)} className="flex-1 border-gray-300 rounded-lg">
                      <ButtonText className="text-gray-700 text-xs">Last 30 Days</ButtonText>
                    </Button>
                  </HStack>
                  <HStack className="space-x-3">
                    <VStack className="flex-1 space-y-2">
                      <Text className="text-gray-700 font-medium">Start Date</Text>
                      <Input variant="outline" className="border-gray-300 rounded">
                        <InputField
                          value={filters.startDate}
                          onChangeText={(value: string) => setFilters({...filters, startDate: value})}
                          placeholder="YYYY-MM-DD"
                        />
                      </Input>
                    </VStack>
                    <VStack className="flex-1 space-y-2">
                      <Text className="text-gray-700 font-medium">End Date</Text>
                      <Input variant="outline" className="border-gray-300 rounded">
                        <InputField
                          value={filters.endDate}
                          onChangeText={(value: string) => setFilters({...filters, endDate: value})}
                          placeholder="YYYY-MM-DD"
                        />
                      </Input>
                    </VStack>
                  </HStack>
                </VStack>

                <VStack className="space-y-3">
                  <Text className="text-lg font-semibold text-gray-800">Status</Text>
                  <HStack className="space-x-2">
                    <Button
                      variant={filters.status === 'completed' ? 'solid' : 'outline'}
                      onPress={() => setFilters({...filters, status: 'completed'})}
                      className={filters.status === 'completed' ? 'bg-success-500' : 'border-gray-300'}
                    >
                      <ButtonText className={filters.status === 'completed' ? 'text-white' : 'text-gray-700'}>
                        Completed
                      </ButtonText>
                    </Button>
                    <Button
                      variant={filters.status === 'active' ? 'solid' : 'outline'}
                      onPress={() => setFilters({...filters, status: 'active'})}
                      className={filters.status === 'active' ? 'bg-warning-500' : 'border-gray-300'}
                    >
                      <ButtonText className={filters.status === 'active' ? 'text-white' : 'text-gray-700'}>
                        Active
                      </ButtonText>
                    </Button>
                    <Button
                      variant={!filters.status ? 'solid' : 'outline'}
                      onPress={() => setFilters({...filters, status: ''})}
                      className={!filters.status ? 'bg-primary-500' : 'border-gray-300'}
                    >
                      <ButtonText className={!filters.status ? 'text-white' : 'text-gray-700'}>
                        All
                      </ButtonText>
                    </Button>
                  </HStack>
                </VStack>
              </VStack>
            </ScrollView>
          </ModalBody>
          <ModalFooter>
            <Button
              variant="outline"
              onPress={clearFilters}
              className="mr-3 border-gray-300 rounded-lg flex-1"
            >
              <ButtonText className="text-gray-700">Clear All</ButtonText>
            </Button>
            <Button
              onPress={() => setShowFilters(false)}
              className="bg-primary-500 rounded-lg flex-1"
            >
              <ButtonText className="text-white">Apply Filters</ButtonText>
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      <ScrollView className="flex-1 p-4">
        <VStack className="space-y-6">
          <VStack className="space-y-4">
            <Text className="text-xl font-bold text-gray-800">Progress Metrics</Text>
            
            <Card className="p-4 rounded-xl">
              <HStack className="items-center space-x-2 mb-4">
                <Icon as={ThreeDotsIcon} size="lg" color="$primary-500" />
                <Text className="text-lg font-semibold text-gray-800">
                  Training Volume {dateRangeSummary ? `(${dateRangeSummary})` : '(Last 7 Days)'}
                </Text>
              </HStack>
              <LineChart 
                data={volumeChartData.data} 
                labels={volumeChartData.labels} 
                height={200} 
              />
              <Text className="text-gray-500 text-xs text-center mt-2">
                Total weight lifted (lbs) per day
              </Text>
            </Card>

            <Card className="p-4 rounded-xl">
              <HStack className="items-center space-x-2 mb-4">
                <Icon as={StarIcon} size="lg" color="$amber-500" />
                <Text className="text-lg font-semibold text-gray-800">Personal Bests</Text>
              </HStack>
              <BarChart data={personalBestData} height={250} />
              {personalBestData.length === 0 && (
                <Text className="text-gray-500 text-xs text-center mt-2">
                  Add weights to your exercises to track personal bests
                </Text>
              )}
            </Card>
          </VStack>

          <VStack className="space-y-4">
            <HStack className="justify-between items-center">
              <Text className="text-xl font-bold text-gray-800">Session History</Text>
              {(filters.startDate || filters.endDate || filters.status || filters.searchQuery) && (
                <Badge className="bg-primary-100">
                  <BadgeText className="text-primary-700 text-xs">{filteredSessions.length} filtered</BadgeText>
                </Badge>
              )}
            </HStack>
            
            {filteredSessions.length === 0 ? (
              <Card className="p-6 rounded-xl items-center">
                <Text className="text-gray-500 text-center">No sessions found</Text>
                <Text className="text-gray-400 text-sm text-center mt-1">
                  {sessions.length === 0 ? 'Complete your first workout to see history' : 'Try adjusting your filters'}
                </Text>
                {sessions.length > 0 && (
                  <Button onPress={clearFilters} className="mt-3 bg-primary-500">
                    <ButtonText className="text-white">Clear Filters</ButtonText>
                  </Button>
                )}
              </Card>
            ) : (
              filteredSessions.map((session) => {
                const exerciseNames = getExerciseNames(session);
                const sessionVolume = calculateSessionVolume(session);
                const completedSets = getCompletedSets(session);
                const totalSets = getTotalSets(session);
                
                return (
                  <Card key={session._id} className="p-4 rounded-xl">
                    <VStack className="space-y-3">
                      <HStack className="justify-between items-start">
                        <VStack className="flex-1">
                          <Text className="font-bold text-gray-800 text-lg">
                            {session.workoutTemplate?.name || 'Custom Workout'}
                          </Text>
                          <Text className="text-gray-500 text-sm">
                            {new Date(session.startedAt).toLocaleDateString()} • 
                            {new Date(session.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </Text>
                        </VStack>
                        <Badge className={session.status === 'completed' ? 'bg-success-100' : 'bg-warning-100'}>
                          <BadgeText className={session.status === 'completed' ? 'text-success-700' : 'text-warning-700'}>
                            {session.status}
                          </BadgeText>
                        </Badge>
                      </HStack>

                      <HStack className="justify-between">
                        <VStack className="items-center">
                          <Text className="text-2xl font-bold text-primary-600">{sessionVolume}</Text>
                          <Text className="text-gray-500 text-xs">Volume</Text>
                        </VStack>
                        <VStack className="items-center">
                          <Text className="text-2xl font-bold text-gray-700">{getExerciseCount(session)}</Text>
                          <Text className="text-gray-500 text-xs">Exercises</Text>
                        </VStack>
                        <VStack className="items-center">
                          <Text className="text-2xl font-bold text-gray-700">{completedSets}/{totalSets}</Text>
                          <Text className="text-gray-500 text-xs">Sets</Text>
                        </VStack>
                        {session.duration && (
                          <VStack className="items-center">
                            <Text className="text-2xl font-bold text-gray-700">{session.duration}</Text>
                            <Text className="text-gray-500 text-xs">Mins</Text>
                          </VStack>
                        )}
                      </HStack>

                      {exerciseNames.length > 0 && (
                        <VStack className="space-y-1">
                          <Text className="text-gray-600 text-sm font-medium">Exercises:</Text>
                          <Text className="text-gray-500 text-xs">
                            {exerciseNames.slice(0, 3).join(', ')}
                            {exerciseNames.length > 3 && ` and ${exerciseNames.length - 3} more...`}
                          </Text>
                        </VStack>
                      )}

                      {session.notes && (
                        <Box className="bg-gray-50 p-2 rounded">
                          <Text className="text-gray-600 text-xs italic">"{session.notes}"</Text>
                        </Box>
                      )}
                    </VStack>
                  </Card>
                );
              })
            )}
          </VStack>
        </VStack>
      </ScrollView>
    </Box>
  );
}