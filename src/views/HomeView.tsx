import React from 'react';
import { Check, Settings, Sparkles, ChevronRight, Flame, HeartPulse } from 'lucide-react';
import type { AdaptiveRecommendation, DailyCheckIn, UserProfile, WorkoutPlan, WorkoutSessionLog } from '../types';
import { ActivityRings } from '../components/ActivityRings';
import { getLocalDateStr } from '../services/storage';
import { MUSCLE_LABELS } from '../data/workouts';

interface HomeViewProps {
  profile: UserProfile;
  todayCheckIn: DailyCheckIn | null;
  recommendation: AdaptiveRecommendation;
  history: WorkoutSessionLog[];
  routineWorkouts: WorkoutPlan[];
  onOpenCheckIn: () => void;
  onOpenSettings: () => void;
  onSelectWorkout: (w: WorkoutPlan) => void;
  onQuickStart: (w: WorkoutPlan) => void;
  onGoToWorkouts: () => void;
}

const getGreeting = (): string => {
  const h = new Date().getHours();
  if (h < 12) return 'Chào buổi sáng';
  if (h < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
};

export const HomeView: React.FC<HomeViewProps> = ({
  profile,
  todayCheckIn,
  recommendation,
  history,
  routineWorkouts,
  onOpenCheckIn,
  onOpenSettings,
  onSelectWorkout,
  onQuickStart,
  onGoToWorkouts,
}) => {
  const todayStr = getLocalDateStr();
  const todayLogs = history.filter((l) => l.date === todayStr);
  const todayKcal = todayLogs.reduce((s, l) => s + l.estimatedKcal, 0);
  const todayMinutes = Math.round(todayLogs.reduce((s, l) => s + l.durationSec, 0) / 60);
  const completedWorkoutIds = new Set(todayLogs.map((l) => l.workoutId));

  const initialLetter = (profile.name || 'B').trim().charAt(0).toUpperCase();

  return (
    <div className="view-scroll">
      <div className="top-bar">
        <button type="button" className="avatar-btn" onClick={onOpenSettings} title="Cài đặt & Sao lưu">
          {initialLetter}
        </button>
        <div className="icon-btn-group">
          <button
            id="open-checkin-top"
            type="button"
            className="icon-btn"
            onClick={onOpenCheckIn}
            title="Hỏi thăm sức khỏe"
            aria-label="Hỏi thăm sức khỏe"
          >
            <HeartPulse size={18} color={todayCheckIn ? '#22C55E' : '#FF6B4A'} />
          </button>
          <button
            id="open-settings-btn"
            type="button"
            className="icon-btn"
            onClick={onOpenSettings}
            title="Cài đặt & Backup"
            aria-label="Cài đặt"
          >
            <Settings size={18} />
          </button>
        </div>
      </div>

      <h1 className="page-title">
        {getGreeting()}, {profile.name || 'bạn'}
      </h1>

      {/* Activity Rings Card */}
      <div className="card summary-card">
        <div className="rings-wrap">
          <ActivityRings
            kcalPct={todayKcal / Math.max(1, profile.dailyGoalKcal)}
            minutesPct={todayMinutes / Math.max(1, profile.dailyGoalMinutes)}
            workoutsPct={todayLogs.length / 2}
          />
        </div>
        <div className="summary-metrics">
          <div className="metric-row">
            <span className="metric-label">
              <span className="metric-dot" style={{ background: '#FF6B4A' }} />
              Năng lượng
            </span>
            <span className="metric-value">
              {todayKcal}
              <span className="metric-unit">/{profile.dailyGoalKcal} kcal</span>
            </span>
          </div>
          <div className="metric-row">
            <span className="metric-label">
              <span className="metric-dot" style={{ background: '#4A90FF' }} />
              Thời gian
            </span>
            <span className="metric-value">
              {todayMinutes}
              <span className="metric-unit">/{profile.dailyGoalMinutes} ph</span>
            </span>
          </div>
          <div className="metric-row">
            <span className="metric-label">
              <span className="metric-dot" style={{ background: '#22C55E' }} />
              Hoàn thành
            </span>
            <span className="metric-value">
              {todayLogs.length}
              <span className="metric-unit"> buổi</span>
            </span>
          </div>
          <div className="metric-row">
            <span className="metric-label">
              <Flame size={12} color="#F59E0B" />
              Mục tiêu tuần
            </span>
            <span className="metric-value">
              {history.filter((l) => {
                const d = (Date.now() - new Date(l.completedAt).getTime()) / 86400000;
                return d <= 7;
              }).length}
              <span className="metric-unit">/{profile.weeklyWorkoutGoal} buổi</span>
            </span>
          </div>
        </div>
      </div>

      {/* Daily Health Check-in Card */}
      <div className={`checkin-card ${todayCheckIn ? 'done' : ''}`}>
        <div className="checkin-top">
          <div style={{ flex: 1 }}>
            <span className={`checkin-badge ${todayCheckIn ? 'ok' : ''}`}>
              <Sparkles size={11} />
              {todayCheckIn
                ? recommendation.source === 'ai'
                  ? 'AI đã cá nhân hóa hôm nay'
                  : 'Đã cập nhật sức khỏe hôm nay'
                : 'Hỏi thăm sức khỏe mỗi ngày'}
            </span>
            <div className="checkin-title">
              {todayCheckIn ? recommendation.headline : 'Hôm nay cơ thể bạn thế nào?'}
            </div>
            <p className="checkin-desc">
              {todayCheckIn
                ? recommendation.explanation
                : 'Chia sẻ nhanh giấc ngủ, năng lượng và vùng cơ đang mỏi để app điều chỉnh lịch tập hôm nay cho phù hợp.'}
            </p>
          </div>
        </div>

        {todayCheckIn && (
          <div className="checkin-tags">
            <span className="soft-chip coral">Năng lượng {todayCheckIn.energy}/5</span>
            <span className="soft-chip blue">Ngủ {todayCheckIn.sleepHours}h</span>
            <span className="soft-chip green">{todayCheckIn.availableMinutes} phút</span>
            {todayCheckIn.soreMuscles.slice(0, 2).map((m) => (
              <span key={m} className="soft-chip">
                Mỏi {MUSCLE_LABELS[m]}
              </span>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <button
            id="open-checkin-btn"
            type="button"
            className={`btn-pill-sm ${todayCheckIn ? 'soft' : ''}`}
            style={{ flex: 1, justifyContent: 'center', padding: '10px 12px' }}
            onClick={onOpenCheckIn}
          >
            <HeartPulse size={14} />
            <span>{todayCheckIn ? 'Cập nhật lại' : 'Check-in ngay'}</span>
          </button>
          <button
            type="button"
            className="btn-pill-sm"
            style={{ flex: 1, justifyContent: 'center', padding: '10px 12px' }}
            onClick={() => onSelectWorkout(recommendation.workout)}
          >
            <span>Xem bài đề xuất</span>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {/* Daily Routine */}
      <div className="section-header">
        <h2 className="section-title">Lịch tập hôm nay</h2>
        <button type="button" className="text-link" onClick={onGoToWorkouts}>
          Xem tất cả
        </button>
      </div>

      <div className="routine-list">
        {/* Featured adaptive workout */}
        {(() => {
          const w = recommendation.workout;
          const isDone = completedWorkoutIds.has(w.id);
          return (
            <div
              className="routine-item featured"
              role="button"
              tabIndex={0}
              onClick={() => onSelectWorkout(w)}
            >
              <img src={w.image} alt={w.title} className="routine-thumb" />
              <div className="routine-info">
                <div className="routine-name">{w.title}</div>
                <div className="routine-meta">
                  {w.durationMin} ph · {w.estimatedKcal} kcal ·{' '}
                  <span style={{ color: 'var(--coral)', fontWeight: 600 }}>
                    {w.intensityTag ?? 'Đề xuất'}
                  </span>
                </div>
              </div>
              {isDone ? (
                <span className="check-circle" aria-label="Đã hoàn thành">
                  <Check size={14} strokeWidth={3} />
                </span>
              ) : (
                <button
                  type="button"
                  className="btn-pill-sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onQuickStart(w);
                  }}
                >
                  Tập ngay
                </button>
              )}
            </div>
          );
        })()}

        {/* Additional routines */}
        {routineWorkouts.slice(0, 2).map((w) => {
          const isDone = completedWorkoutIds.has(w.id);
          return (
            <div
              key={w.id}
              className="routine-item"
              role="button"
              tabIndex={0}
              onClick={() => onSelectWorkout(w)}
            >
              <img src={w.image} alt={w.title} className="routine-thumb" />
              <div className="routine-info">
                <div className="routine-name">{w.title}</div>
                <div className="routine-meta">
                  {w.durationMin} ph · {w.estimatedKcal} kcal
                </div>
              </div>
              {isDone ? (
                <span className="check-circle" aria-label="Đã hoàn thành">
                  <Check size={14} strokeWidth={3} />
                </span>
              ) : (
                <span className="check-circle empty">
                  <ChevronRight size={15} />
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
