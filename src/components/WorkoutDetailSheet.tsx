import React from 'react';
import { ChevronLeft, Play, Sparkles, ExternalLink } from 'lucide-react';
import type { WorkoutPlan } from '../types';
import { DIFFICULTY_LABELS, formatExerciseTarget, getExerciseById } from '../data/workouts';

interface WorkoutDetailSheetProps {
  workout: WorkoutPlan;
  adaptiveExplanation?: string;
  adaptiveAdjustments?: string[];
  onClose: () => void;
  onStart: (workout: WorkoutPlan) => void;
}

export const WorkoutDetailSheet: React.FC<WorkoutDetailSheetProps> = ({
  workout,
  adaptiveExplanation,
  adaptiveAdjustments,
  onClose,
  onStart,
}) => {
  const exercises = workout.exerciseIds
    .map((id) => getExerciseById(id))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="detail-hero">
          <img src={workout.image} alt={workout.title} />
          <button type="button" className="detail-hero-close" onClick={onClose} aria-label="Quay lại">
            <ChevronLeft size={20} color="#161618" />
          </button>
        </div>

        <div className="sheet-body" style={{ paddingTop: 16 }}>
          <div>
            {workout.isAdaptive && (
              <span className="checkin-badge" style={{ marginBottom: 6 }}>
                <Sparkles size={12} /> {workout.source === 'ai' ? 'AI cá nhân hóa' : 'Điều chỉnh theo sức khỏe'}
              </span>
            )}
            <h2 style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em' }}>{workout.title}</h2>
            <p className="field-hint" style={{ fontSize: 13 }}>{workout.subtitle}</p>
          </div>

          <div className="stats-strip">
            <div>
              <div className="stat-strip-val">{workout.durationMin} ph</div>
              <div className="stat-strip-lbl">Thời lượng</div>
            </div>
            <div>
              <div className="stat-strip-val">{workout.estimatedKcal} kcal</div>
              <div className="stat-strip-lbl">Ước tính</div>
            </div>
            <div>
              <div className="stat-strip-val">{DIFFICULTY_LABELS[workout.difficulty]}</div>
              <div className="stat-strip-lbl">Cường độ</div>
            </div>
          </div>

          {(adaptiveExplanation || (adaptiveAdjustments && adaptiveAdjustments.length > 0)) && (
            <div className="card-compact" style={{ background: '#FFF7F5', borderColor: 'var(--coral-border)' }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--coral)', marginBottom: 4 }}>
                Vì sao lịch này phù hợp hôm nay?
              </div>
              {adaptiveExplanation && (
                <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  {adaptiveExplanation}
                </p>
              )}
              {adaptiveAdjustments && adaptiveAdjustments.length > 0 && (
                <div className="checkin-tags">
                  {adaptiveAdjustments.map((a, i) => (
                    <span key={i} className="soft-chip coral">
                      {a}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div>
            <div className="section-title" style={{ marginBottom: 10 }}>
              Danh sách động tác ({exercises.length})
            </div>
            <div className="routine-list">
              {exercises.map((ex, idx) => (
                <div key={`${ex.id}-${idx}`} className="routine-item">
                  <img src={ex.image} alt={ex.nameVi} className="routine-thumb" />
                  <div className="routine-info">
                    <div className="routine-name">{ex.nameVi} ({ex.nameEn})</div>
                    <div className="routine-meta">
                      {formatExerciseTarget(ex)} · nghỉ {ex.restSec}s
                    </div>
                  </div>
                  <a
                    href={ex.youtubeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="icon-btn"
                    style={{ width: 34, height: 34 }}
                    title="Xem video minh họa trên YouTube"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <ExternalLink size={14} color="#686870" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="sheet-footer">
          <button
            id="start-workout-btn"
            type="button"
            className="btn-primary"
            onClick={() => onStart(workout)}
          >
            <Play size={16} fill="#fff" />
            <span>Bắt đầu buổi tập</span>
          </button>
        </div>
      </div>
    </div>
  );
};
