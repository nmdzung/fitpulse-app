import React from 'react';
import { Home, Dumbbell, BarChart3 } from 'lucide-react';

export type TabKey = 'home' | 'workouts' | 'stats';

interface BottomNavProps {
  active: TabKey;
  onChange: (tab: TabKey) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ active, onChange }) => {
  const items: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: 'home', label: 'Trang chủ', icon: <Home size={18} strokeWidth={2.2} /> },
    { key: 'workouts', label: 'Bài tập', icon: <Dumbbell size={18} strokeWidth={2.2} /> },
    { key: 'stats', label: 'Tiến độ', icon: <BarChart3 size={18} strokeWidth={2.2} /> },
  ];

  return (
    <div className="bottom-nav-wrap">
      <nav className="bottom-nav" aria-label="Điều hướng chính">
        {items.map((item) => (
          <button
            key={item.key}
            id={`nav-${item.key}`}
            type="button"
            className={`nav-item ${active === item.key ? 'active' : ''}`}
            onClick={() => onChange(item.key)}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
};
