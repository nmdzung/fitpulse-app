import React, { useState } from 'react';
import { Play, Sparkles, ChevronRight, Settings } from 'lucide-react';
import type { WorkoutCategory, WorkoutPlan } from '../types';
import { CATEGORY_LABELS, DIFFICULTY_LABELS } from '../data/workouts';

interface WorkoutsViewProps {
  recommended: WorkoutPlan;
  workouts: WorkoutPlan[];
  onSelectWorkout: (w: WorkoutPlan) => void;
  onStartWorkout: (w: WorkoutPlan) => void;
  onOpenSettings: () => void;
}

const CATEGORIES: ('all' | WorkoutCategory)[] = ['all', 'strength', 'cardio', 'mobility', 'core'];

export const WorkoutsView: React.FC<WorkoutsViewProps> = ({
  recommended,
  workouts,
  onSelectWorkout,
  onStartWorkout,
  onOpenSettings,
}) => {
  const [filter, setFilter] = useState<'all' | WorkoutCategory>('all');

  const filtered =
    filter === 'all' ? workouts : workouts.filter((w) => w.category === filter);

  return (
    <div className="view-scroll">
      <div className="top-bar" style={{ marginBottom: 8 }}>
        <h1 className="page-title" style={{ marginBottom: 0 }}>
          Bài tập
        </h1>
        <button type="button" className="icon-btn" onClick={onOpenSettings} aria-label="Cài đặt">
          <Settings size={18} />
        </button>
      </div>

      {/* Category Filter Pills */}
      <div className="pill-row">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`filter-pill ${filter === cat ? 'active' : ''}`}
            onClick={() => setFilter(cat)}
          >
            {cat === 'all' ? 'Tất cả' : CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      {/* Recommended Hero Card */}
      <div
        className="hero-card"
        onClick={() => onSelectWorkout(recommended)}
      >
        <img src={recommended.image} alt={recommended.title} />
        <div className="hero-overlay">
          <span className="hero-top-badge">
            <Sparkles size={12} color="#FF6B4A" />
            {recommended.source === 'ai' ? 'AI đề xuất hôm nay' : 'Đề xuất cho bạn'}
          </span>
          <div className="hero-bottom">
            <div>
              <div className="hero-title">{recommended.title}</div>
              <div className="hero-meta">
                {recommended.durationMin} ph · {recommended.estimatedKcal} kcal ·{' '}
                {DIFFICULTY_LABELS[recommended.difficulty]}
              </div>
            </div>
            <button
              type="button"
              className="hero-play-btn"
              aria-label="Bắt đầu bài tập đề xuất"
              onClick={(e) => {
                e.stopPropagation();
                onStartWorkout(recommended);
              }}
            >
              <Play size={18} fill="#fff" style={{ marginLeft: 2 }} />
            </button>
          </div>
        </div>
      </div>

      <div className="section-header" style={{ marginTop: 6 }}>
        <h2 className="section-title">
          {filter === 'all' ? 'Dành cho bạn' : CATEGORY_LABELS[filter]} ({filtered.length})
        </h2>
      </div>

      <div className="routine-list">
        {filtered.map((w) => (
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
                {w.durationMin} ph · {w.estimatedKcal} kcal · {DIFFICULTY_LABELS[w.difficulty]}
              </div>
            </div>
            <span className="check-circle empty">
              <ChevronRight size={15} />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
