import type { AppDataState, BackupPayload, DailyCheckIn, UserProfile, WorkoutSessionLog } from '../types';

const STORAGE_KEY = 'fitpulse_app_data_v1';
export const CURRENT_VERSION = 1;

export const getLocalDateStr = (d: Date = new Date()): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const daysAgoStr = (n: number): string => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return getLocalDateStr(d);
};

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Minh Anh',
  goal: 'maintenance',
  level: 'beginner',
  equipment: ['bodyweight', 'mat'],
  dailyGoalMinutes: 30,
  dailyGoalKcal: 300,
  weeklyWorkoutGoal: 5,
  geminiApiKey: '',
  soundEnabled: true,
  ttsEnabled: true,
  vibrateEnabled: true,
  defaultRestSeconds: 35,
};

const createSeedData = (): AppDataState => {
  const history: WorkoutSessionLog[] = [
    {
      id: 'seed-log-1',
      date: daysAgoStr(4),
      workoutId: 'morning-stretch',
      workoutTitle: 'Giãn cơ buổi sáng',
      category: 'mobility',
      durationSec: 720,
      estimatedKcal: 65,
      completedExercises: 4,
      totalExercises: 4,
      targetMuscles: ['back', 'shoulders', 'legs'],
      feedback: 'just_right',
      completedAt: new Date(Date.now() - 4 * 86400000).toISOString(),
    },
    {
      id: 'seed-log-2',
      date: daysAgoStr(2),
      workoutId: 'cardio-burn',
      workoutTitle: 'Cardio đốt mỡ nhanh',
      category: 'cardio',
      durationSec: 1200,
      estimatedKcal: 240,
      completedExercises: 4,
      totalExercises: 4,
      targetMuscles: ['fullbody', 'legs', 'core'],
      feedback: 'just_right',
      completedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    },
    {
      id: 'seed-log-3',
      date: daysAgoStr(1),
      workoutId: 'upper-body-home',
      workoutTitle: 'Thân trên tại nhà',
      category: 'strength',
      durationSec: 1320,
      estimatedKcal: 175,
      completedExercises: 4,
      totalExercises: 4,
      targetMuscles: ['chest', 'shoulders', 'arms', 'back'],
      feedback: 'just_right',
      completedAt: new Date(Date.now() - 1 * 86400000).toISOString(),
    },
  ];

  const checkIns: DailyCheckIn[] = [
    {
      id: 'seed-ci-1',
      date: daysAgoStr(1),
      energy: 4,
      sleepHours: 7.5,
      sleepQuality: 4,
      soreMuscles: ['legs'],
      symptoms: ['none'],
      availableMinutes: 30,
      createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
    },
  ];

  return {
    version: CURRENT_VERSION,
    profile: DEFAULT_PROFILE,
    checkIns,
    history,
    completedRoutineIds: {},
  };
};

export const loadAppData = (): AppDataState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedData();
      saveAppData(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<AppDataState>;
    return {
      version: CURRENT_VERSION,
      profile: { ...DEFAULT_PROFILE, ...(parsed.profile ?? {}) },
      checkIns: Array.isArray(parsed.checkIns) ? parsed.checkIns : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
      completedRoutineIds:
        parsed.completedRoutineIds && typeof parsed.completedRoutineIds === 'object'
          ? parsed.completedRoutineIds
          : {},
      lastRecommendation: parsed.lastRecommendation,
    };
  } catch {
    return createSeedData();
  }
};

export const saveAppData = (state: AppDataState): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Could not save FitPulse data:', err);
  }
};

export const exportBackupFile = (state: AppDataState): void => {
  const payload: BackupPayload = {
    app: 'FitPulse',
    version: CURRENT_VERSION,
    exportedAt: new Date().toISOString(),
    data: state,
  };
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStamp = getLocalDateStr();
  a.href = url;
  a.download = `fitpulse-backup-${dateStamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const parseBackupFile = async (file: File): Promise<AppDataState> => {
  const text = await file.text();
  const parsed = JSON.parse(text);
  const data: Partial<AppDataState> =
    parsed && parsed.app === 'FitPulse' && parsed.data ? parsed.data : parsed;

  if (!data || typeof data !== 'object' || !data.profile) {
    throw new Error('File backup không đúng định dạng FitPulse.');
  }

  return {
    version: CURRENT_VERSION,
    profile: { ...DEFAULT_PROFILE, ...data.profile },
    checkIns: Array.isArray(data.checkIns) ? data.checkIns : [],
    history: Array.isArray(data.history) ? data.history : [],
    completedRoutineIds:
      data.completedRoutineIds && typeof data.completedRoutineIds === 'object'
        ? data.completedRoutineIds
        : {},
    lastRecommendation: data.lastRecommendation,
  };
};

export const clearAppData = (): AppDataState => {
  const fresh: AppDataState = {
    version: CURRENT_VERSION,
    profile: { ...DEFAULT_PROFILE },
    checkIns: [],
    history: [],
    completedRoutineIds: {},
  };
  saveAppData(fresh);
  return fresh;
};
