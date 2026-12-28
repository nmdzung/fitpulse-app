import { useEffect, useMemo, useState } from 'react';
import type { AppDataState, DailyCheckIn, FeedbackRating, UserProfile, WorkoutPlan, WorkoutSessionLog } from './types';
import { WORKOUT_PLANS } from './data/workouts';
import { clearAppData, exportBackupFile, getLocalDateStr, loadAppData, saveAppData } from './services/storage';
import { buildRuleBasedRecommendation, generateAIRecommendation } from './services/adaptive';
import { BottomNav, type TabKey } from './components/BottomNav';
import { HealthCheckInModal } from './components/HealthCheckInModal';
import { SettingsModal } from './components/SettingsModal';
import { WorkoutDetailSheet } from './components/WorkoutDetailSheet';
import { HomeView } from './views/HomeView';
import { WorkoutsView } from './views/WorkoutsView';
import { ProgressView } from './views/ProgressView';
import { ActiveWorkoutView } from './views/ActiveWorkoutView';
import { WorkoutCompleteView } from './views/WorkoutCompleteView';

export function App() {
  const [data, setData] = useState<AppDataState>(() => loadAppData());
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [selectedWorkout, setSelectedWorkout] = useState<WorkoutPlan | null>(null);
  const [activeWorkout, setActiveWorkout] = useState<WorkoutPlan | null>(null);
  const [completedLog, setCompletedLog] = useState<WorkoutSessionLog | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveAppData(data);
  }, [data]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const todayStr = getLocalDateStr();
  const todayCheckIn = useMemo(
    () => data.checkIns.find((c) => c.date === todayStr) ?? null,
    [data.checkIns, todayStr]
  );

  const recommendation = useMemo(() => {
    if (
      data.lastRecommendation &&
      data.lastRecommendation.generatedAt.startsWith(todayStr)
    ) {
      return data.lastRecommendation;
    }
    return buildRuleBasedRecommendation(data.profile, todayCheckIn, data.history);
  }, [data.lastRecommendation, data.profile, todayCheckIn, data.history, todayStr]);

  const handleSaveCheckIn = async (checkIn: DailyCheckIn) => {
    const nextCheckIns = [
      checkIn,
      ...data.checkIns.filter((c) => c.date !== checkIn.date),
    ];
    const rec = await generateAIRecommendation(data.profile, checkIn, data.history);
    setData((prev) => ({
      ...prev,
      checkIns: nextCheckIns,
      lastRecommendation: rec,
    }));
    setShowCheckIn(false);
    notify(
      rec.source === 'ai'
        ? 'AI đã cập nhật lịch tập hôm nay!'
        : 'Đã cập nhật lịch tập theo sức khỏe hôm nay!'
    );
  };

  const handleUpdateProfile = (nextProfile: UserProfile) => {
    setData((prev) => ({ ...prev, profile: nextProfile }));
  };

  const handleImportData = (imported: AppDataState) => {
    setData(imported);
    saveAppData(imported);
  };

  const handleResetData = () => {
    const fresh = clearAppData();
    setData(fresh);
  };

  const handleStartWorkout = (w: WorkoutPlan) => {
    setSelectedWorkout(null);
    setActiveWorkout(w);
  };

  const handleFinishWorkout = (
    durationSec: number,
    completedExercises: number,
    totalExercises: number
  ) => {
    if (!activeWorkout) return;
    const newLog: WorkoutSessionLog = {
      id: `log-${Date.now()}`,
      date: getLocalDateStr(),
      workoutId: activeWorkout.id,
      workoutTitle: activeWorkout.title,
      category: activeWorkout.category,
      durationSec,
      estimatedKcal: activeWorkout.estimatedKcal,
      completedExercises,
      totalExercises,
      targetMuscles: activeWorkout.targetMuscles,
      feedback: 'just_right',
      completedAt: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      history: [newLog, ...prev.history],
    }));
    setActiveWorkout(null);
    setCompletedLog(newLog);
  };

  const handleSubmitFeedback = (rating: FeedbackRating) => {
    if (!completedLog) return;
    const updatedLog = { ...completedLog, feedback: rating };
    setCompletedLog(updatedLog);
    setData((prev) => ({
      ...prev,
      history: prev.history.map((h) => (h.id === updatedLog.id ? updatedLog : h)),
    }));
    notify('Đã lưu cảm nhận để điều chỉnh buổi tới');
  };

  const handleExportQuick = () => {
    exportBackupFile(data);
    notify('Đã xuất file backup dữ liệu (.json)');
  };

  return (
    <div className="app-viewport">
      <div className="app-shell">
        {toast && <div className="toast">{toast}</div>}

        {activeTab === 'home' && (
          <HomeView
            profile={data.profile}
            todayCheckIn={todayCheckIn}
            recommendation={recommendation}
            history={data.history}
            routineWorkouts={WORKOUT_PLANS}
            onOpenCheckIn={() => setShowCheckIn(true)}
            onOpenSettings={() => setShowSettings(true)}
            onSelectWorkout={(w) => setSelectedWorkout(w)}
            onQuickStart={handleStartWorkout}
            onGoToWorkouts={() => setActiveTab('workouts')}
          />
        )}

        {activeTab === 'workouts' && (
          <WorkoutsView
            recommended={recommendation.workout}
            workouts={WORKOUT_PLANS}
            onSelectWorkout={(w) => setSelectedWorkout(w)}
            onStartWorkout={handleStartWorkout}
            onOpenSettings={() => setShowSettings(true)}
          />
        )}

        {activeTab === 'stats' && (
          <ProgressView
            profile={data.profile}
            history={data.history}
            checkIns={data.checkIns}
            onExportBackup={handleExportQuick}
          />
        )}

        {!activeWorkout && !completedLog && (
          <BottomNav active={activeTab} onChange={setActiveTab} />
        )}

        {selectedWorkout && (
          <WorkoutDetailSheet
            workout={selectedWorkout}
            adaptiveExplanation={
              selectedWorkout.id === recommendation.workout.id
                ? recommendation.explanation
                : undefined
            }
            adaptiveAdjustments={
              selectedWorkout.id === recommendation.workout.id
                ? recommendation.adjustments
                : undefined
            }
            onClose={() => setSelectedWorkout(null)}
            onStart={handleStartWorkout}
          />
        )}

        {showCheckIn && (
          <HealthCheckInModal
            initial={todayCheckIn}
            hasAiKey={Boolean(data.profile.geminiApiKey?.trim())}
            onClose={() => setShowCheckIn(false)}
            onSave={handleSaveCheckIn}
          />
        )}

        {showSettings && (
          <SettingsModal
            data={data}
            onClose={() => setShowSettings(false)}
            onUpdateProfile={handleUpdateProfile}
            onImportData={handleImportData}
            onResetData={handleResetData}
            onNotify={notify}
          />
        )}

        {activeWorkout && (
          <ActiveWorkoutView
            workout={activeWorkout}
            profile={data.profile}
            onCancel={() => setActiveWorkout(null)}
            onFinish={handleFinishWorkout}
            onNotify={notify}
          />
        )}

        {completedLog && (
          <WorkoutCompleteView
            log={completedLog}
            onSubmitFeedback={handleSubmitFeedback}
            onDone={() => {
              setCompletedLog(null);
              setActiveTab('home');
            }}
          />
        )}
      </div>
    </div>
  );
}

export default App;
