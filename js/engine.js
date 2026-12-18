/**
 * Yoga Journey — Pure Analytics, Non-Destructive History & Period Comparison Engine
 * 100% pure functions for complete deterministic unit testing.
 */
import {
  MASTERY_MAP,
  HOUR_MILESTONES,
  generateId,
  getTodayTaipeiDate,
} from './config.js';

export function getAllAsanas(catalog, state) {
  const builtIn = catalog?.asanas || [];
  const custom = (state?.customAsanas || []).map((a) => ({ ...a, isCustom: true }));
  return [...builtIn, ...custom];
}

export function getAllCategories(catalog, state) {
  const builtIn = catalog?.categories || [];
  const custom = (state?.customCategories || []).map((c) => ({ ...c, isCustom: true }));
  return [...builtIn, ...custom];
}

export function getAsanaProgress(state, asanaId) {
  const raw = state?.asanaProgress?.[asanaId];
  return {
    mastery: raw?.mastery || 'not_explored',
    flags: {
      paused: Boolean(raw?.flags?.paused),
      discomfort: Boolean(raw?.flags?.discomfort),
      needsTeacher: Boolean(raw?.flags?.needsTeacher),
      inFocusList: Boolean(raw?.flags?.inFocusList),
    },
    firstPracticedDate: raw?.firstPracticedDate || '',
    firstIndependentDate: raw?.firstIndependentDate || '',
    firstComfortableDate: raw?.firstComfortableDate || '',
    lastUpdatedDate: raw?.lastUpdatedDate || '',
    notes: raw?.notes || '',
    mediaIds: Array.isArray(raw?.mediaIds) ? raw.mediaIds : [],
    history: Array.isArray(raw?.history) ? raw.history : [],
    imageUserVerified: Boolean(raw?.imageUserVerified),
    customImageMediaId: raw?.customImageMediaId || '',
  };
}

/**
 * Update mastery level non-destructively.
 * Always appends a full snapshot entry to history (never overwrites past entries!).
 * Supports downward mastery adjustments neutrally without labeling as failure.
 */
export function updateAsanaMastery(state, asanaId, newLevel, details = {}) {
  if (!MASTERY_MAP[newLevel]) {
    throw new Error(`無效的掌握程度：${newLevel}`);
  }
  const today = details.date || getTodayTaipeiDate();
  const prev = getAsanaProgress(state, asanaId);
  const prevLevel = prev.mastery;

  const entry = {
    id: generateId('hist'),
    date: today,
    type: 'mastery_update',
    fromMastery: prevLevel,
    toMastery: newLevel,
    propsUsed: details.propsUsed || '',
    tightAreas: details.tightAreas || '',
    leftRightDiff: details.leftRightDiff || '',
    versionCompleted: details.versionCompleted || '',
    bodySensation: details.bodySensation || '',
    teacherAdvice: details.teacherAdvice || '',
    nextFocus: details.nextFocus || '',
    note: details.note || '',
    mediaIds: Array.isArray(details.mediaIds) ? details.mediaIds : [],
    createdAt: new Date().toISOString(),
  };

  let firstPracticedDate = prev.firstPracticedDate;
  if (!firstPracticedDate && newLevel !== 'not_explored') {
    firstPracticedDate = today;
  }

  let firstIndependentDate = prev.firstIndependentDate;
  if (!firstIndependentDate && (newLevel === 'independent' || newLevel === 'comfortable')) {
    firstIndependentDate = today;
  }

  let firstComfortableDate = prev.firstComfortableDate;
  if (!firstComfortableDate && newLevel === 'comfortable') {
    firstComfortableDate = today;
  }

  const nextProgress = {
    ...prev,
    mastery: newLevel,
    firstPracticedDate,
    firstIndependentDate,
    firstComfortableDate,
    lastUpdatedDate: today,
    notes: details.replaceSummaryNote !== undefined ? details.replaceSummaryNote : prev.notes,
    mediaIds: [...new Set([...prev.mediaIds, ...entry.mediaIds])],
    history: [entry, ...prev.history],
  };

  return {
    ...state,
    asanaProgress: {
      ...(state.asanaProgress || {}),
      [asanaId]: nextProgress,
    },
  };
}

/**
 * Add an Asana Progress Journal entry without overwriting previous records.
 */
export function addAsanaJournalEntry(state, asanaId, entryInput) {
  const today = entryInput.date || getTodayTaipeiDate();
  const prev = getAsanaProgress(state, asanaId);
  const targetMastery = entryInput.mastery && MASTERY_MAP[entryInput.mastery] ? entryInput.mastery : prev.mastery;

  const entry = {
    id: generateId('hist'),
    date: today,
    type: 'journal_entry',
    fromMastery: prev.mastery,
    toMastery: targetMastery,
    propsUsed: (entryInput.propsUsed || '').trim(),
    tightAreas: (entryInput.tightAreas || '').trim(),
    leftRightDiff: (entryInput.leftRightDiff || '').trim(),
    versionCompleted: (entryInput.versionCompleted || '').trim(),
    bodySensation: (entryInput.bodySensation || '').trim(),
    teacherAdvice: (entryInput.teacherAdvice || '').trim(),
    nextFocus: (entryInput.nextFocus || '').trim(),
    note: (entryInput.note || '').trim(),
    mediaIds: Array.isArray(entryInput.mediaIds) ? entryInput.mediaIds : [],
    createdAt: new Date().toISOString(),
  };

  let firstPracticedDate = prev.firstPracticedDate || (targetMastery !== 'not_explored' ? today : '');
  let firstIndependentDate = prev.firstIndependentDate || ((targetMastery === 'independent' || targetMastery === 'comfortable') ? today : '');
  let firstComfortableDate = prev.firstComfortableDate || (targetMastery === 'comfortable' ? today : '');

  const nextProgress = {
    ...prev,
    mastery: targetMastery,
    firstPracticedDate,
    firstIndependentDate,
    firstComfortableDate,
    lastUpdatedDate: today,
    mediaIds: [...new Set([...prev.mediaIds, ...entry.mediaIds])],
    history: [entry, ...prev.history].sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.createdAt).localeCompare(String(a.createdAt))),
  };

  return {
    ...state,
    asanaProgress: {
      ...(state.asanaProgress || {}),
      [asanaId]: nextProgress,
    },
  };
}

/**
 * Toggle independent body status flag (NEVER changes mastery level!).
 */
export function toggleAsanaFlag(state, asanaId, flagKey) {
  const prev = getAsanaProgress(state, asanaId);
  const nextVal = !prev.flags[flagKey];
  const today = getTodayTaipeiDate();

  let nextFocusGoals = state.focusGoals || [];
  if (flagKey === 'inFocusList' && nextVal) {
    const exists = nextFocusGoals.some((g) => g.asanaId === asanaId && g.status !== 'completed');
    if (!exists) {
      nextFocusGoals = [
        {
          id: generateId('goal'),
          asanaId,
          goalCategory: 'asana',
          title: '',
          currentLevel: prev.mastery,
          desiredLevel: prev.mastery === 'comfortable' ? 'comfortable' : 'independent',
          startDate: today,
          reviewDate: addDaysISO(today, 60),
          practiceFocus: '',
          teacherAdvice: '',
          latestProgress: '',
          relatedAsanaIds: [],
          mediaIds: [],
          updates: [],
          status: 'active',
          createdAt: new Date().toISOString(),
        },
        ...nextFocusGoals,
      ];
    }
  }

  return {
    ...state,
    focusGoals: nextFocusGoals,
    asanaProgress: {
      ...(state.asanaProgress || {}),
      [asanaId]: {
        ...prev,
        flags: { ...prev.flags, [flagKey]: nextVal },
        lastUpdatedDate: today,
      },
    },
  };
}

/**
 * Add or update a Yoga Practice Session.
 * Strict rule (Section 7):
 * - Only date & durationMinutes are required.
 * - Adding practiced poses NEVER automatically increases their mastery level!
 *   (Only fills firstPracticedDate if currently empty.)
 */
export function upsertPracticeSession(state, input) {
  const date = String(input.date || '').trim();
  const durationMinutes = Number(input.durationMinutes);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error('請選擇有效的練習日期（YYYY-MM-DD）');
  }
  if (!Number.isFinite(durationMinutes) || durationMinutes <= 0 || durationMinutes > 600) {
    throw new Error('請輸入合理的練習時間長度（1 至 600 分鐘）');
  }

  const nowIso = new Date().toISOString();
  const existingIdx = input.id ? (state.practiceSessions || []).findIndex((s) => s.id === input.id) : -1;
  const session = {
    id: input.id || generateId('sess'),
    date,
    durationMinutes: Math.round(durationMinutes),
    startTime: String(input.startTime || '').trim(),
    practiceType: String(input.practiceType || '').trim(),
    teacher: String(input.teacher || '').trim(),
    location: String(input.location || '').trim(),
    intensity: String(input.intensity || '').trim(),
    practicedAsanaIds: Array.isArray(input.practicedAsanaIds) ? [...new Set(input.practicedAsanaIds)] : [],
    highlightAsanaIds: Array.isArray(input.highlightAsanaIds) ? [...new Set(input.highlightAsanaIds)] : [],
    bodyFeeling: String(input.bodyFeeling || '').trim(),
    moodChange: String(input.moodChange || '').trim(),
    notes: String(input.notes || '').trim(),
    mediaIds: Array.isArray(input.mediaIds) ? [...new Set(input.mediaIds)] : [],
    createdAt: existingIdx >= 0 ? state.practiceSessions[existingIdx].createdAt : nowIso,
    updatedAt: nowIso,
  };

  const nextSessions = [...(state.practiceSessions || [])];
  if (existingIdx >= 0) nextSessions[existingIdx] = session;
  else nextSessions.push(session);
  nextSessions.sort((a, b) => b.date.localeCompare(a.date) || (b.startTime || '').localeCompare(a.startTime || '') || (b.createdAt || '').localeCompare(a.createdAt || ''));

  // Only record earliest practiced date without ever auto-upgrading mastery level
  const nextProgress = { ...(state.asanaProgress || {}) };
  const touchedPoses = [...new Set([...session.practicedAsanaIds, ...session.highlightAsanaIds])];
  for (const aid of touchedPoses) {
    const p = getAsanaProgress(state, aid);
    if (!p.firstPracticedDate || date < p.firstPracticedDate) {
      nextProgress[aid] = { ...p, firstPracticedDate: date };
    }
  }

  // Update yogaStartDate automatically if empty or earlier session added
  const currentStart = state.settings?.yogaStartDate || '';
  const nextStart = !currentStart || date < currentStart ? date : currentStart;

  return {
    ...state,
    settings: { ...(state.settings || {}), yogaStartDate: nextStart },
    practiceSessions: nextSessions,
    asanaProgress: nextProgress,
  };
}

export function deletePracticeSession(state, sessionId) {
  return {
    ...state,
    practiceSessions: (state.practiceSessions || []).filter((s) => s.id !== sessionId),
  };
}

/**
 * Record Body Awareness check-in for a body region (non-destructive history, never medical diagnosis).
 */
export function recordBodyAwareness(state, regionId, entryInput) {
  const date = entryInput.date || getTodayTaipeiDate();
  const prev = state.bodyAwareness?.[regionId] || { current: null, history: [], mediaIds: [] };
  const record = {
    id: generateId('body'),
    date,
    leftRightDiff: (entryInput.leftRightDiff || '').trim(),
    mobilityScore: clampScore(entryInput.mobilityScore),
    tightnessScore: clampScore(entryInput.tightnessScore),
    stabilityScore: clampScore(entryInput.stabilityScore),
    strengthScore: clampScore(entryInput.strengthScore),
    discomfort: Boolean(entryInput.discomfort),
    discomfortNote: (entryInput.discomfortNote || '').trim(),
    recentImprovement: (entryInput.recentImprovement || '').trim(),
    notes: (entryInput.notes || '').trim(),
    metricLabel: (entryInput.metricLabel || '').trim(),
    metricValue: (entryInput.metricValue || '').trim(),
    metricMethod: (entryInput.metricMethod || '').trim(),
    mediaIds: Array.isArray(entryInput.mediaIds) ? entryInput.mediaIds : [],
    createdAt: new Date().toISOString(),
  };

  return {
    ...state,
    bodyAwareness: {
      ...(state.bodyAwareness || {}),
      [regionId]: {
        current: record,
        history: [record, ...(prev.history || [])],
        mediaIds: [...new Set([...(prev.mediaIds || []), ...record.mediaIds])],
      },
    },
  };
}

function clampScore(v) {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(1, Math.min(5, Math.round(n))) : null;
}

/**
 * Compute Practice Statistics across Daily / Weekly / Monthly / Yearly / All-Time
 */
export function computePracticeStats(state, refDateStr = getTodayTaipeiDate()) {
  const sessions = state?.practiceSessions || [];
  const refYear = refDateStr.slice(0, 4);
  const refMonth = refDateStr.slice(0, 7);

  // Monday of current week
  const refDate = parseIsoDate(refDateStr);
  const dow = (refDate.getDay() + 6) % 7; // Mon=0 .. Sun=6
  const weekStartStr = formatIsoDate(new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate() - dow));
  const weekEndStr = formatIsoDate(new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate() + (6 - dow)));

  let totalMinutes = 0;
  let yearMinutes = 0;
  let monthMinutes = 0;
  let weekSessions = 0;
  let weekMinutes = 0;
  let monthSessions = 0;
  let yearSessions = 0;

  const dailyMinutes = {};
  const monthlyMinutes = {};
  const yearlyMinutes = {};
  const poseFreq = {};
  const allDays = new Set();

  for (const s of sessions) {
    const mins = Number(s.durationMinutes || 0);
    const d = s.date || '';
    const y = d.slice(0, 4);
    const m = d.slice(0, 7);

    totalMinutes += mins;
    if (d) {
      allDays.add(d);
      dailyMinutes[d] = (dailyMinutes[d] || 0) + mins;
      monthlyMinutes[m] = (monthlyMinutes[m] || 0) + mins;
      yearlyMinutes[y] = (yearlyMinutes[y] || 0) + mins;
    }
    if (y === refYear) {
      yearMinutes += mins;
      yearSessions += 1;
    }
    if (m === refMonth) {
      monthMinutes += mins;
      monthSessions += 1;
    }
    if (d >= weekStartStr && d <= weekEndStr) {
      weekSessions += 1;
      weekMinutes += mins;
    }
    for (const aid of (s.practicedAsanaIds || [])) {
      poseFreq[aid] = (poseFreq[aid] || 0) + 1;
    }
  }

  return {
    refDateStr,
    refYear,
    refMonth,
    totalMinutes,
    totalHours: round1(totalMinutes / 60),
    totalSessions: sessions.length,
    totalPracticeDays: allDays.size,
    yearMinutes,
    yearHours: round1(yearMinutes / 60),
    yearSessions,
    monthMinutes,
    monthHours: round1(monthMinutes / 60),
    monthSessions,
    weekSessions,
    weekMinutes,
    dailyMinutes,
    monthlyMinutes,
    yearlyMinutes,
    poseFreq,
  };
}

/**
 * Compute My Yoga Atlas metrics strictly from actual user records (never placeholder numbers!).
 */
export function computeAtlasMetrics(catalog, state, refDateStr = getTodayTaipeiDate()) {
  const asanas = getAllAsanas(catalog, state);
  const categories = getAllCategories(catalog, state);
  const refYear = refDateStr.slice(0, 4);
  const practiceStats = computePracticeStats(state, refDateStr);

  const counts = {
    total: asanas.length,
    evaluated: 0,
    practiced: 0,
    not_explored: 0,
    learning: 0,
    with_support: 0,
    independent: 0,
    comfortable: 0,
    independentOrAbove: 0,
    focusList: 0,
    paused: 0,
    discomfort: 0,
    needsTeacher: 0,
    renderedImages: 0,
    userVerifiedImages: 0,
  };

  const recentlyMastered = [];
  const yearMastered = [];

  for (const a of asanas) {
    const p = getAsanaProgress(state, a.id);
    const m = p.mastery;
    counts[m] = (counts[m] || 0) + 1;

    if (m !== 'not_explored' || p.lastUpdatedDate) counts.evaluated++;
    if (m !== 'not_explored' || p.firstPracticedDate || practiceStats.poseFreq[a.id]) counts.practiced++;
    if (m === 'independent' || m === 'comfortable') counts.independentOrAbove++;
    if (p.flags.inFocusList) counts.focusList++;
    if (p.flags.paused) counts.paused++;
    if (p.flags.discomfort) counts.discomfort++;
    if (p.flags.needsTeacher) counts.needsTeacher++;
    if (a.image || p.customImageMediaId) counts.renderedImages++;
    if (p.imageUserVerified) counts.userVerifiedImages++;

    if (p.firstComfortableDate || p.firstIndependentDate) {
      const latestDate = p.firstComfortableDate || p.firstIndependentDate;
      recentlyMastered.push({ asana: a, progress: p, achievedDate: latestDate, level: p.firstComfortableDate ? 'comfortable' : 'independent' });
      if (latestDate.startsWith(refYear)) {
        yearMastered.push({ asana: a, progress: p, achievedDate: latestDate, level: p.firstComfortableDate ? 'comfortable' : 'independent' });
      }
    }
  }

  recentlyMastered.sort((a, b) => b.achievedDate.localeCompare(a.achievedDate));
  yearMastered.sort((a, b) => b.achievedDate.localeCompare(a.achievedDate));

  const categoryBreakdown = categories.map((cat) => {
    const inCat = asanas.filter((a) => (a.categories || []).includes(cat.id));
    let comfortable = 0;
    let independent = 0;
    let learningOrSupport = 0;
    for (const a of inCat) {
      const m = getAsanaProgress(state, a.id).mastery;
      if (m === 'comfortable') comfortable++;
      else if (m === 'independent') independent++;
      else if (m === 'learning' || m === 'with_support') learningOrSupport++;
    }
    return {
      category: cat,
      total: inCat.length,
      comfortable,
      independent,
      independentOrAbove: comfortable + independent,
      learningOrSupport,
    };
  });

  const asanaById = Object.fromEntries(asanas.map((a) => [a.id, a]));
  const mostPracticed = Object.entries(practiceStats.poseFreq)
    .map(([id, count]) => ({ asana: asanaById[id], count }))
    .filter((x) => x.asana)
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return {
    counts,
    categoryBreakdown,
    recentlyMastered: recentlyMastered.slice(0, 8),
    yearMastered,
    mostPracticed,
  };
}

/**
 * Reconstruct historical mastery state as of any target date (for Period Comparison in Timeline).
 */
export function reconstructMasteryAtDate(catalog, state, cutoffDateStr) {
  const asanas = getAllAsanas(catalog, state);
  const snapshot = {};
  const counts = { not_explored: 0, learning: 0, with_support: 0, independent: 0, comfortable: 0 };

  for (const a of asanas) {
    const p = getAsanaProgress(state, a.id);
    // Find latest history entry on or before cutoffDateStr
    const eligible = (p.history || [])
      .filter((h) => h.date && h.date <= cutoffDateStr && h.toMastery)
      .sort((x, y) => y.date.localeCompare(x.date) || (y.createdAt || '').localeCompare(x.createdAt || ''));

    let level = 'not_explored';
    if (eligible.length > 0) {
      level = eligible[0].toMastery;
    } else if (p.firstComfortableDate && p.firstComfortableDate <= cutoffDateStr) {
      level = 'comfortable';
    } else if (p.firstIndependentDate && p.firstIndependentDate <= cutoffDateStr) {
      level = 'independent';
    } else if (p.firstPracticedDate && p.firstPracticedDate <= cutoffDateStr && p.lastUpdatedDate <= cutoffDateStr) {
      level = p.mastery;
    }
    snapshot[a.id] = level;
    counts[level] = (counts[level] || 0) + 1;
  }

  const sessionsUntil = (state.practiceSessions || []).filter((s) => s.date && s.date <= cutoffDateStr);
  const totalMinutes = sessionsUntil.reduce((acc, s) => acc + Number(s.durationMinutes || 0), 0);

  return {
    date: cutoffDateStr,
    snapshot,
    counts,
    totalHours: round1(totalMinutes / 60),
    totalSessions: sessionsUntil.length,
  };
}

export function comparePeriods(catalog, state, dateA, dateB) {
  const start = dateA <= dateB ? dateA : dateB;
  const end = dateA <= dateB ? dateB : dateA;
  const a = reconstructMasteryAtDate(catalog, state, start);
  const b = reconstructMasteryAtDate(catalog, state, end);
  const asanas = getAllAsanas(catalog, state);

  const newlyComfortable = [];
  const newlyIndependent = [];
  const newlyExplored = [];

  for (const pose of asanas) {
    const la = MASTERY_MAP[a.snapshot[pose.id]]?.order ?? 0;
    const lb = MASTERY_MAP[b.snapshot[pose.id]]?.order ?? 0;
    if (lb > la) {
      if (lb === 4 && la < 4) newlyComfortable.push(pose);
      else if (lb === 3 && la < 3) newlyIndependent.push(pose);
      else if (la === 0 && lb > 0) newlyExplored.push(pose);
    }
  }

  return {
    dateA: start,
    dateB: end,
    stateA: a,
    stateB: b,
    hoursDelta: round1(b.totalHours - a.totalHours),
    sessionsDelta: b.totalSessions - a.totalSessions,
    comfortableDelta: b.counts.comfortable - a.counts.comfortable,
    independentDelta: (b.counts.independent + b.counts.comfortable) - (a.counts.independent + a.counts.comfortable),
    newlyComfortable,
    newlyIndependent,
    newlyExplored,
  };
}

/**
 * Automatically build chronological Yoga Journey Timeline (Section 11)
 */
export function computeTimelineEvents(catalog, state) {
  const events = [];
  const asanas = getAllAsanas(catalog, state);
  const asanaById = Object.fromEntries(asanas.map((a) => [a.id, a]));
  const sessionsAsc = [...(state.practiceSessions || [])].sort((a, b) => a.date.localeCompare(b.date));

  // 1. Start date
  const earliestSessionDate = sessionsAsc[0]?.date || '';
  const startDate = state.settings?.yogaStartDate || earliestSessionDate;
  if (startDate) {
    events.push({
      id: 'tl_start',
      date: startDate,
      kind: 'milestone',
      badge: '旅程起點',
      title: '開始記錄自己的瑜伽旅程',
      desc: '踏上瑜伽墊，以溫和覺察陪伴身體長期成長。',
    });
  }

  // 2. Cumulative Hour Milestones (10, 50, 100, 200, 500 hours)
  let accMin = 0;
  const reachedMilestones = new Set();
  for (const s of sessionsAsc) {
    accMin += Number(s.durationMinutes || 0);
    const hrs = accMin / 60;
    for (const m of HOUR_MILESTONES) {
      if (!reachedMilestones.has(m) && hrs >= m) {
        reachedMilestones.add(m);
        events.push({
          id: `tl_hr_${m}`,
          date: s.date,
          kind: 'milestone',
          badge: `${m} 小時里程碑`,
          title: `累積瑜伽練習達 ${m} 小時`,
          desc: `透過一次次踏上墊子累積而成（當日課程：${s.practiceType || '瑜伽練習'} ${s.durationMinutes} 分鐘）。`,
        });
      }
    }
  }

  // 3. First Independent & First Comfortable Poses
  for (const a of asanas) {
    const p = getAsanaProgress(state, a.id);
    if (p.firstIndependentDate) {
      events.push({
        id: `tl_ind_${a.id}`,
        date: p.firstIndependentDate,
        kind: 'asana',
        asanaId: a.id,
        badge: '可獨立完成',
        title: `首次可獨立完成「${a.zhName}」`,
        desc: `${a.enName} · ${a.sanskritName}`,
        mediaIds: p.mediaIds.slice(0, 2),
      });
    }
    if (p.firstComfortableDate) {
      events.push({
        id: `tl_comf_${a.id}`,
        date: p.firstComfortableDate,
        kind: 'milestone',
        asanaId: a.id,
        badge: '穩定輕鬆完成',
        title: `首次穩定且輕鬆完成「${a.zhName}」`,
        desc: `${a.enName} · ${a.sanskritName}`,
        mediaIds: p.mediaIds.slice(0, 2),
      });
    }
  }

  // 4. Body Awareness Improvements
  const regionMap = Object.fromEntries((catalog?.bodyRegions || []).map((r) => [r.id, r]));
  for (const [regionId, data] of Object.entries(state.bodyAwareness || {})) {
    const regionZh = regionMap[regionId]?.zh || regionId;
    for (const h of (data.history || [])) {
      if (h.recentImprovement) {
        events.push({
          id: `tl_body_${h.id}`,
          date: h.date,
          kind: 'body',
          badge: `身體變化 · ${regionZh}`,
          title: `${regionZh}感受改善紀錄`,
          desc: h.recentImprovement,
          mediaIds: h.mediaIds || [],
        });
      }
    }
  }

  // 5. Saved Atlas Snapshots
  for (const snap of (state.atlasSnapshots || [])) {
    events.push({
      id: `tl_snap_${snap.id}`,
      date: snap.date,
      kind: 'snapshot',
      badge: '能力地圖快照',
      title: snap.label || `${snap.date} 能力地圖快照`,
      desc: `累積 ${snap.totalHours} 小時｜輕鬆掌握 ${snap.comfortable} 式｜獨立完成 ${snap.independent} 式${snap.note ? `｜${snap.note}` : ''}`,
    });
  }

  // 6. Practice Reflections with photos or memorable notes
  for (const s of sessionsAsc) {
    if ((s.mediaIds && s.mediaIds.length > 0) || (s.notes && s.notes.length >= 18)) {
      const hi = (s.highlightAsanaIds || []).map((id) => asanaById[id]?.zhName).filter(Boolean);
      events.push({
        id: `tl_sess_${s.id}`,
        date: s.date,
        kind: 'reflection',
        badge: s.practiceType || '練習心得',
        title: `${s.durationMinutes} 分鐘練習筆記${hi.length ? ` · ${hi.slice(0, 2).join('、')}` : ''}`,
        desc: s.notes || s.bodyFeeling || '',
        mediaIds: s.mediaIds || [],
      });
    }
  }

  events.sort((a, b) => b.date.localeCompare(a.date));
  return {
    events,
    reachedMilestones: [...reachedMilestones],
    nextMilestone: HOUR_MILESTONES.find((m) => !reachedMilestones.has(m)) || null,
  };
}

/**
 * Monday-first Calendar Month Grid (matching Kiki OS Life Blueprint)
 */
export function buildCalendarMonthGrid(year, month, sessions = [], plannedEvents = [], todayStr = getTodayTaipeiDate()) {
  const firstDay = new Date(year, month - 1, 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  const startOffset = (firstDay.getDay() + 6) % 7; // Mon=0 .. Sun=6
  const totalCells = startOffset + daysInMonth > 35 ? 42 : 35;

  const byDateSessions = {};
  for (const s of sessions) {
    if (!byDateSessions[s.date]) byDateSessions[s.date] = [];
    byDateSessions[s.date].push(s);
  }
  const byDatePlanned = {};
  for (const ev of plannedEvents) {
    if (!byDatePlanned[ev.date]) byDatePlanned[ev.date] = [];
    byDatePlanned[ev.date].push(ev);
  }

  const cells = [];
  for (let i = 0; i < totalCells; i++) {
    const d = new Date(year, month - 1, 1 - startOffset + i);
    const dateStr = formatIsoDate(d);
    const daySessions = byDateSessions[dateStr] || [];
    const totalMinutes = daySessions.reduce((acc, x) => acc + Number(x.durationMinutes || 0), 0);
    const planned = byDatePlanned[dateStr] || [];
    cells.push({
      dateStr,
      day: d.getDate(),
      isCurrentMonth: d.getFullYear() === year && (d.getMonth() + 1) === month,
      isToday: dateStr === todayStr,
      sessions: daySessions,
      totalMinutes,
      planned,
    });
  }
  return cells;
}

/**
 * Build Annual Practice Heatmap cells for a given year (Monday-first weeks, no negative streak labels).
 */
export function buildAnnualHeatmap(year, dailyMinutes = {}) {
  const jan1 = new Date(year, 0, 1);
  const dec31 = new Date(year, 11, 31);
  const startOffset = (jan1.getDay() + 6) % 7;
  const start = new Date(year, 0, 1 - startOffset);
  const endOffset = (7 - ((dec31.getDay() + 6) % 7) - 1 + 7) % 7;
  const end = new Date(year, 11, 31 + endOffset);

  const cells = [];
  for (let cur = new Date(start); cur <= end; cur.setDate(cur.getDate() + 1)) {
    const dateStr = formatIsoDate(cur);
    const inYear = cur.getFullYear() === year;
    const mins = inYear ? (dailyMinutes[dateStr] || 0) : 0;
    let level = 0;
    if (mins >= 90) level = 4;
    else if (mins >= 60) level = 3;
    else if (mins >= 30) level = 2;
    else if (mins > 0) level = 1;
    cells.push({ dateStr, inYear, minutes: mins, level });
  }
  return cells;
}

/**
 * RFC 5545 .ics parser for optional Google Calendar yoga schedules.
 * Events are strictly tagged as planned (scheduled) and NEVER auto-completed.
 */
export function parseIcsYogaEvents(icsText, keywords = ['瑜伽', '瑜珈', 'yoga']) {
  const unfolded = String(icsText || '').replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '');
  const blocks = unfolded.split('BEGIN:VEVENT').slice(1);
  const kwLower = (keywords || []).map((k) => k.toLowerCase()).filter(Boolean);
  const events = [];

  for (const block of blocks) {
    const body = block.split('END:VEVENT')[0] || '';
    const summary = extractIcsProp(body, 'SUMMARY');
    const dtStart = extractIcsProp(body, 'DTSTART');
    const dtEnd = extractIcsProp(body, 'DTEND');
    const location = extractIcsProp(body, 'LOCATION');
    const uid = extractIcsProp(body, 'UID');

    if (!summary || !dtStart) continue;
    const lowerSummary = summary.toLowerCase();
    if (kwLower.length > 0 && !kwLower.some((k) => lowerSummary.includes(k))) continue;

    const m = dtStart.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/);
    if (!m) continue;
    const date = `${m[1]}-${m[2]}-${m[3]}`;
    const startTime = m[4] ? `${m[4]}:${m[5]}` : '';

    let durationMinutes = 60;
    const mEnd = (dtEnd || '').match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})/);
    if (m[4] && mEnd) {
      const sMin = Number(m[4]) * 60 + Number(m[5]);
      const eMin = Number(mEnd[4]) * 60 + Number(mEnd[5]);
      if (eMin > sMin && eMin - sMin <= 360) durationMinutes = eMin - sMin;
    }

    events.push({
      id: uid || `cal_${date}_${summary.slice(0, 12)}`,
      date,
      startTime,
      durationMinutes,
      title: summary,
      location: location || '',
      status: 'scheduled', // NEVER auto-marked completed!
    });
  }

  return events.sort((a, b) => a.date.localeCompare(b.date));
}

function extractIcsProp(block, name) {
  const re = new RegExp(`^${name}(?:;[^:]*)?:(.*)$`, 'mi');
  const m = block.match(re);
  return m ? m[1].trim().replace(/\\,/g, ',').replace(/\\n/g, ' ') : '';
}

export function addDaysISO(isoDate, deltaDays) {
  const d = parseIsoDate(isoDate);
  d.setDate(d.getDate() + deltaDays);
  return formatIsoDate(d);
}

export function parseIsoDate(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatIsoDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function round1(n) {
  return Math.round(n * 10) / 10;
}
