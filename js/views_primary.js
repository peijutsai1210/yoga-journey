/**
 * Yoga Journey — Primary Views:
 * 1. Overview｜瑜伽總覽 (Dashboard)
 * 2. Asana Library｜體式圖鑑 (Grid + List View, Instant Mastery Switcher, Full Filters)
 * 3. My Yoga Atlas｜能力地圖 (Visual Personal Capability Overview & Category Progress Bars)
 */
import { MASTERY_LEVELS, MASTERY_MAP, BODY_STATUS_FLAGS, getTodayTaipeiDate } from './config.js';
import {
  getAllAsanas,
  getAllCategories,
  getAsanaProgress,
  computePracticeStats,
  computeAtlasMetrics,
  buildCalendarMonthGrid,
} from './engine.js';
import {
  escHtml,
  DIFFICULTY_ZH,
  renderMasteryPill,
  renderFlagPills,
  renderPoseVisual,
  renderImageStatusTag,
} from './ui_helpers.js';

/* ==========================================================================
   1. OVERVIEW｜瑜伽總覽 (Dashboard)
   ========================================================================== */
export function renderOverviewView(ctx) {
  const { catalog, state, sync } = ctx;
  const today = getTodayTaipeiDate();
  const [curYear, curMonth] = today.split('-').map(Number);
  const practice = computePracticeStats(state, today);
  const atlas = computeAtlasMetrics(catalog, state, today);
  const asanas = getAllAsanas(catalog, state);
  const asanaById = Object.fromEntries(asanas.map((a) => [a.id, a]));

  // Featured rendered poses for calm visual gallery strip on hero
  const featured = asanas.filter((a) => a.image).slice(0, 3);
  const recentSessions = (state.practiceSessions || []).slice(0, 4);
  const activeGoals = (state.focusGoals || []).filter((g) => g.status !== 'completed').slice(0, 4);
  const monthCells = buildCalendarMonthGrid(curYear, curMonth, state.practiceSessions, state.plannedCalendarEvents, today);
  const bpBridge = sync.buildLifeBlueprintBridgePayload(catalog, state);
  const annualPct = Math.min(100, Math.round((practice.yearHours / Math.max(1, bpBridge.kpi.targetValue)) * 100));

  return `
    <section class="editorial-hero" aria-label="個人瑜伽成長總覽">
      <div>
        <div class="hero-eyebrow">Kiki OS · Personal Yoga Growth Map</div>
        <h2 class="hero-title">在每一次呼吸與練習裡，看見身體安靜累積的成長</h2>
        <p class="hero-desc">
          目標不是完成所有高難度體式，而是在長期的練習旅程中認識自己的身體、記錄真實感受，並擁有專屬的視覺瑜伽圖鑑。
        </p>
        <div class="hero-actions">
          <button id="hero-quick-log-btn" type="button" class="btn btn-primary btn-lg" data-action="open-quick-log">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            <span>新增今日瑜伽紀錄</span>
          </button>
          <button id="hero-library-btn" type="button" class="btn btn-outline btn-lg" data-action="nav" data-view="library">
            瀏覽我的體式圖鑑（${asanas.length} 式）
          </button>
        </div>
      </div>

      <div class="hero-visual-strip">
        ${featured.map((p) => `
          <div class="hero-pose-tile" data-action="open-asana" data-id="${escHtml(p.id)}" role="button" tabindex="0" title="查看 ${escHtml(p.zhName)}">
            <img src="${escHtml(p.image)}" alt="${escHtml(p.zhName)}" />
            <div class="hero-pose-caption">${escHtml(p.zhName)}</div>
          </div>
        `).join('')}
      </div>
    </section>

    <!-- 6 Core Dashboard KPI Cards (Section 12) -->
    <section class="kpi-grid" aria-label="關鍵練習數據">
      <div class="kpi-card">
        <div class="kpi-label">本月練習時數</div>
        <div class="kpi-value">${practice.monthHours}<span class="kpi-unit">小時</span></div>
        <div class="kpi-sub">${practice.monthMinutes} 分鐘 · ${curYear}/${String(curMonth).padStart(2, '0')}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">本年練習時數</div>
        <div class="kpi-value">${practice.yearHours}<span class="kpi-unit">小時</span></div>
        <div class="kpi-sub">${practice.yearSessions} 次練習 · 年度目標 ${bpBridge.kpi.targetValue}h</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">歷年累積時數</div>
        <div class="kpi-value">${practice.totalHours}<span class="kpi-unit">小時</span></div>
        <div class="kpi-sub">累積 ${practice.totalPracticeDays} 天踏上墊子</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">本月練習次數</div>
        <div class="kpi-value">${practice.monthSessions}<span class="kpi-unit">次</span></div>
        <div class="kpi-sub">本週已練習 ${practice.weekSessions} 次</div>
      </div>
      <div class="kpi-card" style="cursor:pointer" data-action="nav-library-filter" data-filter="comfortable">
        <div class="kpi-label">已輕鬆掌握體式</div>
        <div class="kpi-value">${atlas.counts.comfortable}<span class="kpi-unit">/ ${atlas.counts.total}</span></div>
        <div class="kpi-sub">可獨立完成共 ${atlas.counts.independentOrAbove} 式</div>
      </div>
      <div class="kpi-card" style="cursor:pointer" data-action="nav" data-view="focus">
        <div class="kpi-label">正在精進中</div>
        <div class="kpi-value">${Math.max(activeGoals.length, atlas.counts.focusList)}<span class="kpi-unit">項</span></div>
        <div class="kpi-sub">精進清單與探索目標</div>
      </div>
    </section>

    <!-- Main Dashboard 2-Column Editorial Grid -->
    <div class="grid-asymmetric">
      <div style="display:flex;flex-direction:column;gap:20px;">
        <!-- Recent Practice Sessions -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">最近練習紀錄</h3>
              <div class="card-subtitle">無負擔記錄日期與時長，其餘皆為選填</div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-action="nav" data-view="journal">全部日誌 →</button>
          </div>
          ${recentSessions.length === 0 ? `
            <div class="empty-state">
              <div class="empty-state-title">還沒有練習紀錄</div>
              <p style="margin:0 0 14px;font-size:13.5px;">只需 5 秒記錄日期與分鐘數，為自己的瑜伽旅程留下第一筆足跡。</p>
              <button type="button" class="btn btn-primary btn-sm" data-action="open-quick-log">＋ 新增第一筆練習紀錄</button>
            </div>
          ` : `
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${recentSessions.map((s) => `
                <div class="card-soft" style="padding:14px 16px;display:flex;align-items:flex-start;justify-content:space-between;gap:12px;">
                  <div>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <strong class="num" style="color:var(--forest-deep)">${escHtml(s.date)}</strong>
                      <span class="tag-chip">${escHtml(s.durationMinutes)} 分鐘</span>
                      ${s.practiceType ? `<span class="tag-chip" style="background:var(--sage-soft);color:var(--forest-deep)">${escHtml(s.practiceType)}</span>` : ''}
                      ${s.teacher ? `<span style="font-size:12px;color:var(--ink-faint)">${escHtml(s.teacher)} 老師</span>` : ''}
                    </div>
                    ${s.notes || s.bodyFeeling ? `<div style="font-size:13px;color:var(--ink-muted);margin-top:6px;">${escHtml(s.notes || s.bodyFeeling)}</div>` : ''}
                  </div>
                  <button type="button" class="btn btn-ghost btn-xs" data-action="edit-session" data-id="${escHtml(s.id)}">編輯</button>
                </div>
              `).join('')}
            </div>
          `}
        </div>

        <!-- Recently Newly Mastered Poses -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">最近新增掌握的體式</h3>
              <div class="card-subtitle">首次獨立完成或輕鬆穩定的體式里程碑</div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-action="nav" data-view="atlas">查看能力地圖 →</button>
          </div>
          ${atlas.recentlyMastered.length === 0 ? `
            <div class="empty-state">
              <div class="empty-state-title">所有體式目前皆為「尚未嘗試」</div>
              <p style="margin:0 0 14px;font-size:13.5px;">系統絕不預設您已掌握任何動作。歡迎到體式圖鑑一鍵點選自己目前的探索程度。</p>
              <button type="button" class="btn btn-outline btn-sm" data-action="nav" data-view="library">前往體式圖鑑標記 →</button>
            </div>
          ` : `
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px;">
              ${atlas.recentlyMastered.slice(0, 6).map(({ asana, achievedDate, level }) => `
                <div class="card-soft" style="padding:12px;display:flex;align-items:center;gap:11px;cursor:pointer;" data-action="open-asana" data-id="${escHtml(asana.id)}">
                  <div class="list-thumb" style="width:52px;height:52px;">${renderPoseVisual(asana, getAsanaProgress(state, asana.id), { compact: true })}</div>
                  <div style="min-width:0;">
                    <div style="font-weight:600;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(asana.zhName)}</div>
                    <div style="font-size:11px;color:var(--ink-faint);margin:2px 0 4px;" class="num">${escHtml(achievedDate)}</div>
                    ${renderMasteryPill(level)}
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>

        <!-- Kiki OS Life Blueprint Annual Goal Bridge -->
        <div class="card" style="background:linear-gradient(135deg,#FFFFFF 0%,#F6F8F5 100%);">
          <div class="card-header">
            <div>
              <h3 class="card-title">Kiki OS · Life Blueprint 年度健康目標串接</h3>
              <div class="card-subtitle">同步顯示 ${practice.refYear} 年度瑜伽成果至健康與體態維度（dim_health）</div>
            </div>
            <a class="btn btn-outline btn-xs" href="${escHtml(state.settings?.kikiOsUrl || 'https://peijutsai1210.github.io/life-blueprint/')}" target="_blank" rel="noopener">開啟 Life Blueprint ↗</a>
          </div>
          <div style="display:flex;align-items:baseline;justify-content:space-between;margin-bottom:6px;">
            <span style="font-size:13.5px;font-weight:600;color:var(--forest-deep);">${escHtml(bpBridge.kpi.title)}</span>
            <span class="num" style="font-size:13px;color:var(--ink-muted);">${practice.yearHours} / ${bpBridge.kpi.targetValue} 小時（${annualPct}%）</span>
          </div>
          <div class="cat-progress-track" style="height:10px;margin-bottom:10px;">
            <div style="width:${annualPct}%;background:var(--forest);border-radius:999px;"></div>
          </div>
          <div style="font-size:12.5px;color:var(--ink-muted);">${escHtml(bpBridge.kpi.note)}</div>
        </div>
      </div>

      <!-- Right Column: Current Month Yoga Calendar + Personal Focus List -->
      <div style="display:flex;flex-direction:column;gap:20px;">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">${curYear} 年 ${curMonth} 月瑜伽日曆</h3>
              <div class="card-subtitle">點擊任意日期快速查看或補記練習</div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-action="nav" data-view="calendar">完整月曆 →</button>
          </div>
          <div class="cal-grid">
            ${['一', '二', '三', '四', '五', '六', '日'].map((d) => `<div class="cal-dow">${d}</div>`).join('')}
            ${monthCells.map((c) => `
              <button type="button"
                class="cal-cell compact ${c.isCurrentMonth ? '' : 'other-month'} ${c.isToday ? 'today' : ''} ${c.totalMinutes >= 60 ? 'has-practice-deep' : c.totalMinutes > 0 ? 'has-practice' : ''}"
                data-action="calendar-jump-date" data-date="${escHtml(c.dateStr)}"
                title="${escHtml(c.dateStr)}${c.totalMinutes ? ` · ${c.totalMinutes} 分鐘` : ''}">
                <span class="cal-day-num">${c.day}</span>
                ${c.totalMinutes > 0 ? `<span class="cal-mins" style="font-size:10px;">${c.totalMinutes}m</span>` : c.planned.length > 0 ? `<span style="width:5px;height:5px;border-radius:50%;background:var(--terracotta);"></span>` : ''}
              </button>
            `).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">個人精進清單</h3>
              <div class="card-subtitle">依個人節奏自由選擇想探索的體式與身體品質</div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-action="nav" data-view="focus">管理清單 →</button>
          </div>
          ${activeGoals.length === 0 ? `
            <div class="empty-state" style="padding:24px 16px;">
              <p style="margin:0 0 12px;font-size:13px;">尚未加入精進項目。可從圖鑑收藏體式，或新增呼吸、放鬆與習慣目標。</p>
              <button type="button" class="btn btn-outline btn-sm" data-action="nav" data-view="focus">前往建立精進目標</button>
            </div>
          ` : `
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${activeGoals.map((g) => {
                const pose = g.asanaId ? asanaById[g.asanaId] : null;
                const title = g.title || (pose ? `${pose.zhName}（${pose.enName}）` : '個人精進目標');
                return `
                  <div class="card-soft" style="padding:13px 15px;cursor:pointer;" data-action="${pose ? 'open-asana' : 'nav'}" data-id="${escHtml(pose?.id || '')}" data-view="focus">
                    <div style="font-weight:600;font-size:14px;color:var(--forest-deep);">${escHtml(title)}</div>
                    ${g.practiceFocus ? `<div style="font-size:12.5px;color:var(--ink-muted);margin-top:4px;">重點：${escHtml(g.practiceFocus)}</div>` : ''}
                    <div style="display:flex;align-items:center;gap:8px;margin-top:6px;font-size:11.5px;color:var(--ink-faint);">
                      ${g.reviewDate ? `<span>預計回顧：${escHtml(g.reviewDate)}</span>` : ''}
                      ${pose ? renderMasteryPill(getAsanaProgress(state, pose.id).mastery) : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>
      </div>
    </div>
  `;
}

/* ==========================================================================
   2. ASANA LIBRARY｜體式圖鑑
   ========================================================================== */
export function renderLibraryView(ctx) {
  const { catalog, state, ui } = ctx;
  const lf = ui.library;
  const allAsanas = getAllAsanas(catalog, state);
  const categories = getAllCategories(catalog, state);
  const catMap = Object.fromEntries(categories.map((c) => [c.id, c]));
  const bodyRegions = catalog.bodyRegions || [];
  const query = (lf.search || '').trim().toLowerCase();

  const filtered = allAsanas.filter((a) => {
    const p = getAsanaProgress(state, a.id);
    // Quick status filter
    if (lf.status === 'comfortable' && p.mastery !== 'comfortable') return false;
    if (lf.status === 'independent' && p.mastery !== 'independent' && p.mastery !== 'comfortable') return false;
    if (lf.status === 'learning' && p.mastery !== 'learning' && p.mastery !== 'with_support') return false;
    if (lf.status === 'not_explored' && p.mastery !== 'not_explored') return false;
    if (lf.status === 'focus' && !p.flags.inFocusList) return false;
    if (lf.status === 'paused' && !p.flags.paused) return false;
    if (lf.status === 'discomfort' && !p.flags.discomfort) return false;
    if (lf.status === 'needsTeacher' && !p.flags.needsTeacher) return false;
    if (lf.status === 'rendered' && !a.image && !p.customImageMediaId) return false;
    if (lf.status === 'pending_img' && (a.image || p.customImageMediaId)) return false;

    if (lf.category !== 'all' && !(a.categories || []).includes(lf.category)) return false;
    if (lf.difficulty !== 'all' && a.difficulty !== lf.difficulty) return false;
    if (lf.bodyPart !== 'all' && !(a.bodyParts || []).includes(lf.bodyPart)) return false;

    if (query) {
      const hay = `${a.zhName} ${a.enName} ${a.sanskritName} ${(a.variations || []).join(' ')}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  // Sort: optionally surface verified renders first so encyclopedia immediately opens with rich studio photography!
  const sorted = [...filtered].sort((a, b) => {
    if (lf.sort === 'rendered_first') {
      const ha = (a.image || getAsanaProgress(state, a.id).customImageMediaId) ? 1 : 0;
      const hb = (b.image || getAsanaProgress(state, b.id).customImageMediaId) ? 1 : 0;
      if (hb !== ha) return hb - ha;
      return (a.order || 999) - (b.order || 999);
    }
    if (lf.sort === 'mastery_desc') {
      const ma = MASTERY_MAP[getAsanaProgress(state, a.id).mastery]?.order ?? 0;
      const mb = MASTERY_MAP[getAsanaProgress(state, b.id).mastery]?.order ?? 0;
      if (mb !== ma) return mb - ma;
    }
    return (a.order || 999) - (b.order || 999);
  });

  const renderedCount = allAsanas.filter((a) => a.image || getAsanaProgress(state, a.id).customImageMediaId).length;

  const statusChips = [
    { id: 'all', label: `所有體式 (${allAsanas.length})` },
    { id: 'rendered', label: `已有渲染圖 (${renderedCount})` },
    { id: 'comfortable', label: '我已輕鬆掌握' },
    { id: 'independent', label: '可獨立完成' },
    { id: 'learning', label: '正在學習／輔助' },
    { id: 'not_explored', label: '尚未探索' },
    { id: 'focus', label: '我的精進清單' },
    { id: 'paused', label: '暫停練習' },
    { id: 'discomfort', label: '目前不適' },
    { id: 'needsTeacher', label: '需老師確認' },
    { id: 'pending_img', label: '待補充圖片' },
  ];

  return `
    <section class="library-toolbar" aria-label="體式圖鑑篩選列">
      <div class="toolbar-row">
        <div class="search-wrap">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input id="lib-search-input" class="input" type="search" value="${escHtml(lf.search)}" placeholder="搜尋中文、英文或梵文名稱（例如：戰士、臥姿英雄、Vīrabhadrāsana）..." />
        </div>
        <select id="lib-cat-select" class="select" style="width:auto;min-width:168px;" aria-label="依動作類型分類">
          <option value="all">全部動作類型（${categories.length} 類）</option>
          ${categories.map((c) => `<option value="${escHtml(c.id)}" ${lf.category === c.id ? 'selected' : ''}>${escHtml(c.zh)} · ${escHtml(c.en)}</option>`).join('')}
        </select>
        <select id="lib-body-select" class="select" style="width:auto;min-width:138px;" aria-label="依身體部位分類">
          <option value="all">全部身體部位</option>
          ${bodyRegions.map((b) => `<option value="${escHtml(b.id)}" ${lf.bodyPart === b.id ? 'selected' : ''}>${escHtml(b.zh)}</option>`).join('')}
        </select>
        <select id="lib-diff-select" class="select" style="width:auto;min-width:124px;" aria-label="依難度分類">
          <option value="all">全部難度</option>
          ${Object.entries(DIFFICULTY_ZH).map(([id, zh]) => `<option value="${id}" ${lf.difficulty === id ? 'selected' : ''}>${zh}</option>`).join('')}
        </select>
        <select id="lib-sort-select" class="select" style="width:auto;min-width:142px;" aria-label="排序方式">
          <option value="rendered_first" ${lf.sort === 'rendered_first' ? 'selected' : ''}>已有渲染圖優先</option>
          <option value="catalog" ${lf.sort === 'catalog' ? 'selected' : ''}>依圖鑑系統順序</option>
          <option value="mastery_desc" ${lf.sort === 'mastery_desc' ? 'selected' : ''}>依個人掌握程度</option>
        </select>
      </div>

      <div class="toolbar-row" style="justify-content:space-between;">
        <div class="filter-pills">
          ${statusChips.map((ch) => `
            <button type="button" class="filter-pill ${lf.status === ch.id ? 'active' : ''}" data-action="lib-status" data-status="${ch.id}">
              ${escHtml(ch.label)}
            </button>
          `).join('')}
        </div>

        <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
          <div class="view-toggle" role="group" aria-label="瀏覽模式切換">
            <button type="button" class="${lf.viewMode === 'grid' ? 'active' : ''}" data-action="lib-view-mode" data-mode="grid">卡片 Grid</button>
            <button type="button" class="${lf.viewMode === 'list' ? 'active' : ''}" data-action="lib-view-mode" data-mode="list">清單 List</button>
          </div>
          <button type="button" class="btn btn-outline btn-sm" data-action="open-custom-asana">＋ 新增自訂體式</button>
        </div>
      </div>
    </section>

    <div class="library-meta-bar">
      <div>
        顯示 <strong class="num">${sorted.length}</strong> / ${allAsanas.length} 個體式 ·
        卡片頂部色條代表掌握程度：
        <span style="color:var(--m-none-text)">● 灰 未試</span>
        <span style="color:var(--m-learning-text);margin-left:6px;">● 黃 學習</span>
        <span style="color:var(--m-support-text);margin-left:6px;">● 橘 輔助</span>
        <span style="color:var(--m-independent-text);margin-left:6px;">● 淺綠 獨立</span>
        <span style="color:var(--forest-deep);margin-left:6px;font-weight:600;">● 深綠 輕鬆</span>
      </div>
      <div>點擊卡片下方按鈕即可直接更新掌握程度，點圖片開啟專屬成長紀錄頁</div>
    </div>

    ${sorted.length === 0 ? `
      <div class="empty-state">
        <div class="empty-state-title">目前條件下沒有符合的體式</div>
        <p style="margin:0 0 14px;font-size:13.5px;">您可以清除篩選條件，或新增一個專屬於自己的自訂瑜伽體式。</p>
        <button type="button" class="btn btn-outline btn-sm" data-action="lib-reset-filters">重設所有篩選</button>
      </div>
    ` : lf.viewMode === 'grid' ? `
      <section class="asana-grid" aria-label="瑜伽體式圖鑑卡片列表">
        ${sorted.map((a) => renderAsanaCard(a, getAsanaProgress(state, a.id), catMap)).join('')}
      </section>
    ` : `
      <section class="asana-list" aria-label="瑜伽體式圖鑑清單模式">
        ${sorted.map((a) => renderAsanaListRow(a, getAsanaProgress(state, a.id), catMap)).join('')}
      </section>
    `}
  `;
}

function renderAsanaCard(pose, progress, catMap) {
  const m = progress.mastery || 'not_explored';
  const flagsHtml = renderFlagPills(progress.flags);
  return `
    <article class="asana-card m-${escHtml(m)}" data-asana-card="${escHtml(pose.id)}">
      <div class="asana-card-media" data-action="open-asana" data-id="${escHtml(pose.id)}">
        ${renderPoseVisual(pose, progress)}
        <div class="media-overlay-top">
          ${renderImageStatusTag(pose, progress)}
          <button type="button"
            class="card-focus-btn ${progress.flags.inFocusList ? 'active' : ''}"
            data-action="toggle-flag" data-id="${escHtml(pose.id)}" data-flag="inFocusList"
            title="${progress.flags.inFocusList ? '已加入精進清單' : '加入優先精進清單'}"
            aria-label="切換精進清單">
            ${progress.flags.inFocusList ? '★' : '☆'}
          </button>
        </div>
      </div>

      <div class="asana-card-body">
        <div class="asana-title-block" data-action="open-asana" data-id="${escHtml(pose.id)}">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
            <div class="asana-zh">${escHtml(pose.zhName)}</div>
            <span class="mini-tag" style="flex-shrink:0;">${escHtml(DIFFICULTY_ZH[pose.difficulty] || pose.difficulty)}</span>
          </div>
          <div class="asana-en">${escHtml(pose.enName)}</div>
          <div class="asana-sanskrit">${escHtml(pose.sanskritName)}</div>
        </div>

        <div class="asana-tags-row">
          ${(pose.categories || []).slice(0, 3).map((cid) => `<span class="mini-tag">${escHtml(catMap[cid]?.zh || cid)}</span>`).join('')}
        </div>

        ${flagsHtml ? `<div class="asana-tags-row">${flagsHtml}</div>` : ''}

        <!-- Direct Quick Mastery Level Switcher (Section 4) -->
        <div class="quick-mastery-bar">
          <div class="quick-mastery-row" role="group" aria-label="${escHtml(pose.zhName)} 快速掌握程度設定">
            ${MASTERY_LEVELS.map((lv) => `
              <button type="button"
                class="qm-dot-btn ${m === lv.id ? 'active' : ''}"
                data-action="quick-mastery" data-id="${escHtml(pose.id)}" data-level="${lv.id}"
                title="${escHtml(lv.zh)} — ${escHtml(lv.en)}">
                ${escHtml(lv.shortZh)}
              </button>
            `).join('')}
          </div>
          <div class="card-footer-meta">
            <span>${renderMasteryPill(m)}</span>
            <button type="button" class="btn btn-ghost btn-xs" data-action="open-asana" data-id="${escHtml(pose.id)}">成長紀錄 →</button>
          </div>
        </div>
      </div>
    </article>
  `;
}

function renderAsanaListRow(pose, progress, catMap) {
  const m = progress.mastery || 'not_explored';
  return `
    <article class="asana-list-row m-${escHtml(m)}">
      <div class="list-thumb" data-action="open-asana" data-id="${escHtml(pose.id)}">
        ${renderPoseVisual(pose, progress, { compact: true })}
      </div>
      <div style="min-width:0;cursor:pointer;" data-action="open-asana" data-id="${escHtml(pose.id)}">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <strong style="font-family:var(--font-serif);font-size:18px;">${escHtml(pose.zhName)}</strong>
          <span style="font-size:12.5px;color:var(--ink-muted);">${escHtml(pose.enName)}</span>
          <span style="font-family:var(--font-serif);font-style:italic;font-size:12.5px;color:var(--terracotta-deep);">${escHtml(pose.sanskritName)}</span>
        </div>
        <div class="asana-tags-row" style="margin-top:5px;">
          <span class="mini-tag">${escHtml(DIFFICULTY_ZH[pose.difficulty] || pose.difficulty)}</span>
          ${(pose.categories || []).map((cid) => `<span class="mini-tag">${escHtml(catMap[cid]?.zh || cid)}</span>`).join('')}
          ${renderFlagPills(progress.flags)}
        </div>
      </div>
      <div style="min-width:210px;">
        <div class="quick-mastery-row">
          ${MASTERY_LEVELS.map((lv) => `
            <button type="button"
              class="qm-dot-btn ${m === lv.id ? 'active' : ''}"
              data-action="quick-mastery" data-id="${escHtml(pose.id)}" data-level="${lv.id}"
              title="${escHtml(lv.zh)}">
              ${escHtml(lv.shortZh)}
            </button>
          `).join('')}
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:6px;">
        <button type="button" class="btn btn-outline btn-xs" data-action="open-asana" data-id="${escHtml(pose.id)}">詳情與紀錄</button>
      </div>
    </article>
  `;
}

/* ==========================================================================
   3. MY YOGA ATLAS｜我的瑜伽能力總覽
   ========================================================================== */
export function renderAtlasView(ctx) {
  const { catalog, state } = ctx;
  const today = getTodayTaipeiDate();
  const atlas = computeAtlasMetrics(catalog, state, today);
  const c = atlas.counts;
  const total = Math.max(1, c.total);
  const curYear = today.slice(0, 4);

  return `
    <div class="atlas-disclaimer">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="flex-shrink:0;"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
      <span>圖鑑掌握比例僅代表本系統已收錄體式（目前 ${c.total} 式）的個人掌握狀況，<strong>不代表整體瑜伽能力的百分比</strong>。所有數據皆即時由您的實際紀錄計算，絕無預設值。</span>
    </div>

    <section class="kpi-grid">
      <div class="kpi-card"><div class="kpi-label">體式圖鑑總數</div><div class="kpi-value">${c.total}<span class="kpi-unit">式</span></div><div class="kpi-sub">含已初審渲染圖 ${c.renderedImages} 式</div></div>
      <div class="kpi-card"><div class="kpi-label">已評估體式</div><div class="kpi-value">${c.evaluated}<span class="kpi-unit">式</span></div><div class="kpi-sub">尚未嘗試 ${c.not_explored} 式</div></div>
      <div class="kpi-card"><div class="kpi-label">已練習過體式</div><div class="kpi-value">${c.practiced}<span class="kpi-unit">式</span></div><div class="kpi-sub">來自日誌或掌握紀錄</div></div>
      <div class="kpi-card"><div class="kpi-label">可獨立完成（含輕鬆）</div><div class="kpi-value">${c.independentOrAbove}<span class="kpi-unit">式</span></div><div class="kpi-sub">其中獨立完成 ${c.independent} 式</div></div>
      <div class="kpi-card"><div class="kpi-label">穩定且輕鬆完成</div><div class="kpi-value">${c.comfortable}<span class="kpi-unit">式</span></div><div class="kpi-sub">本年度新增 ${atlas.yearMastered.length} 式</div></div>
      <div class="kpi-card"><div class="kpi-label">正在精進中</div><div class="kpi-value">${c.focusList}<span class="kpi-unit">式</span></div><div class="kpi-sub">暫停 ${c.paused} · 不適 ${c.discomfort}</div></div>
    </section>

    <!-- Overall Mastery Distribution Stacked Bar -->
    <section class="card" style="margin-bottom:22px;">
      <div class="card-header">
        <div>
          <h3 class="card-title">個人體式掌握分布</h3>
          <div class="card-subtitle">以五種溫潤色階呈現目前圖鑑的探索輪廓</div>
        </div>
        <button type="button" class="btn btn-outline btn-sm" data-action="save-atlas-snapshot">📸 儲存今日能力地圖快照</button>
      </div>
      <div class="stacked-bar" role="img" aria-label="體式掌握分布長條圖">
        <div class="stacked-seg" style="width:${(c.comfortable / total) * 100}%;background:var(--m-comfortable-bg)" title="穩定輕鬆：${c.comfortable}"></div>
        <div class="stacked-seg" style="width:${(c.independent / total) * 100}%;background:var(--m-independent-accent)" title="可獨立完成：${c.independent}"></div>
        <div class="stacked-seg" style="width:${(c.with_support / total) * 100}%;background:var(--m-support-accent)" title="輔助下完成：${c.with_support}"></div>
        <div class="stacked-seg" style="width:${(c.learning / total) * 100}%;background:var(--m-learning-accent)" title="正在學習：${c.learning}"></div>
        <div class="stacked-seg" style="width:${(c.not_explored / total) * 100}%;background:var(--m-none-bg)" title="尚未嘗試：${c.not_explored}"></div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:14px;font-size:13px;margin-top:8px;">
        ${MASTERY_LEVELS.slice().reverse().map((lv) => `
          <div style="display:flex;align-items:center;gap:6px;">
            <span style="width:11px;height:11px;border-radius:3px;background:${lv.id === 'not_explored' ? lv.bg : lv.color};border:1px solid rgba(0,0,0,.08);"></span>
            <span>${escHtml(lv.zh)}：<strong class="num">${c[lv.id] || 0}</strong></span>
          </div>
        `).join('')}
      </div>
    </section>

    <!-- Category Progress Bars (Section 5) -->
    <section class="card" style="margin-bottom:22px;">
      <div class="card-header">
        <div>
          <h3 class="card-title">各體式分類能力進度條</h3>
          <div class="card-subtitle">同一體式可擁有多個分類標籤；點擊任一分類可直接前往圖鑑瀏覽</div>
        </div>
      </div>
      <div class="cat-progress-list">
        ${atlas.categoryBreakdown.map((item) => {
          const t = Math.max(1, item.total);
          const pctComf = (item.comfortable / t) * 100;
          const pctInd = (item.independent / t) * 100;
          const pctLearn = (item.learningOrSupport / t) * 100;
          return `
            <div class="cat-progress-item" data-action="nav-library-category" data-category="${escHtml(item.category.id)}" role="button" tabindex="0">
              <div class="cat-progress-head">
                <div>
                  <strong style="color:var(--forest-deep);font-size:14.5px;">${escHtml(item.category.zh)}</strong>
                  <span style="font-size:11.5px;color:var(--ink-faint);margin-left:5px;">${escHtml(item.category.en)}</span>
                </div>
                <div class="num" style="font-size:12.5px;color:var(--ink-muted);">
                  已輕鬆掌握 <strong style="color:var(--forest-deep)">${item.comfortable}</strong>／${item.total}
                </div>
              </div>
              <div class="cat-progress-track">
                <div style="width:${pctComf}%;background:var(--m-comfortable-bg);" title="穩定輕鬆：${item.comfortable}"></div>
                <div style="width:${pctInd}%;background:var(--m-independent-accent);" title="獨立完成：${item.independent}"></div>
                <div style="width:${pctLearn}%;background:var(--m-learning-accent);" title="學習／輔助：${item.learningOrSupport}"></div>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--ink-faint);margin-top:6px;">
                <span>獨立含以上：${item.independentOrAbove} 式</span>
                <span>學習／輔助：${item.learningOrSupport} 式</span>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </section>

    <!-- Bottom 3 Cards: Recently Mastered / This Year Mastered / Most Practiced -->
    <div class="grid-3">
      <div class="card">
        <div class="card-header"><div><h3 class="card-title">最近新掌握</h3><div class="card-subtitle">依達成日期排序</div></div></div>
        ${atlas.recentlyMastered.length === 0 ? `<p style="font-size:13px;color:var(--ink-faint);">尚無紀錄，開始更新您的體式程度即可呈現。</p>` : `
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${atlas.recentlyMastered.slice(0, 6).map(({ asana, achievedDate, level }) => `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid var(--border);cursor:pointer;" data-action="open-asana" data-id="${escHtml(asana.id)}">
                <div><div style="font-weight:600;font-size:13.5px;">${escHtml(asana.zhName)}</div><div class="num" style="font-size:11px;color:var(--ink-faint);">${escHtml(achievedDate)}</div></div>
                ${renderMasteryPill(level)}
              </div>
            `).join('')}
          </div>
        `}
      </div>

      <div class="card">
        <div class="card-header"><div><h3 class="card-title">${curYear} 年度新增掌握</h3><div class="card-subtitle">今年新達成獨立或輕鬆的體式</div></div></div>
        ${atlas.yearMastered.length === 0 ? `<p style="font-size:13px;color:var(--ink-faint);">${curYear} 年尚未有新達成紀錄。</p>` : `
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${atlas.yearMastered.slice(0, 6).map(({ asana, achievedDate, level }) => `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid var(--border);cursor:pointer;" data-action="open-asana" data-id="${escHtml(asana.id)}">
                <div><div style="font-weight:600;font-size:13.5px;">${escHtml(asana.zhName)}</div><div class="num" style="font-size:11px;color:var(--ink-faint);">${escHtml(achievedDate)}</div></div>
                ${renderMasteryPill(level)}
              </div>
            `).join('')}
          </div>
        `}
      </div>

      <div class="card">
        <div class="card-header"><div><h3 class="card-title">最常練習的體式</h3><div class="card-subtitle">依練習日誌累計出現次數</div></div></div>
        ${atlas.mostPracticed.length === 0 ? `<p style="font-size:13px;color:var(--ink-faint);">在練習日誌中選填練習過的體式後即會自動統計。</p>` : `
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${atlas.mostPracticed.map(({ asana, count }) => `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid var(--border);cursor:pointer;" data-action="open-asana" data-id="${escHtml(asana.id)}">
                <div style="font-weight:600;font-size:13.5px;">${escHtml(asana.zhName)} <span style="font-size:11.5px;color:var(--ink-faint);font-weight:400;">${escHtml(asana.enName)}</span></div>
                <span class="tag-chip num">${count} 次</span>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    </div>
  `;
}
