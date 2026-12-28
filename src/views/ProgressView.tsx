import React, { useMemo, useState } from 'react';
import { Flame, Clock, HeartPulse, Download } from 'lucide-react';
import type { DailyCheckIn, UserProfile, WorkoutSessionLog } from '../types';
import { getLocalDateStr } from '../services/storage';
import { MUSCLE_LABELS } from '../data/workouts';

interface ProgressViewProps {
  profile: UserProfile;
  history: WorkoutSessionLog[];
  checkIns: DailyCheckIn[];
  onExportBackup: () => void;
}

type RangeMode = 'day' | 'week' | 'month';

const DAY_NAMES = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export const ProgressView: React.FC<ProgressViewProps> = ({
  profile,
  history,
  checkIns,
  onExportBackup,
}) => {
  const [range, setRange] = useState<RangeMode>('week');

  const chartData = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (range === 'week') {
      return Array.from({ length: 7 }).map((_, i) => {
        const d = new Date(today);
        d.setDate(today.getDate() - (6 - i));
        const ds = getLocalDateStr(d);
        const kcal = history
          .filter((h) => h.date === ds)
          .reduce((s, h) => s + h.estimatedKcal, 0);
        return {
          label: DAY_NAMES[d.getDay()],
          value: kcal,
          isToday: i === 6,
        };
      });
    }

    if (range === 'day') {
      const todayStr = getLocalDateStr(today);
      const todayLogs = history.filter((h) => h.date === todayStr);
      if (todayLogs.length === 0) {
        return [
          { label: 'Sáng', value: 0, isToday: true },
          { label: 'Trưa', value: 0, isToday: false },
          { label: 'Chiều', value: 0, isToday: false },
          { label: 'Tối', value: 0, isToday: false },
        ];
      }
      return todayLogs.map((l, idx) => ({
        label: `B${idx + 1}`,
        value: l.estimatedKcal,
        isToday: idx === todayLogs.length - 1,
      }));
    }

    // month -> 4 weeks
    return [3, 2, 1, 0].map((wOffset) => {
      const end = new Date(today);
      end.setDate(today.getDate() - wOffset * 7);
      const start = new Date(end);
      start.setDate(end.getDate() - 6);
      const kcal = history
        .filter((h) => {
          const dt = new Date(h.date + 'T00:00:00');
          return dt >= start && dt <= end;
        })
        .reduce((s, h) => s + h.estimatedKcal, 0);
      return {
        label: wOffset === 0 ? 'Tuần này' : `-${wOffset}T`,
        value: kcal,
        isToday: wOffset === 0,
      };
    });
  }, [history, range]);

  const maxVal = Math.max(100, ...chartData.map((d) => d.value));

  const recent7Days = history.filter((l) => {
    const dt = (Date.now() - new Date(l.completedAt).getTime()) / 86400000;
    return dt <= 7;
  });
  const totalKcal7 = recent7Days.reduce((s, l) => s + l.estimatedKcal, 0);
  const totalMin7 = Math.round(recent7Days.reduce((s, l) => s + l.durationSec, 0) / 60);

  return (
    <div className="view-scroll">
      <div className="top-bar" style={{ marginBottom: 8 }}>
        <h1 className="page-title" style={{ marginBottom: 0 }}>
          Tiến độ
        </h1>
        <button
          type="button"
          className="btn-pill-sm soft"
          onClick={onExportBackup}
          title="Xuất file backup dữ liệu"
        >
          <Download size={13} />
          <span>Backup</span>
        </button>
      </div>

      {/* Day / Week / Month Toggle */}
      <div className="segmented">
        {([
          ['day', 'Ngày'],
          ['week', 'Tuần'],
          ['month', 'Tháng'],
        ] as [RangeMode, string][]).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`seg-btn ${range === key ? 'active' : ''}`}
            onClick={() => setRange(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Chart Card */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>
              Buổi tập 7 ngày qua
            </div>
            <div style={{ fontSize: 28, fontWeight: 800, marginTop: 2 }}>
              {recent7Days.length}
              <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-muted)', marginLeft: 6 }}>
                / {profile.weeklyWorkoutGoal} mục tiêu
              </span>
            </div>
          </div>
          <span className="soft-chip coral">
            {recent7Days.length >= profile.weeklyWorkoutGoal ? 'Đạt mục tiêu!' : 'Đang tiến bộ'}
          </span>
        </div>

        <div className="bar-chart">
          {chartData.map((col, idx) => {
            const pct = Math.max(col.value > 0 ? 12 : 4, Math.round((col.value / maxVal) * 100));
            return (
              <div key={`${col.label}-${idx}`} className="bar-col">
                <div className="bar-track" title={`${col.value} kcal`}>
                  <div
                    className={`bar-fill ${col.isToday || col.value >= maxVal * 0.85 ? 'active' : ''}`}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span className="bar-label">{col.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Summary 2-col */}
      <div className="complete-grid">
        <div className="complete-stat">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#FF6B4A', marginBottom: 6 }}>
            <Flame size={16} />
            <span style={{ fontSize: 12, fontWeight: 700 }}>Kcal tuần này</span>
          </div>
          <div className="complete-stat-val">{totalKcal7.toLocaleString('vi-VN')}</div>
          <div className="complete-stat-lbl">kcal đã tiêu hao</div>
        </div>
        <div className="complete-stat">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#4A90FF', marginBottom: 6 }}>
            <Clock size={16} />
            <span style={{ fontSize: 12, fontWeight: 700 }}>Thời gian tập</span>
          </div>
          <div className="complete-stat-val">{totalMin7} ph</div>
          <div className="complete-stat-lbl">trong 7 ngày qua</div>
        </div>
      </div>

      {/* Recent Health Check-ins */}
      <div className="section-header">
        <h2 className="section-title">Lịch sử sức khỏe gần đây</h2>
      </div>
      {checkIns.length === 0 ? (
        <div className="card-compact">
          <p className="field-hint">Chưa có lượt hỏi thăm sức khỏe nào.</p>
        </div>
      ) : (
        <div className="routine-list">
          {checkIns.slice(0, 4).map((ci) => (
            <div key={ci.id} className="card-compact" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  background: 'var(--coral-soft)',
                  color: 'var(--coral)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <HeartPulse size={18} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 700 }}>
                  {ci.date} · Năng lượng {ci.energy}/5
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                  Ngủ {ci.sleepHours}h · Rảnh {ci.availableMinutes} ph
                  {ci.soreMuscles.length > 0
                    ? ` · Mỏi ${ci.soreMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')}`
                    : ''}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Recent Workout History */}
      <div className="section-header">
        <h2 className="section-title">Buổi tập đã hoàn thành</h2>
      </div>
      {history.length === 0 ? (
        <div className="card-compact">
          <p className="field-hint">Hãy hoàn thành buổi tập đầu tiên để xem thống kê!</p>
        </div>
      ) : (
        <div className="routine-list">
          {history.slice(0, 6).map((h) => (
            <div key={h.id} className="routine-item">
              <div className="routine-info">
                <div className="routine-name">{h.workoutTitle}</div>
                <div className="routine-meta">
                  {h.date} · {Math.round(h.durationSec / 60)} ph · {h.estimatedKcal} kcal
                </div>
              </div>
              {h.feedback && (
                <span className={`soft-chip ${h.feedback === 'too_hard' ? 'coral' : h.feedback === 'too_easy' ? 'blue' : 'green'}`}>
                  {h.feedback === 'too_easy' ? 'Nhẹ' : h.feedback === 'too_hard' ? 'Nặng' : 'Vừa sức'}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
