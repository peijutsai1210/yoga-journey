/**
 * Yoga Journey — Personal Yoga Growth Map (Kiki OS Subsystem)
 * Main Application Controller
 */
import {
  APP_CONFIG,
  NAV_ITEMS,
  MASTERY_MAP,
  generateId,
  getTodayTaipeiDate,
} from './config.js';
import {
  LocalVault,
  triggerFileDownload,
  buildPracticeCsv,
  buildAtlasCsv,
} from './storage.js';
import { CloudSyncManager } from './sync.js';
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
  parseIcsYogaEvents,
  addDaysISO,
} from './engine.js';
import { escHtml, NAV_ICONS, hydrateAsyncMedia } from './ui_helpers.js';
import { renderOverviewView, renderLibraryView, renderAtlasView } from './views_primary.js';
import { renderBodyMapView, renderJournalView, renderCalendarView } from './views_practice.js';
import { renderFocusListView, renderTimelineView, renderSettingsView } from './views_growth.js';
import { renderQuickLogModal, renderAsanaDetailModal, renderCustomAsanaModal } from './modals.js';

const todayInit = getTodayTaipeiDate();
const [initY, initM] = todayInit.split('-').map(Number);

const app = {
  catalog: null,
  state: null,
  vault: new LocalVault(),
  sync: new CloudSyncManager(),
  ui: {
    view: 'overview',
    modal: null, // { type: 'quick-log' | 'asana' | 'custom-asana', ... }
    library: {
      search: '',
      status: 'all',
      category: 'all',
      bodyPart: 'all',
      difficulty: 'all',
      sort: 'rendered_first',
      viewMode: 'grid',
    },
    selectedBodyRegion: 'hips',
    journalFilterType: 'all',
    calendarYear: initY,
    calendarMonth: initM,
    calendarSelectedDate: todayInit,
    comparePreset: '3m',
    compareDateA: addDaysISO(todayInit, -90),
    compareDateB: todayInit,
    photoCompareLeft: '',
    photoCompareRight: '',
  },
};

/* ---------- Boot Sequence ---------- */
async function boot() {
  await app.vault.init();
  const [catalogRes, loadedState] = await Promise.all([
    fetch(APP_CONFIG.catalogUrl).then((r) => {
      if (!r.ok) throw new Error('無法載入體式圖鑑資料庫 data/asanas.json');
      return r.json();
    }),
    app.vault.loadState(),
  ]);
  app.catalog = catalogRes;
  app.state = loadedState;

  bindGlobalEvents();
  renderAll();
}

async function commitState(nextState, toastMsg = '') {
  app.state = await app.vault.saveState(nextState);
  renderAll();
  if (toastMsg) showToast(toastMsg);
}

/* ---------- Rendering ---------- */
function renderAll() {
  renderChrome();
  renderPage();
  renderModal();
}

function renderChrome() {
  // Back to Kiki OS URL
  const backLink = document.getElementById('kiki-back-link');
  if (backLink && app.state?.settings?.kikiOsUrl) {
    backLink.href = app.state.settings.kikiOsUrl;
  }

  // Sidebar navigation
  const navEl = document.getElementById('sidebar-nav');
  const atlas = computeAtlasMetrics(app.catalog, app.state);
  const sessionsCount = (app.state.practiceSessions || []).length;
  const activeFocusCount = (app.state.focusGoals || []).filter((g) => g.status !== 'completed').length;

  navEl.innerHTML = NAV_ITEMS.map((item) => {
    let badge = '';
    if (item.id === 'library') badge = String(atlas.counts.total);
    else if (item.id === 'journal' && sessionsCount > 0) badge = String(sessionsCount);
    else if (item.id === 'focus' && activeFocusCount > 0) badge = String(activeFocusCount);
    return `
      <button type="button" class="nav-item ${app.ui.view === item.id ? 'active' : ''}" data-action="nav" data-view="${item.id}">
        <span class="nav-item-icon">${NAV_ICONS[item.icon] || ''}</span>
        <span class="nav-item-labels">
          <span class="nav-item-zh">${escHtml(item.zh)}</span>
          <span class="nav-item-en">${escHtml(item.en)}</span>
        </span>
        ${badge ? `<span class="nav-badge">${badge}</span>` : ''}
      </button>
    `;
  }).join('');

  // Topbar title
  const curNav = NAV_ITEMS.find((n) => n.id === app.ui.view) || NAV_ITEMS[0];
  document.getElementById('topbar-crumb').textContent = `KIKI OS · YOGA JOURNEY · ${curNav.en.toUpperCase()}`;
  document.getElementById('topbar-title').textContent = `${curNav.en}｜${curNav.zh}`;

  // Mobile bottom nav highlight
  document.querySelectorAll('[data-mbn]').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-mbn') === app.ui.view);
  });

  // Sync status pill
  const syncPill = document.getElementById('sidebar-sync-pill');
  const session = app.sync.getSession();
  syncPill.innerHTML = session
    ? `<span class="sync-dot synced"></span><span>Supabase 已連結 · ${escHtml(session.user?.email?.split('@')[0] || 'Kiki')}</span>`
    : `<span class="sync-dot local"></span><span>本機 IndexedDB 安全儲存</span>`;
}

function renderPage() {
  const root = document.getElementById('page-content');
  let html = '';
  switch (app.ui.view) {
    case 'overview': html = renderOverviewView(app); break;
    case 'library': html = renderLibraryView(app); break;
    case 'atlas': html = renderAtlasView(app); break;
    case 'bodymap': html = renderBodyMapView(app); break;
    case 'journal': html = renderJournalView(app); break;
    case 'calendar': html = renderCalendarView(app); break;
    case 'focus': html = renderFocusListView(app); break;
    case 'timeline': html = renderTimelineView(app); break;
    case 'settings': html = renderSettingsView(app); break;
    default: html = renderOverviewView(app);
  }
  root.innerHTML = html;
  hydrateAsyncMedia(root, app.vault);
}

function renderModal() {
  const root = document.getElementById('modal-root');
  if (!app.ui.modal) {
    root.classList.remove('open');
    root.setAttribute('aria-hidden', 'true');
    root.innerHTML = '';
    return;
  }
  let html = '';
  if (app.ui.modal.type === 'quick-log') {
    html = renderQuickLogModal(app, app.ui.modal);
  } else if (app.ui.modal.type === 'asana') {
    html = renderAsanaDetailModal(app, app.ui.modal.asanaId);
  } else if (app.ui.modal.type === 'custom-asana') {
    html = renderCustomAsanaModal(app);
  }
  root.innerHTML = html;
  root.classList.add('open');
  root.setAttribute('aria-hidden', 'false');
  hydrateAsyncMedia(root, app.vault);
}

function openMobileSidebar(open) {
  document.getElementById('sidebar').classList.toggle('open', open);
  document.getElementById('sidebar-backdrop').classList.toggle('open', open);
}

function showToast(message, tone = 'info') {
  const container = document.getElementById('toast-container');
  while (container.children.length >= 2) container.firstElementChild?.remove();
  const el = document.createElement('div');
  el.className = `toast ${tone === 'warn' ? 'warn' : ''}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

/* ---------- Event Delegation ---------- */
function bindGlobalEvents() {
  // Mobile sidebar
  document.getElementById('btn-mobile-menu')?.addEventListener('click', () => openMobileSidebar(true));
  document.getElementById('sidebar-backdrop')?.addEventListener('click', () => openMobileSidebar(false));

  // Escape closes modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && app.ui.modal) {
      app.ui.modal = null;
      renderModal();
    }
  });

  // Backdrop click closes modal
  document.getElementById('modal-root')?.addEventListener('click', (e) => {
    if (e.target.id === 'modal-root') {
      app.ui.modal = null;
      renderModal();
    }
  });

  // Global click delegation
  document.addEventListener('click', async (e) => {
    const target = e.target.closest('[data-action]');
    if (!target) return;
    const action = target.getAttribute('data-action');
    if (target.tagName === 'A' && target.getAttribute('href') === '#') e.preventDefault();

    try {
      await handleAction(action, target, e);
    } catch (err) {
      showToast(err?.message || '操作失敗，請稍後再試', 'warn');
    }
  });

  // Global input/change delegation for filters & file uploads
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'lib-search-input') {
      app.ui.library.search = t.value;
      renderPage();
      const restored = document.getElementById('lib-search-input');
      if (restored) { restored.focus(); restored.setSelectionRange(t.value.length, t.value.length); }
    } else if (t.id === 'modal-pose-search') {
      const q = t.value.trim().toLowerCase();
      document.querySelectorAll('#modal-pose-picker .pose-pick-item').forEach((item) => {
        const label = item.getAttribute('data-pick-label') || '';
        item.style.display = !q || label.includes(q) ? '' : 'none';
      });
    }
  });

  document.addEventListener('change', async (e) => {
    const t = e.target;
    if (t.id === 'lib-cat-select') { app.ui.library.category = t.value; renderPage(); }
    else if (t.id === 'lib-body-select') { app.ui.library.bodyPart = t.value; renderPage(); }
    else if (t.id === 'lib-diff-select') { app.ui.library.difficulty = t.value; renderPage(); }
    else if (t.id === 'lib-sort-select') { app.ui.library.sort = t.value; renderPage(); }
    else if (t.id === 'journal-type-filter') { app.ui.journalFilterType = t.value; renderPage(); }
    else if (t.id === 'cmp-photo-left') { app.ui.photoCompareLeft = t.value; renderModal(); }
    else if (t.id === 'cmp-photo-right') { app.ui.photoCompareRight = t.value; renderModal(); }
    else if (t.name === 'practicedAsanaIds' || t.name === 'highlightAsanaIds') {
      const card = t.closest('.pose-pick-item');
      if (card) {
        const anyChecked = card.querySelectorAll('input:checked').length > 0;
        card.classList.toggle('picked', anyChecked);
      }
    } else if (t.getAttribute('data-action') === 'upload-pose-ref' && t.files?.[0]) {
      const asanaId = t.getAttribute('data-id');
      const { metadata } = await app.vault.saveMediaFile(t.files[0], { scope: 'pose_ref', refId: asanaId });
      const prev = getAsanaProgress(app.state, asanaId);
      const next = {
        ...app.state,
        mediaIndex: { ...(app.state.mediaIndex || {}), [metadata.id]: metadata },
        asanaProgress: {
          ...(app.state.asanaProgress || {}),
          [asanaId]: { ...prev, customImageMediaId: metadata.id, lastUpdatedDate: getTodayTaipeiDate() },
        },
      };
      await commitState(next, '已上傳並更新此體式參考圖（存於私人本機圖庫）');
    } else if (t.id === 'global-restore-input' && t.files?.[0]) {
      const text = await t.files[0].text();
      const parsed = JSON.parse(text);
      app.state = await app.vault.importBackupJson(parsed);
      t.value = '';
      renderAll();
      showToast('已成功還原完整 JSON 備份資料');
    } else if (t.id === 'global-ics-input' && t.files?.[0]) {
      const text = await t.files[0].text();
      const kws = app.state.settings?.calendarKeywords || ['瑜伽', '瑜珈', 'yoga'];
      const events = parseIcsYogaEvents(text, kws);
      const next = { ...app.state, plannedCalendarEvents: events };
      t.value = '';
      await commitState(next, `已匯入 ${events.length} 筆預定瑜伽課程（僅供日曆預覽，不自動計為已完成）`);
    }
  });

  // Global form submit delegation
  document.addEventListener('submit', async (e) => {
    const form = e.target;
    if (!form || !form.id && !form.classList.contains('goal-progress-form')) return;
    e.preventDefault();
    try {
      await handleFormSubmit(form);
    } catch (err) {
      showToast(err?.message || '儲存失敗，請檢查欄位內容', 'warn');
    }
  });
}

async function handleAction(action, el, e) {
  switch (action) {
    case 'nav': {
      app.ui.view = el.getAttribute('data-view') || 'overview';
      openMobileSidebar(false);
      renderAll();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      break;
    }
    case 'nav-library-filter': {
      app.ui.view = 'library';
      app.ui.library.status = el.getAttribute('data-filter') || 'all';
      renderAll();
      break;
    }
    case 'nav-library-category': {
      app.ui.view = 'library';
      app.ui.library.category = el.getAttribute('data-category') || 'all';
      app.ui.library.status = 'all';
      renderAll();
      break;
    }
    case 'nav-library-body': {
      app.ui.view = 'library';
      app.ui.library.bodyPart = el.getAttribute('data-body') || 'all';
      app.ui.library.status = 'all';
      renderAll();
      break;
    }
    case 'open-quick-log': {
      app.ui.modal = { type: 'quick-log', presetDate: el.getAttribute('data-date') || '' };
      openMobileSidebar(false);
      renderModal();
      break;
    }
    case 'edit-session': {
      const sid = el.getAttribute('data-id');
      const session = (app.state.practiceSessions || []).find((s) => s.id === sid);
      if (session) {
        app.ui.modal = { type: 'quick-log', session };
        renderModal();
      }
      break;
    }
    case 'delete-session': {
      const sid = el.getAttribute('data-id');
      if (confirm('確定要刪除這筆瑜伽練習紀錄嗎？')) {
        await commitState(deletePracticeSession(app.state, sid), '已刪除該筆練習紀錄');
      }
      break;
    }
    case 'open-asana': {
      const id = el.getAttribute('data-id');
      app.ui.photoCompareLeft = '';
      app.ui.photoCompareRight = '';
      app.ui.modal = { type: 'asana', asanaId: id };
      renderModal();
      break;
    }
    case 'open-custom-asana': {
      app.ui.modal = { type: 'custom-asana' };
      renderModal();
      break;
    }
    case 'close-modal': {
      app.ui.modal = null;
      renderModal();
      break;
    }
    case 'quick-mastery': {
      e.stopPropagation();
      const id = el.getAttribute('data-id');
      const level = el.getAttribute('data-level');
      const next = updateAsanaMastery(app.state, id, level, { note: '圖鑑快速更新掌握程度' });
      const pose = getAllAsanas(app.catalog, app.state).find((a) => a.id === id);
      await commitState(next, `已更新「${pose?.zhName || ''}」為：${MASTERY_MAP[level]?.zh}`);
      break;
    }
    case 'toggle-flag': {
      e.stopPropagation();
      const id = el.getAttribute('data-id');
      const flag = el.getAttribute('data-flag');
      const next = toggleAsanaFlag(app.state, id, flag);
      await commitState(next, '已更新體式身體狀態標記');
      break;
    }
    case 'toggle-image-verified': {
      const id = el.getAttribute('data-id');
      const prev = getAsanaProgress(app.state, id);
      const next = {
        ...app.state,
        asanaProgress: {
          ...(app.state.asanaProgress || {}),
          [id]: { ...prev, imageUserVerified: !prev.imageUserVerified },
        },
      };
      await commitState(next, !prev.imageUserVerified ? '已標記為您親自人工核對確認' : '已取消人工核對標記');
      break;
    }
    case 'lib-status': {
      app.ui.library.status = el.getAttribute('data-status') || 'all';
      renderPage();
      break;
    }
    case 'lib-view-mode': {
      app.ui.library.viewMode = el.getAttribute('data-mode') || 'grid';
      renderPage();
      break;
    }
    case 'lib-reset-filters': {
      app.ui.library = { search: '', status: 'all', category: 'all', bodyPart: 'all', difficulty: 'all', sort: 'rendered_first', viewMode: app.ui.library.viewMode };
      renderPage();
      break;
    }
    case 'select-body-region': {
      app.ui.selectedBodyRegion = el.getAttribute('data-region') || 'hips';
      renderPage();
      break;
    }
    case 'inline-dur-preset': {
      const mins = el.getAttribute('data-mins');
      const inp = document.getElementById('iq-dur');
      if (inp) inp.value = mins;
      document.querySelectorAll('#inline-quick-log-form .dur-chip').forEach((c) => c.classList.toggle('active', c === el));
      break;
    }
    case 'modal-dur-preset': {
      const mins = el.getAttribute('data-mins');
      const inp = document.getElementById('mp-dur');
      if (inp) inp.value = mins;
      document.querySelectorAll('#modal-practice-form .dur-chip').forEach((c) => c.classList.toggle('active', c === el));
      break;
    }
    case 'cal-prev-month': {
      if (app.ui.calendarMonth === 1) { app.ui.calendarMonth = 12; app.ui.calendarYear -= 1; }
      else app.ui.calendarMonth -= 1;
      renderPage();
      break;
    }
    case 'cal-next-month': {
      if (app.ui.calendarMonth === 12) { app.ui.calendarMonth = 1; app.ui.calendarYear += 1; }
      else app.ui.calendarMonth += 1;
      renderPage();
      break;
    }
    case 'cal-today': {
      const t = getTodayTaipeiDate();
      const [y, m] = t.split('-').map(Number);
      app.ui.calendarYear = y;
      app.ui.calendarMonth = m;
      app.ui.calendarSelectedDate = t;
      renderPage();
      break;
    }
    case 'cal-select-date': {
      const d = el.getAttribute('data-date');
      if (d) {
        app.ui.calendarSelectedDate = d;
        const [y, m] = d.split('-').map(Number);
        app.ui.calendarYear = y;
        app.ui.calendarMonth = m;
        renderPage();
      }
      break;
    }
    case 'calendar-jump-date': {
      const d = el.getAttribute('data-date');
      if (d) {
        const [y, m] = d.split('-').map(Number);
        app.ui.calendarYear = y;
        app.ui.calendarMonth = m;
        app.ui.calendarSelectedDate = d;
      }
      app.ui.view = 'calendar';
      renderAll();
      break;
    }
    case 'convert-planned-event': {
      const evId = el.getAttribute('data-id');
      const ev = (app.state.plannedCalendarEvents || []).find((x) => x.id === evId);
      if (ev) {
        const next = upsertPracticeSession(app.state, {
          date: ev.date,
          durationMinutes: ev.durationMinutes || 60,
          startTime: ev.startTime || '',
          practiceType: ev.title || '',
          location: ev.location || '',
          notes: `自預定課程轉換完成：${ev.title}`,
        });
        await commitState(next, `已將「${ev.title}」轉為已完成練習紀錄`);
      }
      break;
    }
    case 'toggle-goal-status': {
      const gid = el.getAttribute('data-id');
      const nextGoals = (app.state.focusGoals || []).map((g) =>
        g.id === gid ? { ...g, status: g.status === 'completed' ? 'active' : 'completed' } : g
      );
      await commitState({ ...app.state, focusGoals: nextGoals }, '已更新精進目標狀態');
      break;
    }
    case 'delete-goal': {
      const gid = el.getAttribute('data-id');
      if (confirm('確定要移除這項精進目標嗎？')) {
        const nextGoals = (app.state.focusGoals || []).filter((g) => g.id !== gid);
        await commitState({ ...app.state, focusGoals: nextGoals }, '已移除精進目標');
      }
      break;
    }
    case 'save-atlas-snapshot': {
      const today = getTodayTaipeiDate();
      const practice = computePracticeStats(app.state, today);
      const atlas = computeAtlasMetrics(app.catalog, app.state, today);
      const snap = {
        id: generateId('snap'),
        date: today,
        label: `${today} 個人瑜伽能力地圖快照`,
        totalHours: practice.totalHours,
        totalSessions: practice.totalSessions,
        comfortable: atlas.counts.comfortable,
        independent: atlas.counts.independentOrAbove,
        learning: atlas.counts.learning + atlas.counts.with_support,
      };
      await commitState({ ...app.state, atlasSnapshots: [snap, ...(app.state.atlasSnapshots || [])] }, '已儲存今日能力地圖快照至時間軸');
      break;
    }
    case 'cmp-preset': {
      app.ui.comparePreset = el.getAttribute('data-preset') || '3m';
      renderPage();
      break;
    }
    case 'apply-custom-cmp': {
      app.ui.compareDateA = document.getElementById('cmp-date-a')?.value || app.ui.compareDateA;
      app.ui.compareDateB = document.getElementById('cmp-date-b')?.value || app.ui.compareDateB;
      renderPage();
      break;
    }
    case 'sync-supabase-now': {
      const merged = await app.sync.syncState(app.state);
      await commitState(merged, '已完成 Supabase 雙向安全同步');
      break;
    }
    case 'fetch-life-blueprint': {
      const summary = await app.sync.fetchLifeBlueprintHealthGoals();
      if (!summary) showToast('尚未在 Life Blueprint 查到健康維度資料，請確認登入同一帳號', 'warn');
      else {
        renderPage();
        showToast('已讀取 Kiki OS Life Blueprint 健康維度目標');
      }
      break;
    }
    case 'signout-supabase': {
      app.sync.signOut();
      renderAll();
      showToast('已登出 Supabase 同步（本機資料完整保留）');
      break;
    }
    case 'export-blueprint-bridge': {
      const payload = app.sync.buildLifeBlueprintBridgePayload(app.catalog, app.state);
      triggerFileDownload(`kiki_yoga_life_blueprint_${payload.year}.json`, JSON.stringify(payload, null, 2));
      showToast('已匯出 Kiki OS Life Blueprint 年度成果橋接檔');
      break;
    }
    case 'trigger-ics-import': {
      document.getElementById('global-ics-input')?.click();
      break;
    }
    case 'clear-planned-events': {
      await commitState({ ...app.state, plannedCalendarEvents: [] }, '已清除預定行程預覽');
      break;
    }
    case 'sync-calendar-gas': {
      const events = await app.sync.fetchPlannedCalendarEventsFromGas();
      await commitState({ ...app.state, plannedCalendarEvents: events }, `已從 Google Calendar 同步 ${events.length} 筆預定課程`);
      break;
    }
    case 'export-json': {
      const includeMedia = el.getAttribute('data-media') === '1';
      const payload = await app.vault.exportBackupJson(app.state, includeMedia);
      triggerFileDownload(`yoga_journey_backup_${getTodayTaipeiDate()}${includeMedia ? '_full' : ''}.json`, JSON.stringify(payload, null, 2));
      showToast(includeMedia ? '已匯出含私人照片的完整 JSON 備份' : '已匯出輕量 JSON 備份');
      break;
    }
    case 'trigger-json-restore': {
      document.getElementById('global-restore-input')?.click();
      break;
    }
    case 'export-practice-csv': {
      const asanaById = Object.fromEntries(getAllAsanas(app.catalog, app.state).map((a) => [a.id, a]));
      const csv = buildPracticeCsv(app.state.practiceSessions || [], asanaById);
      triggerFileDownload(`yoga_practice_journal_${getTodayTaipeiDate()}.csv`, csv, 'text/csv;charset=utf-8');
      showToast('已匯出練習日誌 CSV');
      break;
    }
    case 'export-atlas-csv': {
      const csv = buildAtlasCsv(getAllAsanas(app.catalog, app.state), app.state, MASTERY_MAP);
      triggerFileDownload(`yoga_asana_atlas_${getTodayTaipeiDate()}.csv`, csv, 'text/csv;charset=utf-8');
      showToast('已匯出體式能力地圖 CSV');
      break;
    }
  }
}

async function handleFormSubmit(form) {
  const fd = new FormData(form);

  if (form.id === 'inline-quick-log-form') {
    const next = upsertPracticeSession(app.state, {
      date: fd.get('date'),
      durationMinutes: Number(fd.get('durationMinutes')),
      practiceType: fd.get('practiceType'),
      notes: fd.get('notes'),
    });
    await commitState(next, `已快速記錄 ${fd.get('durationMinutes')} 分鐘瑜伽練習`);
    return;
  }

  if (form.id === 'modal-practice-form') {
    const sessionId = form.getAttribute('data-session-id') || '';
    const existing = sessionId ? (app.state.practiceSessions || []).find((s) => s.id === sessionId) : null;
    const files = form.querySelector('input[name="mediaFiles"]')?.files || [];
    const newMediaIds = [];
    const nextMediaIndex = { ...(app.state.mediaIndex || {}) };
    for (const f of files) {
      const { metadata } = await app.vault.saveMediaFile(f, { date: String(fd.get('date') || ''), scope: 'practice' });
      nextMediaIndex[metadata.id] = metadata;
      newMediaIds.push(metadata.id);
    }

    const practicedAsanaIds = fd.getAll('practicedAsanaIds').map(String);
    const highlightAsanaIds = fd.getAll('highlightAsanaIds').map(String);
    for (const h of highlightAsanaIds) if (!practicedAsanaIds.includes(h)) practicedAsanaIds.push(h);

    const stateWithMedia = { ...app.state, mediaIndex: nextMediaIndex };
    const next = upsertPracticeSession(stateWithMedia, {
      id: sessionId || undefined,
      date: fd.get('date'),
      durationMinutes: Number(fd.get('durationMinutes')),
      startTime: fd.get('startTime'),
      practiceType: fd.get('practiceType'),
      teacher: fd.get('teacher'),
      location: fd.get('location'),
      intensity: fd.get('intensity'),
      bodyFeeling: fd.get('bodyFeeling'),
      moodChange: fd.get('moodChange'),
      notes: fd.get('notes'),
      practicedAsanaIds,
      highlightAsanaIds,
      mediaIds: [...(existing?.mediaIds || []), ...newMediaIds],
    });
    app.ui.modal = null;
    await commitState(next, sessionId ? '已更新練習紀錄' : `已記錄 ${fd.get('durationMinutes')} 分鐘瑜伽練習`);
    return;
  }

  if (form.id === 'asana-journal-form') {
    const asanaId = form.getAttribute('data-asana-id');
    const files = form.querySelector('input[name="mediaFiles"]')?.files || [];
    const mediaIds = [];
    const nextMediaIndex = { ...(app.state.mediaIndex || {}) };
    for (const f of files) {
      const { metadata } = await app.vault.saveMediaFile(f, { date: String(fd.get('date') || ''), scope: 'asana', refId: asanaId });
      nextMediaIndex[metadata.id] = metadata;
      mediaIds.push(metadata.id);
    }
    const baseState = { ...app.state, mediaIndex: nextMediaIndex };
    const next = addAsanaJournalEntry(baseState, asanaId, {
      date: fd.get('date'),
      mastery: fd.get('mastery'),
      versionCompleted: fd.get('versionCompleted'),
      propsUsed: fd.get('propsUsed'),
      tightAreas: fd.get('tightAreas'),
      leftRightDiff: fd.get('leftRightDiff'),
      bodySensation: fd.get('bodySensation'),
      teacherAdvice: fd.get('teacherAdvice'),
      nextFocus: fd.get('nextFocus'),
      mediaIds,
    });
    await commitState(next, '已新增體式成長紀錄（完整保留過往歷史）');
    return;
  }

  if (form.id === 'body-awareness-form') {
    const regionId = form.getAttribute('data-region');
    const file = form.querySelector('input[name="photo"]')?.files?.[0];
    const mediaIds = [];
    const nextMediaIndex = { ...(app.state.mediaIndex || {}) };
    if (file) {
      const { metadata } = await app.vault.saveMediaFile(file, { date: String(fd.get('date') || ''), scope: 'body', refId: regionId });
      nextMediaIndex[metadata.id] = metadata;
      mediaIds.push(metadata.id);
    }
    const next = recordBodyAwareness({ ...app.state, mediaIndex: nextMediaIndex }, regionId, {
      date: fd.get('date'),
      leftRightDiff: fd.get('leftRightDiff'),
      mobilityScore: fd.get('mobilityScore'),
      tightnessScore: fd.get('tightnessScore'),
      stabilityScore: fd.get('stabilityScore'),
      strengthScore: fd.get('strengthScore'),
      discomfort: form.querySelector('input[name="discomfort"]')?.checked,
      discomfortNote: fd.get('discomfortNote'),
      recentImprovement: fd.get('recentImprovement'),
      metricLabel: fd.get('metricLabel'),
      metricValue: fd.get('metricValue'),
      metricMethod: fd.get('metricMethod'),
      notes: fd.get('notes'),
      mediaIds,
    });
    await commitState(next, '已儲存身體部位覺察紀錄');
    return;
  }

  if (form.id === 'focus-goal-form') {
    const file = form.querySelector('input[name="photo"]')?.files?.[0];
    const mediaIds = [];
    const nextMediaIndex = { ...(app.state.mediaIndex || {}) };
    if (file) {
      const { metadata } = await app.vault.saveMediaFile(file, { date: String(fd.get('startDate') || ''), scope: 'goal' });
      nextMediaIndex[metadata.id] = metadata;
      mediaIds.push(metadata.id);
    }
    const asanaId = String(fd.get('asanaId') || '');
    const relatedSel = form.querySelector('select[name="relatedAsanaIds"]');
    const relatedAsanaIds = relatedSel ? [...relatedSel.selectedOptions].map((o) => o.value) : [];

    const goal = {
      id: generateId('goal'),
      goalCategory: String(fd.get('goalCategory') || 'asana'),
      asanaId,
      title: String(fd.get('title') || '').trim(),
      currentLevel: String(fd.get('currentLevel') || '').trim(),
      desiredLevel: String(fd.get('desiredLevel') || '').trim(),
      startDate: String(fd.get('startDate') || getTodayTaipeiDate()),
      reviewDate: String(fd.get('reviewDate') || ''),
      practiceFocus: String(fd.get('practiceFocus') || '').trim(),
      teacherAdvice: String(fd.get('teacherAdvice') || '').trim(),
      latestProgress: '',
      relatedAsanaIds,
      mediaIds,
      updates: [],
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    let nextState = {
      ...app.state,
      mediaIndex: nextMediaIndex,
      focusGoals: [goal, ...(app.state.focusGoals || [])],
    };
    if (asanaId) {
      const prev = getAsanaProgress(nextState, asanaId);
      nextState = {
        ...nextState,
        asanaProgress: {
          ...(nextState.asanaProgress || {}),
          [asanaId]: { ...prev, flags: { ...prev.flags, inFocusList: true } },
        },
      };
    }
    await commitState(nextState, '已新增個人精進目標');
    return;
  }

  if (form.classList.contains('goal-progress-form')) {
    const gid = form.getAttribute('data-goal-id');
    const note = String(fd.get('progressNote') || '').trim();
    if (!note) return;
    const today = getTodayTaipeiDate();
    const nextGoals = (app.state.focusGoals || []).map((g) =>
      g.id === gid
        ? { ...g, latestProgress: `${today}：${note}`, updates: [{ date: today, note }, ...(g.updates || [])] }
        : g
    );
    await commitState({ ...app.state, focusGoals: nextGoals }, '已記錄最新精進進度');
    return;
  }

  if (form.id === 'custom-asana-form') {
    const categories = fd.getAll('categories').map(String);
    if (categories.length === 0) throw new Error('請至少勾選一個體式分類');
    const id = generateId('custom_asana');
    const file = form.querySelector('input[name="refImage"]')?.files?.[0];
    let customImageMediaId = '';
    const nextMediaIndex = { ...(app.state.mediaIndex || {}) };
    if (file) {
      const { metadata } = await app.vault.saveMediaFile(file, { scope: 'pose_ref', refId: id });
      nextMediaIndex[metadata.id] = metadata;
      customImageMediaId = metadata.id;
    }
    const splitCsv = (v) => String(v || '').split(/[,，、]/).map((s) => s.trim()).filter(Boolean);
    const customPose = {
      id,
      order: 1000 + (app.state.customAsanas || []).length,
      slug: id,
      zhName: String(fd.get('zhName')).trim(),
      enName: String(fd.get('enName')).trim(),
      sanskritName: String(fd.get('sanskritName') || 'Custom Asana').trim(),
      categories,
      difficulty: String(fd.get('difficulty') || 'beginner'),
      bodyParts: fd.getAll('bodyParts').map(String),
      abilities: fd.getAll('abilities').map(String),
      variations: splitCsv(fd.get('variations')),
      props: splitCsv(fd.get('props')),
      instructions: String(fd.get('instructions') || '').trim(),
      cautions: String(fd.get('cautions') || '').trim(),
      image: null,
      imageStatus: customImageMediaId ? 'user_uploaded' : 'pending',
      imageAngle: String(fd.get('imageAngle') || 'three_quarter'),
      imageAuditNote: customImageMediaId ? '使用者自訂體式與個人參考圖' : '自訂體式尚無圖片，可於詳情頁隨時上傳。',
      isCustom: true,
    };
    const next = {
      ...app.state,
      mediaIndex: nextMediaIndex,
      customAsanas: [...(app.state.customAsanas || []), customPose],
      asanaProgress: customImageMediaId
        ? { ...(app.state.asanaProgress || {}), [id]: { ...getAsanaProgress(app.state, id), customImageMediaId } }
        : app.state.asanaProgress,
    };
    app.ui.modal = null;
    await commitState(next, `已新增自訂體式「${customPose.zhName}」至圖鑑`);
    return;
  }

  if (form.id === 'settings-general-form') {
    const customPracticeTypes = String(fd.get('customPracticeTypes') || '')
      .split(/[,，]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const next = {
      ...app.state,
      settings: {
        ...(app.state.settings || {}),
        kikiOsUrl: String(fd.get('kikiOsUrl') || APP_CONFIG.defaultKikiOsUrl).trim(),
        annualHoursGoal: Math.max(1, Number(fd.get('annualHoursGoal') || 100)),
        yogaStartDate: String(fd.get('yogaStartDate') || '').trim(),
        customPracticeTypes,
      },
    };
    await commitState(next, '已儲存系統偏好設定');
    return;
  }

  if (form.id === 'custom-category-form') {
    const zh = String(fd.get('zh') || '').trim();
    const en = String(fd.get('en') || '').trim();
    if (!zh) return;
    const cat = { id: generateId('cat'), zh, en: en || zh, isCustom: true };
    await commitState({ ...app.state, customCategories: [...(app.state.customCategories || []), cat] }, `已新增自訂分類「${zh}」`);
    return;
  }

  if (form.id === 'supabase-config-form') {
    app.sync.saveSupabaseConfig({ url: fd.get('url'), anonKey: fd.get('anonKey') });
    showToast('已儲存 Supabase 端點設定');
    return;
  }

  if (form.id === 'supabase-login-form') {
    await app.sync.signIn(String(fd.get('email')), String(fd.get('password')));
    renderAll();
    showToast('Supabase 登入成功！可點擊「立即雙向同步」跨裝置同步');
    return;
  }

  if (form.id === 'calendar-gas-form') {
    app.sync.saveCalendarProxyConfig({ webAppUrl: fd.get('webAppUrl'), apiToken: fd.get('apiToken') });
    showToast('已儲存 Google Calendar 代理設定');
  }
}

boot().catch((err) => {
  const root = document.getElementById('page-content');
  if (root) {
    root.innerHTML = `<div class="card"><h2 class="card-title">系統初始化發生問題</h2><p>${escHtml(err.message)}</p></div>`;
  }
});
