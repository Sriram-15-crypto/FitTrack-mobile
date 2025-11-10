import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

interface ExerciseSet {
  setNumber: number;
  targetReps: number;
  reps: number;
  weight: number;
  notes: string;
  completed: boolean;
  completedAt?: string | null;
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
  status: 'active' | 'completed' | 'cancelled';
  workoutTemplateId?: string;
  workoutTemplate?: WorkoutTemplate;
  exercises: SessionExercise[];
  endedAt?: string;
  duration?: number;
  notes?: string;
  isOffline?: boolean;
  createdAt?: string;
  updatedAt?: string;
  syncStatus?: 'pending' | 'synced' | 'failed';
}

interface SyncQueueItem {
  action: 'CREATE_SESSION' | 'UPDATE_SESSION';
  data: Partial<Session>;
  timestamp: string;
  id: string;
}

const OFFLINE_SESSIONS_KEY = 'offline_sessions';
const OFFLINE_UPDATES_KEY = 'offline_updates';
const SYNC_QUEUE_KEY = 'sync_queue';

export const saveSessionOffline = async (session: Partial<Session>): Promise<Session> => {
  try {
    const offlineSessions = await getOfflineSessions();
    const sessionWithMetadata: Session = {
      ...session,
      _id: session._id || `offline_${Date.now()}`,
      isOffline: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      syncStatus: 'pending',
      status: session.status || 'active',
      startedAt: session.startedAt || new Date().toISOString(),
      exercises: session.exercises || []
    } as Session;
    
    offlineSessions.push(sessionWithMetadata);
    await SecureStore.setItemAsync(OFFLINE_SESSIONS_KEY, JSON.stringify(offlineSessions));
    
    await addToSyncQueue('CREATE_SESSION', sessionWithMetadata);
    
    return sessionWithMetadata;
  } catch (error) {
    console.error('Error saving session offline:', error);
    throw error;
  }
};

export const getOfflineSessions = async (): Promise<Session[]> => {
  try {
    const sessions = await SecureStore.getItemAsync(OFFLINE_SESSIONS_KEY);
    return sessions ? JSON.parse(sessions) : [];
  } catch (error) {
    console.error(' Error getting offline sessions:', error);
    return [];
  }
};

export const updateSessionOffline = async (sessionId: string, updates: Partial<Session>): Promise<Session> => {
  try {
    const offlineSessions = await getOfflineSessions();
    const sessionIndex = offlineSessions.findIndex(s => s._id === sessionId);
    
    if (sessionIndex !== -1) {
      const updatedSession: Session = {
        ...offlineSessions[sessionIndex],
        ...updates,
        updatedAt: new Date().toISOString(),
        syncStatus: 'pending'
      };
      
      offlineSessions[sessionIndex] = updatedSession;
      await SecureStore.setItemAsync(OFFLINE_SESSIONS_KEY, JSON.stringify(offlineSessions));
      
      await addToSyncQueue('UPDATE_SESSION', updatedSession);
      
      return updatedSession;
    }
    
    const pendingSession: Session = {
      _id: sessionId,
      ...updates,
      status: updates.status || 'active',
      startedAt: updates.startedAt || new Date().toISOString(),
      exercises: updates.exercises || [],
      syncStatus: 'pending',
      isOffline: true,
      updatedAt: new Date().toISOString()
    } as Session;
    
    await addToSyncQueue('UPDATE_SESSION', pendingSession);
    return pendingSession;
  } catch (error) {
    console.error('Error updating session offline:', error);
    throw error;
  }
};

export const addToSyncQueue = async (action: 'CREATE_SESSION' | 'UPDATE_SESSION', data: Partial<Session>): Promise<void> => {
  try {
    const queue = await getSyncQueue();
    const queueItem: SyncQueueItem = {
      action,
      data,
      timestamp: new Date().toISOString(),
      id: `sync_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };
    
    queue.push(queueItem);
    await SecureStore.setItemAsync(SYNC_QUEUE_KEY, JSON.stringify(queue));
  } catch (error) {
    console.error('Error adding to sync queue:', error);
  }
};

export const getSyncQueue = async (): Promise<SyncQueueItem[]> => {
  try {
    const queue = await SecureStore.getItemAsync(SYNC_QUEUE_KEY);
    return queue ? JSON.parse(queue) : [];
  } catch (error) {
    console.error('Error getting sync queue:', error);
    return [];
  }
};

export const clearSyncQueue = async (): Promise<void> => {
  try {
    await SecureStore.deleteItemAsync(SYNC_QUEUE_KEY);
  } catch (error) {
    console.error('Error clearing sync queue:', error);
  }
};

export const isOnline = async (): Promise<boolean> => {
  try {

    return true;
  } catch (error) {
    return false;
  }
};

export const mergeSessions = (onlineSessions: Session[], offlineSessions: Session[]): Session[] => {
  const merged = [...onlineSessions];
  
  offlineSessions.forEach(offlineSession => {
    const existingIndex = merged.findIndex(s => s._id === offlineSession._id);
    
    if (existingIndex !== -1) {
      const onlineSession = merged[existingIndex];
      const offlineUpdated = new Date(offlineSession.updatedAt || '');
      const onlineUpdated = new Date(onlineSession.updatedAt || '');
      
      if (offlineUpdated > onlineUpdated) {
        merged[existingIndex] = { 
          ...offlineSession, 
          isOffline: false, 
          syncStatus: 'synced' as const 
        };
      }
    } else {
      merged.push({ 
        ...offlineSession, 
        isOffline: false, 
        syncStatus: 'synced' as const 
      });
    }
  });
  
  return merged;
};

export const processSyncQueue = async (token: string): Promise<void> => {
  try {
    const queue = await getSyncQueue();
    const successfulItems: string[] = [];
    
    for (const item of queue) {
      try {
        const response = await fetch(`${getBackendUrl()}/api/sessions${item.action === 'UPDATE_SESSION' ? `/${item.data._id}` : ''}`, {
          method: item.action === 'CREATE_SESSION' ? 'POST' : 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify(item.data),
        });
        
        if (response.ok) {
          successfulItems.push(item.id);
          
          if (item.action === 'CREATE_SESSION' && item.data._id?.startsWith('offline_')) {
            const newSession = await response.json();
            await updateOfflineSessionId(item.data._id, newSession._id);
          }
        }
      } catch (error) {
        console.error(`Error syncing item ${item.id}:`, error);
      }
    }
    
    if (successfulItems.length > 0) {
      const remainingQueue = queue.filter(item => !successfulItems.includes(item.id));
      await SecureStore.setItemAsync(SYNC_QUEUE_KEY, JSON.stringify(remainingQueue));
    }
  } catch (error) {
    console.error('Error processing sync queue:', error);
  }
};

const updateOfflineSessionId = async (oldId: string, newId: string): Promise<void> => {
  try {
    const offlineSessions = await getOfflineSessions();
    const sessionIndex = offlineSessions.findIndex(s => s._id === oldId);
    
    if (sessionIndex !== -1) {
      offlineSessions[sessionIndex]._id = newId;
      offlineSessions[sessionIndex].isOffline = false;
      offlineSessions[sessionIndex].syncStatus = 'synced';
      await SecureStore.setItemAsync(OFFLINE_SESSIONS_KEY, JSON.stringify(offlineSessions));
    }
  } catch (error) {
    console.error(' Error updating offline session ID:', error);
  }
};

const getBackendUrl = (): string => {
  return Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';
};

export const cleanupOldSessions = async (daysOld: number = 30): Promise<void> => {
  try {
    const offlineSessions = await getOfflineSessions();
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);
    
    const recentSessions = offlineSessions.filter(session => {
      const sessionDate = new Date(session.createdAt || session.startedAt);
      return sessionDate > cutoffDate;
    });
    
    await SecureStore.setItemAsync(OFFLINE_SESSIONS_KEY, JSON.stringify(recentSessions));
  } catch (error) {
    console.error(' Error cleaning up old sessions:', error);
  }
};