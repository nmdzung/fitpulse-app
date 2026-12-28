import React, { useState } from 'react';
import { X, Sparkles, Moon, Zap, AlertCircle, Clock } from 'lucide-react';
import type { DailyCheckIn, MuscleGroup, Symptom } from '../types';
import { MUSCLE_LABELS, SYMPTOM_LABELS } from '../data/workouts';
import { getLocalDateStr } from '../services/storage';

interface HealthCheckInModalProps {
  initial?: DailyCheckIn | null;
  hasAiKey: boolean;
  onClose: () => void;
  onSave: (checkIn: DailyCheckIn) => Promise<void> | void;
}

const ENERGY_TEXT: Record<number, string> = {
  1: 'Rất mệt',
  2: 'Hơi uể',
  3: 'Ổn',
  4: 'Khỏe',
  5: 'Sung sức',
};

const MUSCLE_KEYS: MuscleGroup[] = ['legs', 'core', 'chest', 'back', 'shoulders', 'arms'];
const SYMPTOM_KEYS: Symptom[] = ['none', 'cold', 'fever', 'dizzy', 'joint_pain', 'headache'];
const TIME_OPTIONS = [15, 30, 45, 60];

export const HealthCheckInModal: React.FC<HealthCheckInModalProps> = ({
  initial,
  hasAiKey,
  onClose,
  onSave,
}) => {
  const [energy, setEnergy] = useState<number>(initial?.energy ?? 4);
  const [sleepHours, setSleepHours] = useState<number>(initial?.sleepHours ?? 7);
  const [sleepQuality, setSleepQuality] = useState<number>(initial?.sleepQuality ?? 4);
  const [soreMuscles, setSoreMuscles] = useState<MuscleGroup[]>(initial?.soreMuscles ?? []);
  const [symptoms, setSymptoms] = useState<Symptom[]>(initial?.symptoms ?? ['none']);
  const [availableMinutes, setAvailableMinutes] = useState<number>(initial?.availableMinutes ?? 30);
  const [saving, setSaving] = useState(false);

  const toggleMuscle = (m: MuscleGroup) => {
    setSoreMuscles((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
    );
  };

  const toggleSymptom = (s: Symptom) => {
    if (s === 'none') {
      setSymptoms(['none']);
      return;
    }
    setSymptoms((prev) => {
      const cleaned = prev.filter((x) => x !== 'none');
      if (cleaned.includes(s)) {
        const next = cleaned.filter((x) => x !== s);
        return next.length === 0 ? ['none'] : next;
      }
      return [...cleaned, s];
    });
  };

  const handleSubmit = async () => {
    setSaving(true);
    const record: DailyCheckIn = {
      id: `ci-${Date.now()}`,
      date: getLocalDateStr(),
      energy,
      sleepHours,
      sleepQuality,
      soreMuscles,
      symptoms,
      availableMinutes,
      createdAt: new Date().toISOString(),
    };
    try {
      await onSave(record);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-header">
          <div>
            <h2 className="sheet-title">Hỏi thăm sức khỏe hôm nay</h2>
            <p className="field-hint" style={{ marginTop: 2 }}>
              Mất 20 giây để điều chỉnh lịch tập phù hợp nhất với cơ thể bạn
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        <div className="sheet-body">
          {/* Energy */}
          <div className="card-compact">
            <label className="field-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Zap size={15} color="#FF6B4A" /> Mức năng lượng & tinh thần
            </label>
            <div className="energy-scale">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`scale-btn ${energy === n ? 'active' : ''}`}
                  onClick={() => setEnergy(n)}
                >
                  <span>{n}</span>
                  <small>{ENERGY_TEXT[n]}</small>
                </button>
              ))}
            </div>
          </div>

          {/* Sleep */}
          <div className="card-compact">
            <label className="field-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Moon size={15} color="#4A90FF" /> Giấc ngủ đêm qua
              </span>
              <span style={{ color: '#4A90FF', fontWeight: 800 }}>{sleepHours} giờ</span>
            </label>
            <input
              type="range"
              min={3}
              max={10}
              step={0.5}
              value={sleepHours}
              onChange={(e) => setSleepHours(parseFloat(e.target.value))}
              style={{ width: '100%', accentColor: '#4A90FF', marginBottom: 12 }}
            />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 12.5, color: 'var(--text-secondary)', fontWeight: 600 }}>Chất lượng giấc ngủ</span>
              <span style={{ fontSize: 12.5, fontWeight: 700 }}>{sleepQuality}/5</span>
            </div>
            <div className="energy-scale">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`scale-btn ${sleepQuality === n ? 'active' : ''}`}
                  style={sleepQuality === n ? { background: '#4A90FF', borderColor: '#4A90FF', boxShadow: '0 4px 12px rgba(74,144,255,0.28)' } : undefined}
                  onClick={() => setSleepQuality(n)}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {/* Sore Muscles */}
          <div className="card-compact">
            <label className="field-label">Vùng cơ đang đau mỏi (chọn nếu có)</label>
            <div className="chip-grid">
              {MUSCLE_KEYS.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`select-chip ${soreMuscles.includes(m) ? 'active' : ''}`}
                  onClick={() => toggleMuscle(m)}
                >
                  {MUSCLE_LABELS[m]}
                </button>
              ))}
            </div>
            {soreMuscles.length === 0 && (
              <p className="field-hint">Chưa chọn vùng cơ nào — cơ thể sẵn sàng tập bình thường.</p>
            )}
          </div>

          {/* Symptoms */}
          <div className="card-compact">
            <label className="field-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <AlertCircle size={15} color="#F59E0B" /> Triệu chứng bất thường
            </label>
            <div className="chip-grid">
              {SYMPTOM_KEYS.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`select-chip ${symptoms.includes(s) ? 'active' : ''}`}
                  onClick={() => toggleSymptom(s)}
                >
                  {SYMPTOM_LABELS[s]}
                </button>
              ))}
            </div>
          </div>

          {/* Available time */}
          <div className="card-compact">
            <label className="field-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Clock size={15} color="#22C55E" /> Thời gian có thể tập hôm nay
            </label>
            <div className="chip-grid">
              {TIME_OPTIONS.map((min) => (
                <button
                  key={min}
                  type="button"
                  className={`select-chip ${availableMinutes === min ? 'active' : ''}`}
                  onClick={() => setAvailableMinutes(min)}
                >
                  {min === 60 ? '45+ phút' : `${min} phút`}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="sheet-footer">
          <button
            id="save-checkin-btn"
            type="button"
            className="btn-primary"
            onClick={handleSubmit}
            disabled={saving}
          >
            <Sparkles size={17} />
            <span>
              {saving
                ? hasAiKey
                  ? 'AI đang phân tích & lên lịch...'
                  : 'Đang tạo lịch tập...'
                : hasAiKey
                  ? 'Lưu & để AI gợi ý lịch tập'
                  : 'Lưu & tạo lịch tập hôm nay'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
