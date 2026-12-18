/**
 * Yoga Journey — Comprehensive Unit Tests (Node Built-in Test Runner)
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { createDefaultUserState } from '../js/config.js';
import {
  getAllAsanas,
  getAsanaProgress,
  updateAsanaMastery,
  addAsanaJournalEntry,
  toggleAsanaFlag,
  upsertPracticeSession,
  deletePracticeSession,
  recordBodyAwareness,
  computePracticeStats,
  computeAtlasMetrics,
  computeTimelineEvents,
  comparePeriods,
  buildCalendarMonthGrid,
  parseIcsYogaEvents,
} from '../js/engine.js';
import { mergeYogaStates } from '../js/sync.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'asanas.json'), 'utf8'));

test('Zero-pre-mastery invariant: fresh user starts with 0 mastered poses and all poses Not Yet Explored', () => {
  const state = createDefaultUserState();
  const atlas = computeAtlasMetrics(catalog, state, '2026-12-18');
  assert.equal(atlas.counts.total, 130);
  assert.equal(atlas.counts.not_explored, 130);
  assert.equal(atlas.counts.comfortable, 0);
  assert.equal(atlas.counts.independent, 0);
  assert.equal(atlas.counts.practiced, 0);
  assert.equal(atlas.counts.evaluated, 0);
});

test('Mastery updates preserve append-only history, record milestone dates, and allow neutral dips', () => {
  let state = createDefaultUserState();
  const pose = getAllAsanas(catalog, state).find((a) => a.slug === 'supta-virasana');
  assert.ok(pose, 'Reclining Hero Pose (supta-virasana) must exist');

  state = updateAsanaMastery(state, pose.id, 'with_support', { date: '2026-06-01', propsUsed: '抱枕一顆', note: '初次嘗試' });
  state = updateAsanaMastery(state, pose.id, 'independent', { date: '2026-09-15', note: '無抱枕完成' });
  state = updateAsanaMastery(state, pose.id, 'comfortable', { date: '2026-11-20', note: '呼吸輕鬆自然' });
  // Temporary dip should be recorded neutrally without deleting prior history or milestone dates
  state = updateAsanaMastery(state, pose.id, 'with_support', { date: '2026-12-10', note: '右股四頭較緊，改回抱枕輔助' });

  const prog = getAsanaProgress(state, pose.id);
  assert.equal(prog.mastery, 'with_support');
  assert.equal(prog.firstPracticedDate, '2026-06-01');
  assert.equal(prog.firstIndependentDate, '2026-09-15');
  assert.equal(prog.firstComfortableDate, '2026-11-20');
  assert.equal(prog.history.length, 4);
  assert.equal(prog.history[0].toMastery, 'with_support');
  assert.equal(prog.history[0].fromMastery, 'comfortable');
});

test('Body status flags stay strictly separate from mastery level', () => {
  let state = createDefaultUserState();
  const id = catalog.asanas[0].id;
  state = updateAsanaMastery(state, id, 'comfortable', { date: '2026-10-01' });
  state = toggleAsanaFlag(state, id, 'paused');
  state = toggleAsanaFlag(state, id, 'discomfort');
  state = toggleAsanaFlag(state, id, 'needsTeacher');
  state = toggleAsanaFlag(state, id, 'inFocusList');

  const prog = getAsanaProgress(state, id);
  assert.equal(prog.mastery, 'comfortable'); // Unchanged by flags!
  assert.equal(prog.flags.paused, true);
  assert.equal(prog.flags.discomfort, true);
  assert.equal(prog.flags.needsTeacher, true);
  assert.equal(prog.flags.inFocusList, true);
  assert.equal(state.focusGoals.length, 1);
});

test('Minimalist Practice Journal accepts date + duration only, allows multi-session days, and NEVER auto-upgrades mastery', () => {
  let state = createDefaultUserState();
  const tree = catalog.asanas.find((a) => a.slug === 'vrksasana');

  // 5-second minimal entry
  state = upsertPracticeSession(state, { date: '2026-12-18', durationMinutes: 60 });
  // Second session same day with practiced pose attached
  state = upsertPracticeSession(state, {
    date: '2026-12-18',
    durationMinutes: 30,
    practiceType: 'Yin Yoga',
    practicedAsanaIds: [tree.id],
  });

  const stats = computePracticeStats(state, '2026-12-18');
  assert.equal(stats.totalSessions, 2);
  assert.equal(stats.totalPracticeDays, 1);
  assert.equal(stats.dailyMinutes['2026-12-18'], 90);
  assert.equal(stats.totalHours, 1.5);

  // Mastery must remain not_explored even though practicedAsanaIds included tree!
  const treeProg = getAsanaProgress(state, tree.id);
  assert.equal(treeProg.mastery, 'not_explored');
  assert.equal(treeProg.firstPracticedDate, '2026-12-18');

  // Calendar grid reflects 90 min across 2 sessions on 2026-12-18
  const grid = buildCalendarMonthGrid(2026, 12, state.practiceSessions, [], '2026-12-18');
  const dec18 = grid.find((c) => c.dateStr === '2026-12-18');
  assert.equal(dec18.totalMinutes, 90);
  assert.equal(dec18.sessions.length, 2);

  // Delete one session
  state = deletePracticeSession(state, state.practiceSessions[0].id);
  assert.equal(state.practiceSessions.length, 1);
});

test('Period comparison engine and automatic hour milestones work accurately', () => {
  let state = createDefaultUserState();
  const poseA = catalog.asanas[0];
  const poseB = catalog.asanas[1];

  // Add 10 hours across dates (10 × 60 min)
  for (let i = 1; i <= 10; i++) {
    state = upsertPracticeSession(state, {
      date: `2026-08-${String(i).padStart(2, '0')}`,
      durationMinutes: 60,
      practiceType: 'Vinyasa Yoga',
    });
  }
  state = addAsanaJournalEntry(state, poseA.id, { date: '2026-08-05', mastery: 'learning' });
  state = addAsanaJournalEntry(state, poseA.id, { date: '2026-11-10', mastery: 'comfortable' });
  state = addAsanaJournalEntry(state, poseB.id, { date: '2026-11-15', mastery: 'independent' });
  state = recordBodyAwareness(state, 'hips', { date: '2026-11-20', recentImprovement: '右髖開展放鬆許多', mobilityScore: 4 });

  const cmp = comparePeriods(catalog, state, '2026-08-10', '2026-12-18');
  assert.equal(cmp.comfortableDelta, 1);
  assert.equal(cmp.independentDelta, 2);
  assert.equal(cmp.newlyComfortable.length, 1);
  assert.equal(cmp.newlyIndependent.length, 1);

  const tl = computeTimelineEvents(catalog, state);
  assert.ok(tl.reachedMilestones.includes(10), '10h milestone reached');
  assert.ok(tl.events.some((e) => e.id === 'tl_hr_10'));
  assert.ok(tl.events.some((e) => e.kind === 'body'));
});

test('ICS Google Calendar parser filters yoga classes and NEVER marks them completed', () => {
  const ics = [
    'BEGIN:VCALENDAR',
    'BEGIN:VEVENT',
    'UID:ev1',
    'SUMMARY:Hatha 瑜伽課',
    'DTSTART:20261220T190000',
    'DTEND:20261220T200000',
    'LOCATION:Space Yoga',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'UID:ev2',
    'SUMMARY:牙醫回診',
    'DTSTART:20261221T140000',
    'DTEND:20261221T150000',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const events = parseIcsYogaEvents(ics);
  assert.equal(events.length, 1);
  assert.equal(events[0].title, 'Hatha 瑜伽課');
  assert.equal(events[0].durationMinutes, 60);
  assert.equal(events[0].status, 'scheduled');
});

test('Cloud sync merge preserves non-overlapping sessions and combined pose history', () => {
  let local = createDefaultUserState();
  let remote = createDefaultUserState();
  const id = catalog.asanas[0].id;

  local = upsertPracticeSession(local, { id: 's1', date: '2026-12-01', durationMinutes: 45 });
  local = updateAsanaMastery(local, id, 'learning', { date: '2026-12-01' });
  local.updatedAt = '2026-12-10T10:00:00Z';

  remote = upsertPracticeSession(remote, { id: 's2', date: '2026-12-05', durationMinutes: 60 });
  remote = updateAsanaMastery(remote, id, 'independent', { date: '2026-12-08' });
  remote.updatedAt = '2026-12-11T10:00:00Z';

  const merged = mergeYogaStates(local, remote);
  assert.equal(merged.practiceSessions.length, 2);
  assert.equal(merged.asanaProgress[id].mastery, 'independent');
  assert.equal(merged.asanaProgress[id].history.length, 2);
});
