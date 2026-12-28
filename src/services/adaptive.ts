import type {
  AdaptiveRecommendation,
  DailyCheckIn,
  Exercise,
  MuscleGroup,
  UserProfile,
  WorkoutPlan,
  WorkoutSessionLog,
} from '../types';
import { EXERCISES, MUSCLE_LABELS } from '../data/workouts';

const daysAgoFromToday = (dateStr: string): number => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr + 'T00:00:00');
  return Math.round((today.getTime() - target.getTime()) / 86400000);
};

export const buildRuleBasedRecommendation = (
  profile: UserProfile,
  checkIn: DailyCheckIn | null,
  history: WorkoutSessionLog[]
): AdaptiveRecommendation => {
  const recentLogs = history
    .filter((l) => daysAgoFromToday(l.date) <= 2)
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt));

  const yesterdayMuscles = new Set<MuscleGroup>();
  recentLogs.forEach((l) => {
    if (daysAgoFromToday(l.date) <= 1) {
      l.targetMuscles.forEach((m) => yesterdayMuscles.add(m));
    }
  });

  const lastFeedback = recentLogs[0]?.feedback;
  const soreSet = new Set<MuscleGroup>(checkIn?.soreMuscles ?? []);
  const symptoms = (checkIn?.symptoms ?? []).filter((s) => s !== 'none');
  const energy = checkIn?.energy ?? 4;
  const sleepHours = checkIn?.sleepHours ?? 7;
  const sleepQuality = checkIn?.sleepQuality ?? 4;
  const availableMin = checkIn?.availableMinutes ?? 25;

  const adjustments: string[] = [];

  // 1. Check severe symptoms -> rest / gentle mobility
  const severeSymptoms = symptoms.filter((s) =>
    ['fever', 'dizzy', 'cold', 'headache'].includes(s)
  );
  if (severeSymptoms.length > 0) {
    adjustments.push('Phát hiện dấu hiệu mệt/ốm nên chuyển sang chế độ hồi phục nhẹ');
    adjustments.push('Tạm hoãn bài tập cường độ cao và bật nhảy');

    const recoveryWorkout: WorkoutPlan = {
      id: 'adaptive-recovery',
      title: 'Nghỉ ngơi & giãn cơ nhẹ',
      subtitle: 'Hồi phục an toàn theo sức khỏe hôm nay',
      category: 'mobility',
      durationMin: Math.min(12, availableMin),
      estimatedKcal: 45,
      difficulty: 'beginner',
      image: '/images/mobility.jpg',
      targetMuscles: ['back', 'shoulders'],
      requiredEquipment: ['bodyweight'],
      exerciseIds: ['neck_shoulder_stretch', 'cat_cow', 'child_pose'],
      isAdaptive: true,
      intensityTag: 'Hồi phục',
      source: 'rule',
    };

    return {
      workout: recoveryWorkout,
      headline: 'Ưu tiên hồi phục hôm nay',
      explanation:
        'Bạn đang có dấu hiệu sức khỏe chưa ổn định (mệt, cảm, chóng mặt hoặc đau đầu). Hôm nay nên nghỉ ngơi, uống đủ nước và chỉ giãn cơ nhẹ nếu cơ thể thấy thoải mái.',
      source: 'rule',
      adjustments,
      shouldRest: true,
      generatedAt: new Date().toISOString(),
    };
  }

  // 2. Low energy / poor sleep / joint pain -> low impact mobility/core
  if (energy <= 2 || sleepHours < 5.5 || sleepQuality <= 2 || symptoms.includes('joint_pain')) {
    if (energy <= 2) adjustments.push(`Năng lượng thấp (${energy}/5) → giảm cường độ`);
    if (sleepHours < 5.5) adjustments.push(`Ngủ ít (${sleepHours}h) → ưu tiên bài êm khớp`);
    if (symptoms.includes('joint_pain')) adjustments.push('Có đau khớp → loại bỏ động tác bật nhảy');

    const ids = ['cat_cow', 'bird_dog', 'neck_shoulder_stretch', 'hip_flexor_stretch', 'child_pose'];
    const sliced = availableMin <= 15 ? ids.slice(0, 4) : ids;

    return {
      workout: {
        id: 'adaptive-gentle',
        title: 'Giãn cơ & kích hoạt nhẹ',
        subtitle: 'Tăng tuần hoàn mà không gây quá sức',
        category: 'mobility',
        durationMin: Math.min(availableMin, 15),
        estimatedKcal: 75,
        difficulty: 'beginner',
        image: '/images/mobility.jpg',
        targetMuscles: ['back', 'core', 'shoulders'],
        requiredEquipment: ['bodyweight'],
        exerciseIds: sliced,
        isAdaptive: true,
        intensityTag: 'Nhẹ nhàng',
        source: 'rule',
      },
      headline: 'Lịch tập nhẹ để nạp lại năng lượng',
      explanation:
        'Dựa trên giấc ngủ và năng lượng hôm nay, app chọn các động tác giãn cơ & kích hoạt nhẹ nhàng giúp cơ thể tỉnh táo hơn mà không tạo áp lực lên khớp.',
      source: 'rule',
      adjustments,
      shouldRest: false,
      generatedAt: new Date().toISOString(),
    };
  }

  // 3. Smart muscle filtering avoiding sore muscles & heavily trained yesterday muscles
  const equipment = new Set(profile.equipment ?? ['bodyweight']);
  equipment.add('bodyweight');

  const allExercises = Object.values(EXERCISES).filter((ex) =>
    ex.equipment.every((eq) => equipment.has(eq) || eq === 'mat')
  );

  // Score exercises
  const scored = allExercises
    .filter((ex) => ex.id !== 'neck_shoulder_stretch' && ex.id !== 'child_pose')
    .map((ex) => {
      let score = 0;

      // Avoid sore muscles heavily
      const hitsSore = ex.muscleGroups.some((m) => soreSet.has(m));
      if (hitsSore) score -= 50;

      // Avoid yesterday's muscles slightly so they recover
      const hitsYesterday = ex.muscleGroups.some((m) => yesterdayMuscles.has(m));
      if (hitsYesterday) score -= 18;

      // Goal alignment
      if (profile.goal === 'fat_loss' && (ex.muscleGroups.includes('fullbody') || ex.caloriesPerSet >= 14)) {
        score += 12;
      } else if (profile.goal === 'muscle_gain' && ex.mode === 'reps') {
        score += 12;
      } else if (profile.goal === 'flexibility' && (ex.muscleGroups.includes('back') || ex.difficulty === 'beginner')) {
        score += 10;
      } else {
        score += 6;
      }

      // Energy & difficulty matching
      if (energy >= 4 && lastFeedback !== 'too_hard' && ex.difficulty === 'intermediate') {
        score += 8;
      }
      if (lastFeedback === 'too_hard' && ex.difficulty === 'beginner') {
        score += 14;
      }
      if (lastFeedback === 'too_easy' && ex.difficulty === 'intermediate') {
        score += 14;
      }

      // Prefer exercises matching available dumbbell/band if owned
      if (equipment.has('dumbbell') && ex.equipment.includes('dumbbell')) score += 6;
      if (equipment.has('band') && ex.equipment.includes('band')) score += 6;

      return { ex, score };
    })
    .sort((a, b) => b.score - a.score);

  const count = availableMin <= 15 ? 4 : availableMin <= 30 ? 5 : 6;
  const chosen: Exercise[] = [];
  for (const item of scored) {
    if (chosen.length >= count) break;
    // Keep it varied
    if (!chosen.some((c) => c.id === item.ex.id)) {
      chosen.push(item.ex);
    }
  }

  // Add a relaxing finisher if room
  if (chosen.length < 6 && !chosen.some((c) => c.id === 'cat_cow')) {
    chosen.push(EXERCISES.cat_cow);
  }

  const targetMuscleSet = new Set<MuscleGroup>();
  let totalKcal = 0;
  chosen.forEach((ex) => {
    ex.muscleGroups.forEach((m) => targetMuscleSet.add(m));
    totalKcal += ex.mode === 'reps' ? (ex.sets ?? 3) * ex.caloriesPerSet : ex.caloriesPerSet * 2.5;
  });

  if (soreSet.size > 0) {
    const soreNames = Array.from(soreSet).map((m) => MUSCLE_LABELS[m]).join(', ');
    adjustments.push(`Tránh nhóm cơ đang đau mỏi: ${soreNames}`);
  }
  if (yesterdayMuscles.size > 0) {
    const yNames = Array.from(yesterdayMuscles).slice(0, 2).map((m) => MUSCLE_LABELS[m]).join(', ');
    adjustments.push(`Giảm tải nhóm cơ vừa tập hôm qua (${yNames})`);
  }
  if (lastFeedback === 'too_hard') {
    adjustments.push('Buổi trước hơi quá sức → giảm độ khó xuống vừa tầm');
  } else if (lastFeedback === 'too_easy') {
    adjustments.push('Buổi trước khá nhẹ → tăng thử thách thêm một chút');
  }
  if (adjustments.length === 0) {
    adjustments.push(`Phù hợp với quỹ thời gian ${availableMin} phút & năng lượng ${energy}/5`);
  }

  const dominantCategory = chosen.some((e) => e.id === 'jumping_jacks' || e.id === 'high_knees')
    ? 'cardio'
    : chosen.filter((e) => e.muscleGroups.includes('core')).length >= 3
      ? 'core'
      : 'strength';

  const heroImage =
    dominantCategory === 'cardio'
      ? '/images/cardio.jpg'
      : dominantCategory === 'core'
        ? '/images/core.jpg'
        : '/images/strength.jpg';

  const durationMin = Math.max(12, Math.min(availableMin, chosen.length * 4));
  const title =
    dominantCategory === 'cardio'
      ? 'Cardio thích ứng hôm nay'
      : dominantCategory === 'core'
        ? 'Trọng tâm Core & thăng bằng'
        : 'Toàn thân tối ưu hôm nay';

  return {
    workout: {
      id: 'adaptive-today',
      title,
      subtitle: `${chosen.length} động tác được chọn riêng cho bạn`,
      category: dominantCategory,
      durationMin,
      estimatedKcal: Math.round(totalKcal),
      difficulty: energy >= 4 && lastFeedback !== 'too_hard' ? 'intermediate' : 'beginner',
      image: heroImage,
      targetMuscles: Array.from(targetMuscleSet).slice(0, 3),
      requiredEquipment: Array.from(equipment),
      exerciseIds: chosen.map((e) => e.id),
      isAdaptive: true,
      intensityTag: energy >= 4 ? 'Tối ưu' : 'Vừa sức',
      source: 'rule',
    },
    headline: energy >= 4 ? 'Sẵn sàng cho buổi tập hiệu quả!' : 'Buổi tập cân bằng & vừa sức',
    explanation:
      checkIn
        ? `Dựa trên năng lượng ${energy}/5, giấc ngủ ${sleepHours}h${soreSet.size > 0 ? ' và các vùng cơ đang mỏi' : ''}, lịch tập đã được sắp xếp để tối ưu phục hồi và kết quả.`
        : 'Hoàn thành hỏi thăm sức khỏe mỗi ngày để hệ thống cá nhân hóa bài tập chính xác hơn cho bạn.',
    source: 'rule',
    adjustments,
    shouldRest: false,
    generatedAt: new Date().toISOString(),
  };
};

export const generateAIRecommendation = async (
  profile: UserProfile,
  checkIn: DailyCheckIn,
  history: WorkoutSessionLog[]
): Promise<AdaptiveRecommendation> => {
  const baseline = buildRuleBasedRecommendation(profile, checkIn, history);
  const apiKey = profile.geminiApiKey?.trim();
  if (!apiKey) return baseline;

  try {
    const validIds = Object.keys(EXERCISES).join(', ');
    const recentSummary = history
      .slice(0, 5)
      .map(
        (h) =>
          `${h.date}: ${h.workoutTitle} (${h.targetMuscles.join('/')}, feedback: ${h.feedback ?? 'none'})`
      )
      .join('\n');

    const prompt = `Bạn là huấn luyện viên thể dục cá nhân thân thiện, nói tiếng Việt ngắn gọn.
Thông tin người dùng:
- Mục tiêu: ${profile.goal}
- Trình độ: ${profile.level}
- Dụng cụ: ${profile.equipment.join(', ')}
Check-in sức khỏe hôm nay:
- Năng lượng: ${checkIn.energy}/5
- Ngủ: ${checkIn.sleepHours}h (chất lượng ${checkIn.sleepQuality}/5)
- Cơ đang đau mỏi: ${checkIn.soreMuscles.join(', ') || 'không có'}
- Triệu chứng: ${checkIn.symptoms.join(', ') || 'bình thường'}
- Thời gian rảnh: ${checkIn.availableMinutes} phút
Lịch tập gần đây:
${recentSummary || 'Chưa có lịch sử'}

Hãy chọn 4-5 ID động tác phù hợp nhất CHỈ TỪ danh sách sau: ${validIds}.
Trả về ĐÚNG JSON (không bọc markdown, không giải thích ngoài JSON):
{"title":"tên buổi tập ngắn","headline":"1 câu ngắn khích lệ","explanation":"2 câu tiếng Việt tự nhiên giải thích lý do điều chỉnh","adjustments":["ý ngắn 1","ý ngắn 2"],"exerciseIds":["id1","id2","id3","id4"],"shouldRest":false}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.4,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
    const data = await res.json();
    const rawText: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) throw new Error('Empty AI response');

    const parsed = JSON.parse(rawText);
    const filteredIds: string[] = Array.isArray(parsed.exerciseIds)
      ? parsed.exerciseIds.filter((id: string) => Boolean(EXERCISES[id]))
      : [];

    const finalIds = filteredIds.length >= 3 ? filteredIds : baseline.workout.exerciseIds;
    const totalKcal = finalIds.reduce((sum, id) => {
      const ex = EXERCISES[id];
      return sum + (ex.mode === 'reps' ? (ex.sets ?? 3) * ex.caloriesPerSet : ex.caloriesPerSet * 2.5);
    }, 0);

    return {
      ...baseline,
      headline: typeof parsed.headline === 'string' ? parsed.headline : baseline.headline,
      explanation: typeof parsed.explanation === 'string' ? parsed.explanation : baseline.explanation,
      adjustments:
        Array.isArray(parsed.adjustments) && parsed.adjustments.length > 0
          ? parsed.adjustments.slice(0, 3)
          : baseline.adjustments,
      shouldRest: Boolean(parsed.shouldRest ?? baseline.shouldRest),
      source: 'ai',
      generatedAt: new Date().toISOString(),
      workout: {
        ...baseline.workout,
        title: typeof parsed.title === 'string' ? parsed.title : baseline.workout.title,
        exerciseIds: finalIds,
        estimatedKcal: Math.round(totalKcal),
        source: 'ai',
      },
    };
  } catch (err) {
    console.warn('AI fallback to rule-based:', err);
    return baseline;
  }
};
