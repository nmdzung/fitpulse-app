import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ExternalLink,
  RefreshCw,
  Volume2,
  VolumeX,
  Check,
  Plus,
  Minus,
} from 'lucide-react';
import type { Exercise, UserProfile, WorkoutPlan } from '../types';
import { getExerciseById } from '../data/workouts';
import { playCountdownTick, playSuccessChime, speakVietnamese, stopSpeaking, vibrate } from '../services/audio';

interface ActiveWorkoutViewProps {
  workout: WorkoutPlan;
  profile: UserProfile;
  onCancel: () => void;
  onFinish: (durationSec: number, completedCount: number, totalCount: number) => void;
  onNotify: (msg: string) => void;
}

const formatTime = (sec: number): string => {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
};

export const ActiveWorkoutView: React.FC<ActiveWorkoutViewProps> = ({
  workout,
  profile,
  onCancel,
  onFinish,
  onNotify,
}) => {
  const [exerciseIds, setExerciseIds] = useState<string[]>(workout.exerciseIds);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentSet, setCurrentSet] = useState(1);
  const [isResting, setIsResting] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [muted, setMuted] = useState(!profile.soundEnabled);
  const [guideTab, setGuideTab] = useState<'steps' | 'tips' | 'mistakes'>('steps');
  const [elapsedSec, setElapsedSec] = useState(0);

  const exercises = useMemo(
    () =>
      exerciseIds
        .map((id) => getExerciseById(id))
        .filter((x): x is Exercise => Boolean(x)),
    [exerciseIds]
  );

  const currentEx = exercises[currentIndex];
  const nextEx = exercises[currentIndex + 1];

  const [timerSec, setTimerSec] = useState<number>(() =>
    currentEx?.mode === 'time' ? currentEx.durationSec ?? 30 : 0
  );
  const [timerTotal, setTimerTotal] = useState<number>(() =>
    currentEx?.mode === 'time' ? currentEx.durationSec ?? 30 : 1
  );

  const startTimeRef = useRef(Date.now());

  // Track total workout elapsed seconds
  useEffect(() => {
    const id = setInterval(() => {
      if (!isPaused) {
        setElapsedSec((prev) => prev + 1);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [isPaused]);

  // Announce exercise changes with Vietnamese TTS
  useEffect(() => {
    if (!currentEx) return;
    if (profile.ttsEnabled && !muted) {
      const targetText =
        currentEx.mode === 'time'
          ? `${currentEx.durationSec ?? 30} giây`
          : `${currentEx.sets ?? 3} hiệp, ${currentEx.reps ?? 12} lần`;
      speakVietnamese(`${currentEx.nameVi}. ${targetText}.`);
    }
    return () => stopSpeaking();
  }, [currentIndex, currentEx?.id]);

  const moveToExercise = (nextIdx: number) => {
    if (nextIdx >= exercises.length) {
      if (!muted) playSuccessChime();
      if (profile.vibrateEnabled) vibrate([60, 40, 100]);
      const realElapsed = Math.max(elapsedSec, Math.round((Date.now() - startTimeRef.current) / 1000));
      onFinish(realElapsed, exercises.length, exercises.length);
      return;
    }
    if (nextIdx < 0) return;
    const target = exercises[nextIdx];
    setCurrentIndex(nextIdx);
    setCurrentSet(1);
    setIsResting(false);
    setIsPaused(false);
    if (target.mode === 'time') {
      const dur = target.durationSec ?? 30;
      setTimerSec(dur);
      setTimerTotal(dur);
    } else {
      setTimerSec(0);
      setTimerTotal(1);
    }
  };

  const startRest = (seconds: number, nextAction?: () => void) => {
    setIsResting(true);
    setTimerSec(seconds);
    setTimerTotal(Math.max(1, seconds));
    if (profile.ttsEnabled && !muted) {
      speakVietnamese(`Nghỉ ngơi ${seconds} giây`);
    }
    void nextAction;
  };

  const completeCurrentSetOrExercise = () => {
    if (!currentEx) return;
    if (profile.vibrateEnabled) vibrate(40);

    if (currentEx.mode === 'reps') {
      const totalSets = currentEx.sets ?? 3;
      if (currentSet < totalSets) {
        setCurrentSet((s) => s + 1);
        startRest(currentEx.restSec || profile.defaultRestSeconds || 35);
      } else {
        if (nextEx) {
          startRest(currentEx.restSec || 30);
          // Mark that after rest we advance
          setPendingAdvance(true);
        } else {
          moveToExercise(currentIndex + 1);
        }
      }
    } else {
      if (nextEx) {
        startRest(currentEx.restSec || 25);
        setPendingAdvance(true);
      } else {
        moveToExercise(currentIndex + 1);
      }
    }
  };

  const [pendingAdvance, setPendingAdvance] = useState(false);

  // Countdown tick for time-based exercise or rest
  useEffect(() => {
    const activeCountdown = isResting || currentEx?.mode === 'time';
    if (!activeCountdown || isPaused) return;

    const id = setInterval(() => {
      setTimerSec((prev) => {
        if (prev <= 1) {
          if (!muted) playCountdownTick(0);
          if (profile.vibrateEnabled) vibrate([50, 40, 50]);

          if (isResting) {
            setIsResting(false);
            if (pendingAdvance) {
              setPendingAdvance(false);
              setTimeout(() => moveToExercise(currentIndex + 1), 0);
            }
          } else {
            // Finished a time-based exercise
            setTimeout(() => {
              if (nextEx) {
                setPendingAdvance(true);
                startRest(currentEx.restSec || 25);
              } else {
                moveToExercise(currentIndex + 1);
              }
            }, 0);
          }
          return 0;
        }
        const next = prev - 1;
        if (!muted) playCountdownTick(next);
        return next;
      });
    }, 1000);

    return () => clearInterval(id);
  }, [isResting, isPaused, currentEx, currentIndex, pendingAdvance, muted]);

  const handleSwapExercise = () => {
    if (!currentEx || currentEx.alternatives.length === 0) {
      onNotify('Chưa có bài thay thế cho động tác này');
      return;
    }
    const altId = currentEx.alternatives.find((id) => id !== currentEx.id);
    const altEx = altId ? getExerciseById(altId) : undefined;
    if (!altEx) return;

    setExerciseIds((prev) => {
      const copy = [...prev];
      copy[currentIndex] = altEx.id;
      return copy;
    });
    setCurrentSet(1);
    setIsResting(false);
    setPendingAdvance(false);
    if (altEx.mode === 'time') {
      const dur = altEx.durationSec ?? 30;
      setTimerSec(dur);
      setTimerTotal(dur);
    }
    onNotify(`Đã đổi sang: ${altEx.nameVi}`);
  };

  const adjustRest = (delta: number) => {
    setTimerSec((prev) => {
      const next = Math.max(5, prev + delta);
      setTimerTotal((t) => Math.max(t, next));
      return next;
    });
  };

  if (!currentEx) return null;

  const progressPct = ((currentIndex + (isResting && pendingAdvance ? 1 : 0)) / exercises.length) * 100;
  const ringRadius = 70;
  const ringCirc = 2 * Math.PI * ringRadius;
  const isCountdownActive = isResting || currentEx.mode === 'time';
  const ringRatio = isCountdownActive
    ? Math.max(0, Math.min(1, timerSec / Math.max(1, timerTotal)))
    : currentSet / Math.max(1, currentEx.sets ?? 3);
  const ringOffset = ringCirc * (1 - ringRatio);

  return (
    <div className="player-screen">
      {/* Top Bar */}
      <div className="player-topbar">
        <button type="button" className="icon-btn" onClick={onCancel} aria-label="Thoát buổi tập">
          <X size={18} />
        </button>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 13.5, fontWeight: 800 }}>
            Động tác {currentIndex + 1} / {exercises.length}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>
            Tổng thời gian: {formatTime(elapsedSec)}
          </div>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={() => setMuted((m) => !m)}
          aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
      </div>

      <div className="player-progress-track">
        <div className="player-progress-fill" style={{ width: `${progressPct}%` }} />
      </div>

      {/* Main Content */}
      <div className="player-body">
        <div className="player-media">
          <img src={currentEx.image} alt={currentEx.nameVi} />
          <div className="player-media-overlay">
            <button
              type="button"
              className="media-chip-btn"
              onClick={handleSwapExercise}
              title="Đổi sang bài tương đương nhẹ/khác hơn"
            >
              <RefreshCw size={13} />
              Đổi bài
            </button>
            <a
              href={currentEx.youtubeUrl}
              target="_blank"
              rel="noreferrer"
              className="media-chip-btn"
            >
              <ExternalLink size={13} />
              Video mẫu
            </a>
          </div>
        </div>

        <h2 className="player-title">
          {isResting ? 'Nghỉ giữa hiệp' : `${currentEx.nameVi} (${currentEx.nameEn})`}
        </h2>
        <p className="player-sub">
          {isResting
            ? pendingAdvance && nextEx
              ? `Chuẩn bị: ${nextEx.nameVi}`
              : `Sắp vào hiệp ${currentSet}/${currentEx.sets ?? 3} · ${currentEx.nameVi}`
            : currentEx.mode === 'time'
              ? `Giữ động tác trong ${currentEx.durationSec ?? 30} giây`
              : `Hiệp ${currentSet} / ${currentEx.sets ?? 3} · Mục tiêu ${currentEx.reps ?? 12} lần`}
        </p>

        {/* Circular Timer / Set Counter */}
        <div className="timer-ring-box">
          <svg
            className="timer-ring-svg"
            width={164}
            height={164}
            viewBox="0 0 164 164"
            aria-hidden="true"
          >
            <g transform="rotate(-90 82 82)">
              <circle
                cx={82}
                cy={82}
                r={ringRadius}
                fill="none"
                stroke={isResting ? '#E6F0FF' : '#FFE8E2'}
                strokeWidth={11}
              />
              <circle
                cx={82}
                cy={82}
                r={ringRadius}
                fill="none"
                stroke={isResting ? '#4A90FF' : '#FF6B4A'}
                strokeWidth={11}
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
                style={{ transition: 'stroke-dashoffset 0.35s ease' }}
              />
            </g>
          </svg>
          <div className="timer-center">
            {isCountdownActive ? (
              <>
                <div className="timer-value">{formatTime(timerSec)}</div>
                <div className="timer-label">{isResting ? 'Đang nghỉ' : 'Đếm ngược'}</div>
              </>
            ) : (
              <>
                <div className="timer-value">×{currentEx.reps ?? 12}</div>
                <div className="timer-label">Hiệp {currentSet}/{currentEx.sets ?? 3}</div>
              </>
            )}
          </div>
        </div>

        {/* Rest Adjustment Pills */}
        {isResting && (
          <div className="rest-adjust-row">
            <button type="button" className="select-chip" onClick={() => adjustRest(-15)}>
              <Minus size={12} style={{ verticalAlign: 'middle', marginRight: 3 }} />
              15s
            </button>
            <button type="button" className="select-chip" onClick={() => adjustRest(15)}>
              <Plus size={12} style={{ verticalAlign: 'middle', marginRight: 3 }} />
              15s
            </button>
            <button
              type="button"
              className="select-chip active"
              onClick={() => {
                setIsResting(false);
                if (pendingAdvance) {
                  setPendingAdvance(false);
                  moveToExercise(currentIndex + 1);
                }
              }}
            >
              Bỏ qua nghỉ
            </button>
          </div>
        )}

        {/* Controls */}
        <div className="player-controls">
          <button
            type="button"
            className="ctrl-btn-circle"
            onClick={() => moveToExercise(Math.max(0, currentIndex - 1))}
            disabled={currentIndex === 0}
            style={{ opacity: currentIndex === 0 ? 0.4 : 1 }}
            aria-label="Động tác trước"
          >
            <SkipBack size={20} />
          </button>

          {isCountdownActive ? (
            <button
              type="button"
              className="ctrl-btn-main"
              onClick={() => setIsPaused((p) => !p)}
              aria-label={isPaused ? 'Tiếp tục' : 'Tạm dừng'}
            >
              {isPaused ? <Play size={26} fill="#fff" style={{ marginLeft: 3 }} /> : <Pause size={26} fill="#fff" />}
            </button>
          ) : (
            <button
              type="button"
              className="ctrl-btn-main"
              onClick={completeCurrentSetOrExercise}
              aria-label="Hoàn thành hiệp"
              title="Hoàn thành hiệp này"
            >
              <Check size={28} strokeWidth={3} />
            </button>
          )}

          <button
            type="button"
            className="ctrl-btn-circle"
            onClick={() => {
              setPendingAdvance(false);
              moveToExercise(currentIndex + 1);
            }}
            aria-label="Động tác tiếp theo"
          >
            <SkipForward size={20} />
          </button>
        </div>

        {/* Instructions / Tips / Common Mistakes */}
        <div className="player-guide-card">
          <div className="guide-tabs">
            <button
              type="button"
              className={`guide-tab ${guideTab === 'steps' ? 'active' : ''}`}
              onClick={() => setGuideTab('steps')}
            >
              Các bước
            </button>
            <button
              type="button"
              className={`guide-tab ${guideTab === 'tips' ? 'active' : ''}`}
              onClick={() => setGuideTab('tips')}
            >
              Lưu ý form
            </button>
            <button
              type="button"
              className={`guide-tab ${guideTab === 'mistakes' ? 'active' : ''}`}
              onClick={() => setGuideTab('mistakes')}
            >
              Lỗi cần tránh
            </button>
          </div>
          <ol className="guide-list">
            {(guideTab === 'steps'
              ? currentEx.steps
              : guideTab === 'tips'
                ? currentEx.tips
                : currentEx.commonMistakes
            ).map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ol>
        </div>
      </div>

      {/* Up Next Preview Bar */}
      <div className="up-next-bar">
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Tiếp theo
          </div>
          <div style={{ fontSize: 13.5, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {nextEx ? `${nextEx.nameVi} (${nextEx.nameEn})` : 'Hoàn thành buổi tập!'}
          </div>
        </div>
        {nextEx && (
          <button
            type="button"
            className="btn-pill-sm soft"
            onClick={() => {
              setPendingAdvance(false);
              moveToExercise(currentIndex + 1);
            }}
          >
            Bỏ qua
          </button>
        )}
      </div>
    </div>
  );
};
