import React, { useRef, useState } from 'react';
import { X, Download, Upload, Trash2, Sparkles, User, Volume2 } from 'lucide-react';
import type { AppDataState, DifficultyLevel, Equipment, UserProfile } from '../types';
import { DIFFICULTY_LABELS, EQUIPMENT_LABELS } from '../data/workouts';
import { exportBackupFile, parseBackupFile } from '../services/storage';

interface SettingsModalProps {
  data: AppDataState;
  onClose: () => void;
  onUpdateProfile: (next: UserProfile) => void;
  onImportData: (imported: AppDataState) => void;
  onResetData: () => void;
  onNotify: (msg: string) => void;
}

const EQUIP_LIST: Equipment[] = ['bodyweight', 'mat', 'dumbbell', 'band'];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  data,
  onClose,
  onUpdateProfile,
  onImportData,
  onResetData,
  onNotify,
}) => {
  const [profile, setProfile] = useState<UserProfile>({ ...data.profile });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleEquipment = (eq: Equipment) => {
    if (eq === 'bodyweight') return;
    setProfile((prev) => ({
      ...prev,
      equipment: prev.equipment.includes(eq)
        ? prev.equipment.filter((x) => x !== eq)
        : [...prev.equipment, eq],
    }));
  };

  const handleSave = () => {
    onUpdateProfile(profile);
    onNotify('Đã lưu cài đặt cá nhân');
    onClose();
  };

  const handleExport = () => {
    exportBackupFile({ ...data, profile });
    onNotify('Đã xuất file backup dữ liệu (.json)');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await parseBackupFile(file);
      onImportData(imported);
      setProfile(imported.profile);
      onNotify('Khôi phục dữ liệu thành công!');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Không thể đọc file backup');
    } finally {
      e.target.value = '';
    }
  };

  const handleReset = () => {
    if (window.confirm('Bạn chắc chắn muốn xóa toàn bộ lịch sử tập luyện và check-in trên máy này?')) {
      onResetData();
      onNotify('Đã đặt lại dữ liệu về mặc định');
      onClose();
    }
  };

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-header">
          <h2 className="sheet-title">Cài đặt & Sao lưu dữ liệu</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        <div className="sheet-body">
          {/* Backup & Restore */}
          <div className="card-compact" style={{ borderColor: 'var(--coral-border)', background: 'linear-gradient(135deg, #fff6f3 0%, #ffffff 100%)' }}>
            <label className="field-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Download size={15} color="#FF6B4A" /> Sao lưu & chuyển thiết bị
            </label>
            <p className="field-hint" style={{ marginBottom: 12 }}>
              Xuất toàn bộ hồ sơ, lịch sử tập luyện và check-in sức khỏe ra 1 file <code>.json</code> để khôi phục khi mở trên điện thoại mới.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                id="export-backup-btn"
                type="button"
                className="btn-primary"
                style={{ padding: '11px 12px', fontSize: 13 }}
                onClick={handleExport}
              >
                <Download size={15} />
                <span>Xuất backup</span>
              </button>
              <button
                id="import-backup-btn"
                type="button"
                className="btn-secondary"
                style={{ padding: '11px 12px', fontSize: 13, background: '#fff', border: '1px solid var(--border)' }}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={15} />
                <span>Nhập backup</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                style={{ display: 'none' }}
                onChange={handleImportFile}
              />
            </div>
            <p className="field-hint" style={{ marginTop: 8 }}>
              Hiện có: <strong>{data.history.length}</strong> buổi tập · <strong>{data.checkIns.length}</strong> lượt check-in sức khỏe
            </p>
          </div>

          {/* Profile */}
          <div className="card-compact">
            <label className="field-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <User size={15} color="#4A90FF" /> Hồ sơ tập luyện
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <span className="field-hint">Tên hiển thị</span>
                <input
                  type="text"
                  className="text-input"
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  placeholder="Tên của bạn"
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <span className="field-hint">Mục tiêu chính</span>
                  <select
                    className="select-input"
                    value={profile.goal}
                    onChange={(e) =>
                      setProfile({ ...profile, goal: e.target.value as UserProfile['goal'] })
                    }
                  >
                    <option value="fat_loss">Giảm mỡ</option>
                    <option value="muscle_gain">Tăng cơ</option>
                    <option value="flexibility">Dẻo dai</option>
                    <option value="maintenance">Duy trì sức khỏe</option>
                  </select>
                </div>
                <div>
                  <span className="field-hint">Trình độ</span>
                  <select
                    className="select-input"
                    value={profile.level}
                    onChange={(e) =>
                      setProfile({ ...profile, level: e.target.value as DifficultyLevel })
                    }
                  >
                    {Object.entries(DIFFICULTY_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <span className="field-hint" style={{ display: 'block', marginBottom: 6 }}>Dụng cụ sẵn có</span>
                <div className="chip-grid">
                  {EQUIP_LIST.map((eq) => (
                    <button
                      key={eq}
                      type="button"
                      className={`select-chip ${profile.equipment.includes(eq) ? 'active' : ''}`}
                      onClick={() => toggleEquipment(eq)}
                    >
                      {EQUIPMENT_LABELS[eq]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Audio & Workout cues */}
          <div className="card-compact">
            <label className="field-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Volume2 size={15} color="#22C55E" /> Hỗ trợ trong lúc tập
            </label>
            <div className="toggle-row">
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 600 }}>Âm thanh đếm ngược</div>
                <div className="field-hint" style={{ marginTop: 0 }}>Phát tiếng beep 3 giây cuối mỗi hiệp</div>
              </div>
              <button
                type="button"
                className={`toggle-switch ${profile.soundEnabled ? 'on' : ''}`}
                onClick={() => setProfile({ ...profile, soundEnabled: !profile.soundEnabled })}
              >
                <span className="toggle-knob" />
              </button>
            </div>
            <div className="toggle-row">
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 600 }}>Giọng đọc tiếng Việt (TTS)</div>
                <div className="field-hint" style={{ marginTop: 0 }}>Thông báo tên động tác tiếp theo</div>
              </div>
              <button
                type="button"
                className={`toggle-switch ${profile.ttsEnabled ? 'on' : ''}`}
                onClick={() => setProfile({ ...profile, ttsEnabled: !profile.ttsEnabled })}
              >
                <span className="toggle-knob" />
              </button>
            </div>
            <div className="toggle-row">
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 600 }}>Rung nhẹ khi chuyển bài</div>
                <div className="field-hint" style={{ marginTop: 0 }}>Hỗ trợ trên điện thoại Android</div>
              </div>
              <button
                type="button"
                className={`toggle-switch ${profile.vibrateEnabled ? 'on' : ''}`}
                onClick={() => setProfile({ ...profile, vibrateEnabled: !profile.vibrateEnabled })}
              >
                <span className="toggle-knob" />
              </button>
            </div>
          </div>

          {/* Optional Gemini AI key */}
          <div className="card-compact">
            <label className="field-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={15} color="#FF6B4A" /> Tích hợp Gemini AI (Tùy chọn)
            </label>
            <input
              type="password"
              className="text-input"
              value={profile.geminiApiKey}
              onChange={(e) => setProfile({ ...profile, geminiApiKey: e.target.value })}
              placeholder="Dán Gemini API Key (AIza...)"
            />
            <p className="field-hint">
              Key chỉ lưu cục bộ trên trình duyệt máy bạn. Nếu để trống hoặc mất mạng, app tự động dùng thuật toán Rule-based offline.
            </p>
          </div>

          <button
            type="button"
            className="btn-secondary"
            style={{ color: '#DC2626', background: '#FEF2F2' }}
            onClick={handleReset}
          >
            <Trash2 size={15} />
            <span>Xóa toàn bộ dữ liệu trên máy</span>
          </button>
        </div>

        <div className="sheet-footer">
          <button type="button" className="btn-primary" onClick={handleSave}>
            Lưu cài đặt
          </button>
        </div>
      </div>
    </div>
  );
};
