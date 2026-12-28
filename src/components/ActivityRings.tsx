import React from 'react';

interface ActivityRingsProps {
  kcalPct: number;
  minutesPct: number;
  workoutsPct: number;
  size?: number;
}

export const ActivityRings: React.FC<ActivityRingsProps> = ({
  kcalPct,
  minutesPct,
  workoutsPct,
  size = 118,
}) => {
  const clamp = (v: number) => Math.max(0.06, Math.min(1, v));
  const center = size / 2;
  const stroke = 10;

  const rings = [
    { r: 48, color: '#FF6B4A', bg: '#FFE8E2', pct: clamp(kcalPct) },
    { r: 34, color: '#4A90FF', bg: '#E6F0FF', pct: clamp(minutesPct) },
    { r: 20, color: '#22C55E', bg: '#E3F9EB', pct: clamp(workoutsPct) },
  ];

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-label="Vòng tiến độ hôm nay">
      <g transform={`rotate(-90 ${center} ${center})`}>
        {rings.map((ring) => {
          const c = 2 * Math.PI * ring.r;
          const offset = c * (1 - ring.pct);
          return (
            <React.Fragment key={ring.r}>
              <circle
                cx={center}
                cy={center}
                r={ring.r}
                fill="none"
                stroke={ring.bg}
                strokeWidth={stroke}
              />
              <circle
                cx={center}
                cy={center}
                r={ring.r}
                fill="none"
                stroke={ring.color}
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={c}
                strokeDashoffset={offset}
                style={{ transition: 'stroke-dashoffset 0.6s cubic-bezier(0.22, 1, 0.36, 1)' }}
              />
            </React.Fragment>
          );
        })}
      </g>
    </svg>
  );
};
