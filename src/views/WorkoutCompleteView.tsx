import React, { useState } from 'react';
import { Trophy, Check } from 'lucide-react';
import type { FeedbackRating, WorkoutSessionLog } from '../types';

interface WorkoutCompleteViewProps {
  log: WorkoutSessionLog;
  onSubmitFeedback: (rating: FeedbackRating) => void;
  onDone: () => void;
}

const formatDuration = (sec: number): string => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export const WorkoutCompleteView: React.FC<WorkoutCompleteViewProps> = ({
  log,
  onSubmitFeedback,
  onDone,
}) => {
  const [selected, setSelected] = useState<FeedbackRating>('just_right');

  const handleChoose = (r: FeedbackRating) => {
    setSelected(r);
    onSubmitFeedback(r);
  };

  return (
    <div className="player-screen">
      <div className="view-scroll" style={{ paddingBottom: 100 }}>
        <div className="complete-hero">
          <div className="trophy-circle">
            <Trophy size={34} />
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.02em' }}>
            Hoàn thành buổi tập!
          </h1>
          <p className="page-subtitle">
            Tuyệt vời! Bạn đã hoàn thành <strong>{log.workoutTitle}</strong>
          </p>
        </div>

        <div className="complete-grid">
          <div className="complete-stat">
            <div className="complete-stat-val">{formatDuration(log.durationSec)}</div>
            <div className="complete-stat-lbl">Thời gian tập</div>
          </div>
          <div className="complete-stat">
            <div className="complete-stat-val">{log.estimatedKcal}</div>
            <div className="complete-stat-lbl">kcal ước tính</div>
          </div>
          <div className="complete-stat">
            <div className="complete-stat-val">
              {log.completedExercises}/{log.totalExercises}
            </div>
            <div className="complete-stat-lbl">Động tác xong</div>
          </div>
          <div className="complete-stat">
            <div className="complete-stat-val" style={{ color: '#22C55E' }}>
              100%
            </div>
            <div className="complete-stat-lbl">Hoàn thành</div>
          </div>
        </div>

        {/* Difficulty feedback for adaptive engine */}
        <div className="card" style={{ marginTop: 14 }}>
          <div style={{ fontSize: 14.5, fontWeight: 700, marginBottom: 4 }}>
            Bạn thấy buổi tập hôm nay thế nào?
          </div>
          <p className="field-hint" style={{ marginBottom: 12 }}>
            Phản hồi này giúp hệ thống điều chỉnh độ khó phù hợp hơn cho ngày mai.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            {([
              ['too_easy', 'Quá nhẹ'],
              ['just_right', 'Vừa sức'],
              ['too_hard', 'Quá sức'],
            ] as [FeedbackRating, string][]).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`scale-btn ${selected === key ? 'active' : ''}`}
                onClick={() => handleChoose(key)}
                style={{ padding: '12px 6px' }}
              >
                {selected === key && <Check size={14} />}
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="sheet-footer" style={{ paddingBottom: 24 }}>
        <button id="back-to-home-btn" type="button" className="btn-primary" onClick={onDone}>
          Về trang chủ
        </button>
      </div>
    </div>
  );
};
