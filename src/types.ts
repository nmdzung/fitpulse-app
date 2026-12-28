export type MuscleGroup = 'legs' | 'core' | 'chest' | 'back' | 'arms' | 'shoulders' | 'fullbody';
export type WorkoutCategory = 'strength' | 'cardio' | 'mobility' | 'core';
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';
export type Equipment = 'bodyweight' | 'dumbbell' | 'band' | 'mat';
export type ExerciseMode = 'time' | 'reps';
export type FeedbackRating = 'too_easy' | 'just_right' | 'too_hard';

export type Symptom =
  | 'fever'
  | 'dizzy'
  | 'cold'
  | 'joint_pain'
  | 'headache'
  | 'none';

export interface UserProfile {
  name: string;
  goal: 'fat_loss' | 'muscle_gain' | 'flexibility' | 'maintenance';
  level: DifficultyLevel;
  equipment: Equipment[];
  dailyGoalMinutes: number;
  dailyGoalKcal: number;
  weeklyWorkoutGoal: number;
  geminiApiKey: string;
  soundEnabled: boolean;
  ttsEnabled: boolean;
  vibrateEnabled: boolean;
  defaultRestSeconds: number;
}

export interface DailyCheckIn {
  id: string;
  date: string; // YYYY-MM-DD
  energy: number; // 1-5
  sleepHours: number;
  sleepQuality: number; // 1-5
  soreMuscles: MuscleGroup[];
  symptoms: Symptom[];
  availableMinutes: number; // 15 | 30 | 45 | 60
  note?: string;
  createdAt: string;
}

export interface Exercise {
  id: string;
  nameVi: string;
  nameEn: string;
  mode: ExerciseMode;
  durationSec?: number; // for time-based
  sets?: number; // for reps-based
  reps?: number; // for reps-based
  restSec: number;
  muscleGroups: MuscleGroup[];
  equipment: Equipment[];
  difficulty: DifficultyLevel;
  caloriesPerSet: number;
  image: string;
  youtubeUrl: string;
  youtubeId?: string;
  steps: string[];
  tips: string[];
  commonMistakes: string[];
  alternatives: string[]; // exercise IDs
}

export interface WorkoutPlan {
  id: string;
  title: string;
  subtitle: string;
  category: WorkoutCategory;
  durationMin: number;
  estimatedKcal: number;
  difficulty: DifficultyLevel;
  image: string;
  targetMuscles: MuscleGroup[];
  requiredEquipment: Equipment[];
  exerciseIds: string[];
  isAdaptive?: boolean;
  adaptiveReason?: string;
  intensityTag?: string;
  source?: 'rule' | 'ai';
}

export interface WorkoutSessionLog {
  id: string;
  date: string; // YYYY-MM-DD
  workoutId: string;
  workoutTitle: string;
  category: WorkoutCategory;
  durationSec: number;
  estimatedKcal: number;
  completedExercises: number;
  totalExercises: number;
  targetMuscles: MuscleGroup[];
  feedback?: FeedbackRating;
  completedAt: string;
}

export interface AdaptiveRecommendation {
  workout: WorkoutPlan;
  headline: string;
  explanation: string;
  source: 'rule' | 'ai';
  adjustments: string[];
  shouldRest: boolean;
  generatedAt: string;
}

export interface AppDataState {
  version: number;
  profile: UserProfile;
  checkIns: DailyCheckIn[];
  history: WorkoutSessionLog[];
  completedRoutineIds: Record<string, string[]>; // date -> workoutId[]
  lastRecommendation?: AdaptiveRecommendation;
}

export interface BackupPayload {
  app: 'FitPulse';
  version: number;
  exportedAt: string;
  data: AppDataState;
}
