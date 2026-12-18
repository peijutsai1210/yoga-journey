/**
 * Yoga Journey — Personal Yoga Growth Map (Kiki OS Subsystem)
 * Application Configuration, Constants & Strict Zero-Pre-Mastery Initial State
 */

export const APP_CONFIG = {
  name: 'Yoga Journey — Personal Yoga Growth Map',
  subtitle: 'Kiki OS｜個人瑜伽成長地圖與體式圖鑑',
  version: '1.0.0',
  schemaVersion: 1,
  storageKey: 'kiki_yoga_journey_state_v1',
  supabaseConfigKey: 'kiki_yoga_supabase_config_v1',
  supabaseSessionKey: 'kiki_yoga_supabase_session_v1',
  calendarConfigKey: 'kiki_yoga_calendar_config_v1',
  idbName: 'kiki_yoga_journey_vault_v1',
  idbVersion: 1,
  defaultKikiOsUrl: 'https://peijutsai1210.github.io/life-blueprint/',
  catalogUrl: './data/asanas.json',
};

// 與 Kiki OS（Life Blueprint / Mileage Optimizer / Japan Daily Reader）共用同一 Supabase 公開端點
// 僅含公開 Publishable Key，所有個人紀錄與私人照片均受 PostgreSQL RLS 與 Storage Owner Policy 嚴格保護
export const DEFAULT_SUPABASE_CONFIG = {
  url: 'https://blepsajslqzdpwrmniwu.supabase.co',
  anonKey: 'sb_publishable_oI-E9bzn8IZe_1xrj9YIzg_ph1JVnmq',
};

export const NAV_ITEMS = [
  { id: 'overview', en: 'Overview', zh: '瑜伽總覽', icon: 'home' },
  { id: 'library', en: 'Asana Library', zh: '體式圖鑑', icon: 'book' },
  { id: 'atlas', en: 'My Yoga Atlas', zh: '能力地圖', icon: 'compass' },
  { id: 'bodymap', en: 'Body Map', zh: '身體感受地圖', icon: 'body' },
  { id: 'journal', en: 'Practice Journal', zh: '練習日誌', icon: 'journal' },
  { id: 'calendar', en: 'Calendar', zh: '練習日曆', icon: 'calendar' },
  { id: 'focus', en: 'Focus List', zh: '精進清單', icon: 'target' },
  { id: 'timeline', en: 'Timeline', zh: '成長時間軸', icon: 'timeline' },
  { id: 'settings', en: 'Settings', zh: '設定', icon: 'settings' },
];

// 5 Mastery Levels with strict color tokens (Section 4)
export const MASTERY_LEVELS = [
  { id: 'not_explored', order: 0, zh: '尚未嘗試', shortZh: '未試', en: 'Not Yet Explored', color: '#B7BAB3', bg: '#EAEAE4', text: '#62665E' },
  { id: 'learning', order: 1, zh: '正在學習', shortZh: '學習', en: 'Learning', color: '#E2C35D', bg: '#FAF2CF', text: '#7A5F14' },
  { id: 'with_support', order: 2, zh: '輔助下完成', shortZh: '輔助', en: 'With Support', color: '#E4A270', bg: '#FCE9D8', text: '#8C4E22' },
  { id: 'independent', order: 3, zh: '可獨立完成', shortZh: '獨立', en: 'Independent', color: '#86B78A', bg: '#E2F0E2', text: '#2C5E35' },
  { id: 'comfortable', order: 4, zh: '穩定且輕鬆完成', shortZh: '輕鬆', en: 'Comfortable', color: '#405B4D', bg: '#405B4D', text: '#F7F5EF' },
];

export const MASTERY_MAP = Object.fromEntries(MASTERY_LEVELS.map((m) => [m.id, m]));

// 4 Independent Body Status Flags (Strictly separate from Mastery Level)
export const BODY_STATUS_FLAGS = [
  { id: 'paused', zh: '暫停練習', en: 'Paused', cls: 'flag-paused' },
  { id: 'discomfort', zh: '目前感到不適', en: 'Discomfort Noted', cls: 'flag-discomfort' },
  { id: 'needsTeacher', zh: '需要老師協助確認', en: 'Needs Teacher Check', cls: 'flag-needsTeacher' },
  { id: 'inFocusList', zh: '加入優先精進清單', en: 'Priority Focus', cls: 'flag-inFocusList' },
];

export const DURATION_PRESETS = [10, 15, 20, 30, 45, 60, 75, 90, 120];

export const DEFAULT_PRACTICE_TYPES = [
  'Hatha Yoga',
  'Vinyasa Yoga',
  'Yin Yoga',
  'Ashtanga Yoga',
  'Restorative Yoga',
  '自主練習',
  '伸展與活動度練習',
];

export const INTENSITY_OPTIONS = [
  { id: 'gentle', zh: '溫和修復' },
  { id: 'moderate', zh: '適中流動' },
  { id: 'steady', zh: '紮實練習' },
  { id: 'deep', zh: '深度挑戰' },
];

export const FOCUS_GOAL_CATEGORIES = [
  { id: 'asana', zh: '體式探索' },
  { id: 'comfort', zh: '提升舒適度與放鬆' },
  { id: 'stability', zh: '改善穩定性與支撐' },
  { id: 'breath', zh: '自然順暢的呼吸' },
  { id: 'tension', zh: '減少不必要肌肉緊繃' },
  { id: 'symmetry', zh: '改善左右側感受差異' },
  { id: 'habit', zh: '培養持續練習習慣' },
];

export const HOUR_MILESTONES = [10, 50, 100, 200, 500];

export function getTodayTaipeiDate(now = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Taipei',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

export function generateId(prefix = 'id') {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

/**
 * Strict Zero-Pre-Mastery Initial User State
 * 不得預設使用者已掌握任何體式，首次使用所有體式皆為「尚未嘗試 / 尚未評估」。
 */
export function createDefaultUserState() {
  return {
    schemaVersion: APP_CONFIG.schemaVersion,
    updatedAt: null,
    settings: {
      kikiOsUrl: APP_CONFIG.defaultKikiOsUrl,
      userDisplayName: 'Kiki',
      annualHoursGoal: 100,
      yogaStartDate: '',
      customPracticeTypes: [],
      calendarKeywords: ['瑜伽', '瑜珈', 'yoga', 'pilates'],
      lifeBlueprintLinkedGoalId: '',
    },
    // Keyed by asanaId -> { mastery, flags, firstPracticedDate, firstIndependentDate, firstComfortableDate, lastUpdatedDate, notes, mediaIds, history, imageUserVerified, customImageMediaId }
    asanaProgress: {},
    // Array of practice sessions: { id, date, durationMinutes, startTime, practiceType, teacher, location, intensity, practicedAsanaIds, highlightAsanaIds, bodyFeeling, moodChange, notes, mediaIds, createdAt, updatedAt }
    practiceSessions: [],
    // Keyed by body region id -> { current: { leftRightDiff, mobilityScore, tightnessScore, stabilityScore, strengthScore, discomfort, discomfortNote, recentImprovement, notes, metricLabel, metricValue, metricMethod, updatedAt }, history: [...], mediaIds: [...] }
    bodyAwareness: {},
    // Array of focus list goals (both pose-specific and quality/habit goals)
    focusGoals: [],
    // Custom asanas & custom categories added by user
    customAsanas: [],
    customCategories: [],
    // Periodic manual or automatic atlas snapshots for Timeline comparisons
    atlasSnapshots: [],
    // Read-only scheduled yoga events imported from Google Calendar / ICS (NEVER auto-completed!)
    plannedCalendarEvents: [],
    // Media metadata index (actual blobs stored privately in IndexedDB / Supabase private bucket)
    mediaIndex: {},
  };
}
