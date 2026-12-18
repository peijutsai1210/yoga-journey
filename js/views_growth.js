/**
 * Yoga Journey — Growth & Configuration Views:
 * 7. Focus List｜我的瑜伽精進清單
 * 8. Timeline｜瑜伽成長時間軸（含三個月／半年／去年／自訂區間能力比較引擎）
 * 9. Settings｜系統設定（Kiki OS Supabase 同步、Life Blueprint 串接、Google Calendar 唯讀預定行程、JSON/CSV 備份與自訂分類）
 */
import {
  MASTERY_LEVELS,
  MASTERY_MAP,
  FOCUS_GOAL_CATEGORIES,
  HOUR_MILESTONES,
  getTodayTaipeiDate,
} from './config.js';
import {
  getAllAsanas,
  getAllCategories,
  getAsanaProgress,
  computePracticeStats,
  computeTimelineEvents,
  comparePeriods,
  addDaysISO,
} from './engine.js';
import { escHtml, renderMasteryPill, renderPoseVisual } from './ui_helpers.js';

/* ==========================================================================
   7. FOCUS LIST｜我的瑜伽精進清單
   ========================================================================== */
export function renderFocusListView(ctx) {
  const { catalog, state } = ctx;
  const asanas = getAllAsanas(catalog, state);
  const asanaById = Object.fromEntries(asanas.map((a) => [a.id, a]));
  const goals = state.focusGoals || [];
  const activeGoals = goals.filter((g) => g.status !== 'completed');
  const completedGoals = goals.filter((g) => g.status === 'completed');

  return `
    <div class="atlas-disclaimer">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="flex-shrink:0;"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>
      <span>所有精進內容完全由您自由決定，<strong>不預設每個體式都必須完成</strong>。除了探索特定體式，也鼓勵設定提升舒適度、呼吸品質、左右平衡與穩定習慣等非高難度目標。</span>
    </div>

    <div class="grid-asymmetric">
      <!-- Active & Completed Focus Goals -->
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">正在進行的精進目標（${activeGoals.length}）</h3>
              <div class="card-subtitle">記錄個人練習重點、老師建議與最新進度</div>
            </div>
          </div>

          ${activeGoals.length === 0 ? `
            <div class="empty-state">
              <div class="empty-state-title">目前尚未建立精進目標</div>
              <p style="margin:0;font-size:13.5px;">可於右側新增一個體式或品質目標，或在體式圖鑑點擊卡片右上角 ★ 快速收藏。</p>
            </div>
          ` : `
            <div style="display:flex;flex-direction:column;gap:14px;">
              ${activeGoals.map((g) => renderGoalCard(g, asanaById, state)).join('')}
            </div>
          `}
        </div>

        ${completedGoals.length > 0 ? `
          <div class="card">
            <div class="card-header">
              <div><h3 class="card-title">已完成／階段回顧的目標（${completedGoals.length}）</h3></div>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${completedGoals.map((g) => renderGoalCard(g, asanaById, state)).join('')}
            </div>
          </div>
        ` : ''}
      </div>

      <!-- Create New Focus Goal Form -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">新增精進目標</h3>
            <div class="card-subtitle">支援「指定圖鑑體式」或「身體品質與習慣目標」</div>
          </div>
        </div>
        <form id="focus-goal-form" style="display:flex;flex-direction:column;gap:12px;">
          <div>
            <label class="field-label" for="fg-cat">目標性質</label>
            <select id="fg-cat" name="goalCategory" class="select">
              ${FOCUS_GOAL_CATEGORIES.map((c) => `<option value="${c.id}">${escHtml(c.zh)}</option>`).join('')}
            </select>
          </div>

          <div>
            <label class="field-label" for="fg-asana">連結體式（選填，若為呼吸／習慣目標可留空）</label>
            <select id="fg-asana" name="asanaId" class="select">
              <option value="">不指定單一體式（建立品質／能力目標）</option>
              ${asanas.map((a) => `<option value="${escHtml(a.id)}">${escHtml(a.zhName)} · ${escHtml(a.enName)}</option>`).join('')}
            </select>
          </div>

          <div>
            <label class="field-label" for="fg-title">目標名稱（若已選體式可留空自動帶入）</label>
            <input id="fg-title" name="title" class="input" placeholder="例如：在臥姿英雄式中保持自然放鬆的呼吸" />
          </div>

          <div class="grid-2" style="gap:10px;">
            <div>
              <label class="field-label" for="fg-cur">目前程度／狀態</label>
              <input id="fg-cur" name="currentLevel" class="input" placeholder="例如：需墊抱枕、右側偏緊" />
            </div>
            <div>
              <label class="field-label" for="fg-des">希望達成的程度／狀態</label>
              <input id="fg-des" name="desiredLevel" class="input" placeholder="例如：能輕鬆停留 10 個深呼吸" />
            </div>
          </div>

          <div class="grid-2" style="gap:10px;">
            <div>
              <label class="field-label" for="fg-start">開始日期</label>
              <input id="fg-start" name="startDate" type="date" class="input" value="${escHtml(getTodayTaipeiDate())}" />
            </div>
            <div>
              <label class="field-label" for="fg-review">預計回顧日期</label>
              <input id="fg-review" name="reviewDate" type="date" class="input" value="${escHtml(addDaysISO(getTodayTaipeiDate(), 60))}" />
            </div>
          </div>

          <div>
            <label class="field-label" for="fg-focus">個人練習重點</label>
            <textarea id="fg-focus" name="practiceFocus" class="textarea" style="min-height:68px;" placeholder="例如：不過度拱腰、留意膝蓋舒適度與吐氣放鬆肩頸"></textarea>
          </div>

          <div>
            <label class="field-label" for="fg-teacher">老師建議（選填）</label>
            <input id="fg-teacher" name="teacherAdvice" class="input" placeholder="記錄老師給予的對齊提示或輔具建議" />
          </div>

          <div>
            <label class="field-label" for="fg-related">相關體式（選填，可按住多選）</label>
            <select id="fg-related" name="relatedAsanaIds" class="select" multiple style="height:92px;">
              ${asanas.slice(0, 60).map((a) => `<option value="${escHtml(a.id)}">${escHtml(a.zhName)} (${escHtml(a.enName)})</option>`).join('')}
            </select>
          </div>

          <div>
            <label class="field-label" for="fg-photo">個人照片（選填）</label>
            <input id="fg-photo" name="photo" type="file" accept="image/*" class="input" />
          </div>

          <button type="submit" class="btn btn-primary">加入我的精進清單</button>
        </form>
      </div>
    </div>
  `;
}

function renderGoalCard(g, asanaById, state) {
  const pose = g.asanaId ? asanaById[g.asanaId] : null;
  const catLabel = FOCUS_GOAL_CATEGORIES.find((c) => c.id === g.goalCategory)?.zh || '精進目標';
  const title = g.title || (pose ? `${pose.zhName}（${pose.enName}）` : '個人精進目標');
  const curDisplay = MASTERY_MAP[g.currentLevel]?.zh || g.currentLevel;
  const desDisplay = MASTERY_MAP[g.desiredLevel]?.zh || g.desiredLevel;

  return `
    <article class="card-soft" style="padding:16px 18px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
        <div style="display:flex;gap:12px;align-items:center;">
          ${pose ? `
            <div class="list-thumb" style="width:58px;height:58px;" data-action="open-asana" data-id="${escHtml(pose.id)}">
              ${renderPoseVisual(pose, getAsanaProgress(state, pose.id), { compact: true })}
            </div>
          ` : ''}
          <div>
            <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
              <span class="tag-chip" style="background:var(--sage-soft);color:var(--forest-deep);">${escHtml(catLabel)}</span>
              ${g.status === 'completed' ? `<span class="mastery-pill mastery-comfortable">已達成回顧</span>` : ''}
            </div>
            <h4 style="margin:5px 0 2px;font-family:var(--font-serif);font-size:19px;color:var(--forest-deep);">${escHtml(title)}</h4>
            <div style="font-size:12px;color:var(--ink-faint);" class="num">
              開始：${escHtml(g.startDate || '—')}${g.reviewDate ? ` · 預計回顧：${escHtml(g.reviewDate)}` : ''}
            </div>
          </div>
        </div>

        <div style="display:flex;gap:6px;flex-shrink:0;">
          <button type="button" class="btn btn-outline btn-xs" data-action="toggle-goal-status" data-id="${escHtml(g.id)}">
            ${g.status === 'completed' ? '重新啟用' : '標記完成'}
          </button>
          <button type="button" class="btn btn-ghost btn-xs" data-action="delete-goal" data-id="${escHtml(g.id)}">刪除</button>
        </div>
      </div>

      ${(curDisplay || desDisplay) ? `
        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:10px;font-size:13px;">
          ${curDisplay ? `<span><strong>目前：</strong>${escHtml(curDisplay)}</span>` : ''}
          ${desDisplay ? `<span><strong>目標方向：</strong>${escHtml(desDisplay)}</span>` : ''}
        </div>
      ` : ''}

      ${g.practiceFocus ? `<div style="font-size:13px;color:var(--ink);margin-top:6px;"><strong>練習重點：</strong>${escHtml(g.practiceFocus)}</div>` : ''}
      ${g.teacherAdvice ? `<div style="font-size:13px;color:var(--terracotta-deep);margin-top:4px;"><strong>老師建議：</strong>${escHtml(g.teacherAdvice)}</div>` : ''}
      ${g.latestProgress ? `<div style="font-size:13px;color:var(--forest-deep);margin-top:4px;"><strong>最新進度：</strong>${escHtml(g.latestProgress)}</div>` : ''}

      ${(g.relatedAsanaIds || []).length > 0 ? `
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:8px;">
          ${g.relatedAsanaIds.map((rid) => {
            const rp = asanaById[rid];
            return rp ? `<button type="button" class="mini-tag" style="cursor:pointer;" data-action="open-asana" data-id="${escHtml(rid)}">${escHtml(rp.zhName)}</button>` : '';
          }).join('')}
        </div>
      ` : ''}

      ${(g.mediaIds || []).length > 0 ? `
        <div class="photo-thumb-grid" style="margin-top:10px;">
          ${g.mediaIds.map((mid) => `<div class="photo-thumb-card"><img data-media-id="${escHtml(mid)}" alt="精進目標照片" /></div>`).join('')}
        </div>
      ` : ''}

      <!-- Quick Progress Note Append -->
      <form class="goal-progress-form" data-goal-id="${escHtml(g.id)}" style="display:flex;gap:8px;margin-top:12px;">
        <input name="progressNote" class="input" style="padding:7px 11px;font-size:13px;" placeholder="寫下這次的最新進度感受..." />
        <button type="submit" class="btn btn-outline btn-xs">更新進度</button>
      </form>
    </article>
  `;
}

/* ==========================================================================
   8. TIMELINE｜瑜伽成長時間軸（含時期比較）
   ========================================================================== */
export function renderTimelineView(ctx) {
  const { catalog, state, ui } = ctx;
  const today = getTodayTaipeiDate();
  const practice = computePracticeStats(state, today);
  const { events, reachedMilestones } = computeTimelineEvents(catalog, state);

  // Period Comparison Dates
  const preset = ui.comparePreset || '3m';
  let dateA = ui.compareDateA || addDaysISO(today, -90);
  let dateB = ui.compareDateB || today;
  if (preset === '3m') { dateA = addDaysISO(today, -90); dateB = today; }
  else if (preset === '6m') { dateA = addDaysISO(today, -180); dateB = today; }
  else if (preset === '1y') { dateA = `${Number(today.slice(0, 4)) - 1}-12-31`; dateB = today; }

  const cmp = comparePeriods(catalog, state, dateA, dateB);

  return `
    <!-- Cumulative Hour Milestones Strip (10 / 50 / 100 / 200 / 500h) -->
    <section class="card" style="margin-bottom:22px;">
      <div class="card-header">
        <div>
          <h3 class="card-title">累積時數里程碑</h3>
          <div class="card-subtitle">目前總累積 ${practice.totalHours} 小時（${practice.totalPracticeDays} 個練習日）</div>
        </div>
        <button type="button" class="btn btn-outline btn-sm" data-action="save-atlas-snapshot">📸 建立能力地圖快照</button>
      </div>
      <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;">
        ${HOUR_MILESTONES.map((h) => {
          const done = reachedMilestones.includes(h);
          const pct = Math.min(100, Math.round((practice.totalHours / h) * 100));
          return `
            <div class="card-soft" style="padding:14px;text-align:center;${done ? 'background:#EAF2EC;border-color:var(--forest);' : ''}">
              <div style="font-family:var(--font-serif);font-size:24px;font-weight:700;color:${done ? 'var(--forest-deep)' : 'var(--ink-muted)'};" class="num">${h}h</div>
              <div style="font-size:11.5px;color:${done ? 'var(--forest-deep)' : 'var(--ink-faint)'};margin:3px 0 8px;">${done ? '✓ 已達成' : `進度 ${pct}%`}</div>
              <div class="cat-progress-track" style="height:6px;"><div style="width:${pct}%;background:${done ? 'var(--forest)' : 'var(--sage)'};"></div></div>
            </div>
          `;
        }).join('')}
      </div>
    </section>

    <!-- Period Comparison Engine (Section 11) -->
    <section class="card" style="margin-bottom:22px;">
      <div class="card-header">
        <div>
          <h3 class="card-title">跨時期能力變化比較</h3>
          <div class="card-subtitle">回顧不同時間點的練習累積與體式掌握變化，看見逐年走過的路</div>
        </div>
        <div class="filter-pills">
          <button type="button" class="filter-pill ${preset === '3m' ? 'active' : ''}" data-action="cmp-preset" data-preset="3m">三個月前 vs 現在</button>
          <button type="button" class="filter-pill ${preset === '6m' ? 'active' : ''}" data-action="cmp-preset" data-preset="6m">半年前 vs 現在</button>
          <button type="button" class="filter-pill ${preset === '1y' ? 'active' : ''}" data-action="cmp-preset" data-preset="1y">去年 vs 今年</button>
          <button type="button" class="filter-pill ${preset === 'custom' ? 'active' : ''}" data-action="cmp-preset" data-preset="custom">自訂日期區間</button>
        </div>
      </div>

      ${preset === 'custom' ? `
        <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;margin-bottom:14px;">
          <div>
            <label class="field-label">比較起始日</label>
            <input id="cmp-date-a" type="date" class="input" value="${escHtml(dateA)}" />
          </div>
          <div>
            <label class="field-label">比較結束日</label>
            <input id="cmp-date-b" type="date" class="input" value="${escHtml(dateB)}" />
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-action="apply-custom-cmp">更新比較</button>
        </div>
      ` : ''}

      <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:14px;">
        <div class="card-soft" style="padding:14px;">
          <div class="kpi-label">期間新增時數</div>
          <div class="kpi-value" style="font-size:26px;">${cmp.hoursDelta >= 0 ? '+' : ''}${cmp.hoursDelta}<span class="kpi-unit">h</span></div>
          <div class="kpi-sub num">${cmp.dateA} → ${cmp.dateB}</div>
        </div>
        <div class="card-soft" style="padding:14px;">
          <div class="kpi-label">期間練習次數</div>
          <div class="kpi-value" style="font-size:26px;">${cmp.sessionsDelta >= 0 ? '+' : ''}${cmp.sessionsDelta}<span class="kpi-unit">次</span></div>
          <div class="kpi-sub num">${cmp.stateA.totalSessions} → ${cmp.stateB.totalSessions} 次</div>
        </div>
        <div class="card-soft" style="padding:14px;">
          <div class="kpi-label">輕鬆掌握體式變化</div>
          <div class="kpi-value" style="font-size:26px;">${cmp.comfortableDelta >= 0 ? '+' : ''}${cmp.comfortableDelta}<span class="kpi-unit">式</span></div>
          <div class="kpi-sub num">${cmp.stateA.counts.comfortable} → ${cmp.stateB.counts.comfortable} 式</div>
        </div>
        <div class="card-soft" style="padding:14px;">
          <div class="kpi-label">獨立含以上變化</div>
          <div class="kpi-value" style="font-size:26px;">${cmp.independentDelta >= 0 ? '+' : ''}${cmp.independentDelta}<span class="kpi-unit">式</span></div>
          <div class="kpi-sub num">${cmp.stateA.counts.independent + cmp.stateA.counts.comfortable} → ${cmp.stateB.counts.independent + cmp.stateB.counts.comfortable} 式</div>
        </div>
      </div>

      ${cmp.newlyComfortable.length > 0 || cmp.newlyIndependent.length > 0 || cmp.newlyExplored.length > 0 ? `
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:12.5px;">
          ${cmp.newlyComfortable.length > 0 ? `<span><strong>期間新達成輕鬆完成：</strong>${cmp.newlyComfortable.map((p) => `<span class="mastery-pill mastery-comfortable" style="margin:2px;">${escHtml(p.zhName)}</span>`).join('')}</span>` : ''}
          ${cmp.newlyIndependent.length > 0 ? `<span><strong>期間新達成獨立完成：</strong>${cmp.newlyIndependent.map((p) => `<span class="mastery-pill mastery-independent" style="margin:2px;">${escHtml(p.zhName)}</span>`).join('')}</span>` : ''}
          ${cmp.newlyExplored.length > 0 ? `<span><strong>期間新開始探索：</strong>${cmp.newlyExplored.slice(0, 8).map((p) => `<span class="tag-chip" style="margin:2px;">${escHtml(p.zhName)}</span>`).join('')}</span>` : ''}
        </div>
      ` : `<div style="font-size:13px;color:var(--ink-faint);">此比較區間內尚未有掌握等級變化記錄；隨著長期累積，這裡將清晰展現您的成長軌跡。</div>`}
    </section>

    <!-- Automatic Chronological Growth Timeline -->
    <section class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">個人瑜伽成長時間軸</h3>
          <div class="card-subtitle">自動彙整開始日期、體式首次達成、時數里程碑、能力快照、身體改善與心得照片</div>
        </div>
      </div>
      ${events.length === 0 ? `
        <div class="empty-state">
          <div class="empty-state-title">時間軸正等待您的第一個足跡</div>
          <p style="margin:0 0 14px;font-size:13.5px;">新增第一次瑜伽練習或在圖鑑更新體式狀態後，系統會自動為您編織專屬成長時間軸。</p>
          <button type="button" class="btn btn-primary btn-sm" data-action="open-quick-log">＋ 記錄今天的第一場練習</button>
        </div>
      ` : `
        <div class="timeline-list">
          ${events.map((ev) => `
            <article class="timeline-item ${escHtml(ev.kind)}">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                <span class="tag-chip" style="background:var(--sage-soft);color:var(--forest-deep);font-weight:600;">${escHtml(ev.badge)}</span>
                <span class="num" style="font-size:12.5px;color:var(--ink-faint);">${escHtml(ev.date)}</span>
              </div>
              <h4 style="margin:8px 0 4px;font-family:var(--font-serif);font-size:19px;color:var(--forest-deep);">
                ${ev.asanaId ? `<a href="#" data-action="open-asana" data-id="${escHtml(ev.asanaId)}">${escHtml(ev.title)}</a>` : escHtml(ev.title)}
              </h4>
              ${ev.desc ? `<p style="margin:0;font-size:13.5px;color:var(--ink-muted);">${escHtml(ev.desc)}</p>` : ''}
              ${(ev.mediaIds || []).length > 0 ? `
                <div class="photo-thumb-grid" style="margin-top:10px;">
                  ${ev.mediaIds.map((mid) => `<div class="photo-thumb-card"><img data-media-id="${escHtml(mid)}" alt="成長紀錄照片" /></div>`).join('')}
                </div>
              ` : ''}
            </article>
          `).join('')}
        </div>
      `}
    </section>
  `;
}

/* ==========================================================================
   9. SETTINGS｜系統設定、Kiki OS 同步、Google Calendar 唯讀串接與資料備份
   ========================================================================== */
export function renderSettingsView(ctx) {
  const { catalog, state, sync } = ctx;
  const supaCfg = sync.getSupabaseConfig();
  const session = sync.getSession();
  const calCfg = sync.getCalendarProxyConfig();
  const bpSummary = sync.lifeBlueprintSummary;
  const customCats = state.customCategories || [];
  const customTypes = state.settings?.customPracticeTypes || [];

  return `
    <div class="grid-2">
      <!-- 1. General & Kiki OS Integration -->
      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">個人偏好與 Kiki OS 整合</h3>
            <div class="card-subtitle">設定返回入口、年度練習時數目標與開始練習日期</div>
          </div>
        </div>
        <form id="settings-general-form" style="display:flex;flex-direction:column;gap:12px;">
          <div>
            <label class="field-label" for="set-kiki-url">Kiki OS 主系統返回連結</label>
            <input id="set-kiki-url" name="kikiOsUrl" class="input" value="${escHtml(state.settings?.kikiOsUrl || '')}" />
          </div>
          <div class="grid-2" style="gap:10px;">
            <div>
              <label class="field-label" for="set-annual-goal">年度瑜伽練習時數目標（小時）</label>
              <input id="set-annual-goal" name="annualHoursGoal" type="number" min="1" max="2000" class="input num" value="${escHtml(state.settings?.annualHoursGoal || 100)}" />
            </div>
            <div>
              <label class="field-label" for="set-start-date">瑜伽旅程開始日期</label>
              <input id="set-start-date" name="yogaStartDate" type="date" class="input" value="${escHtml(state.settings?.yogaStartDate || '')}" />
            </div>
          </div>
          <div>
            <label class="field-label" for="set-custom-types">自訂課程類型（以逗號分隔）</label>
            <input id="set-custom-types" name="customPracticeTypes" class="input" value="${escHtml(customTypes.join(', '))}" placeholder="例如：空中瑜伽, 脈輪流動, 牆繩瑜伽" />
          </div>
          <div style="display:flex;justify-content:flex-end;">
            <button type="submit" class="btn btn-primary btn-sm">儲存設定</button>
          </div>
        </form>

        <hr style="border:0;border-top:1px solid var(--border);margin:18px 0;" />

        <div>
          <h4 style="margin:0 0 8px;font-size:14.5px;color:var(--forest-deep);">新增自訂體式分類</h4>
          <form id="custom-category-form" style="display:flex;gap:8px;flex-wrap:wrap;">
            <input name="zh" class="input" style="flex:1;min-width:120px;" placeholder="中文分類名（如：牆面輔助）" required />
            <input name="en" class="input" style="flex:1;min-width:120px;" placeholder="English Name (Wall Props)" />
            <button type="submit" class="btn btn-outline btn-sm">新增分類</button>
          </form>
          ${customCats.length > 0 ? `
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;">
              ${customCats.map((c) => `<span class="tag-chip">${escHtml(c.zh)} ${c.en ? `· ${escHtml(c.en)}` : ''}</span>`).join('')}
            </div>
          ` : ''}
        </div>
      </section>

      <!-- 2. Kiki OS Supabase Private Cross-Device Sync & Life Blueprint Bridge -->
      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Kiki OS Supabase 跨裝置同步</h3>
            <div class="card-subtitle">與 Life Blueprint / Mileage Optimizer 共用免費 Supabase 專案與嚴格 RLS 隱私隔離</div>
          </div>
          ${session ? `<span class="mastery-pill mastery-independent">已登入</span>` : `<span class="mastery-pill mastery-not_explored">本機離線模式</span>`}
        </div>

        <form id="supabase-config-form" style="display:flex;flex-direction:column;gap:10px;margin-bottom:14px;">
          <div>
            <label class="field-label">Supabase Project URL</label>
            <input name="url" class="input" value="${escHtml(supaCfg.url)}" />
          </div>
          <div>
            <label class="field-label">Publishable / Anon Key</label>
            <input name="anonKey" class="input" value="${escHtml(supaCfg.anonKey)}" />
          </div>
          <div style="display:flex;justify-content:flex-end;">
            <button type="submit" class="btn btn-outline btn-xs">儲存端點設定</button>
          </div>
        </form>

        ${session ? `
          <div class="card-soft" style="padding:14px;">
            <div style="font-size:13px;margin-bottom:10px;">
              目前帳號：<strong>${escHtml(session.user?.email || '')}</strong>
              ${sync.lastSyncedAt ? `<div style="font-size:11.5px;color:var(--ink-faint);margin-top:3px;">上次同步：${escHtml(sync.lastSyncedAt.slice(0, 19).replace('T', ' '))}</div>` : ''}
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              <button type="button" class="btn btn-primary btn-sm" data-action="sync-supabase-now">立即雙向同步</button>
              <button type="button" class="btn btn-outline btn-sm" data-action="fetch-life-blueprint">讀取 Life Blueprint 健康目標</button>
              <button type="button" class="btn btn-ghost btn-sm" data-action="signout-supabase">登出</button>
            </div>
            ${bpSummary ? `
              <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border);font-size:12.5px;">
                <strong>已連結 Life Blueprint（健康與體態 dim_health）：</strong>
                <div>目標數：${bpSummary.healthGoals.length} · KPI 數：${bpSummary.healthKpis.length} · 瑜伽相關成就：${bpSummary.yogaArchives.length}</div>
              </div>
            ` : ''}
          </div>
        ` : `
          <form id="supabase-login-form" style="display:flex;flex-direction:column;gap:10px;">
            <div class="grid-2" style="gap:10px;">
              <div>
                <label class="field-label">Kiki OS 帳號 Email</label>
                <input name="email" type="email" class="input" placeholder="you@example.com" required />
              </div>
              <div>
                <label class="field-label">密碼</label>
                <input name="password" type="password" class="input" placeholder="••••••••" required />
              </div>
            </div>
            <button type="submit" class="btn btn-primary btn-sm">登入並啟用跨裝置同步</button>
          </form>
        `}

        <div style="margin-top:12px;display:flex;flex-wrap:wrap;gap:8px;">
          <button type="button" class="btn btn-outline btn-xs" data-action="export-blueprint-bridge">匯出 Life Blueprint 年度成果 JSON</button>
        </div>
      </section>

      <!-- 3. Optional Google Calendar Read-Only Schedule -->
      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Google Calendar 瑜伽行程串接（唯讀預定）</h3>
            <div class="card-subtitle">行程僅作為「預定課程」顯示於日曆中，絕不自動視為已完成練習</div>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:12px;">
          <div class="card-soft" style="padding:14px;">
            <div style="font-weight:600;font-size:13.5px;margin-bottom:6px;">方式一：匯入 Google Calendar .ics 檔案（免部署、最簡單）</div>
            <div style="font-size:12.5px;color:var(--ink-muted);margin-bottom:10px;">系統僅擷取標題含關鍵字（瑜伽 / 瑜珈 / yoga）的課程作為日曆預定提醒。</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-outline btn-sm" data-action="trigger-ics-import">選擇 .ics 檔案匯入預定行程</button>
              ${(state.plannedCalendarEvents || []).length > 0 ? `
                <button type="button" class="btn btn-ghost btn-sm" data-action="clear-planned-events">清除預定行程（${state.plannedCalendarEvents.length}）</button>
              ` : ''}
            </div>
          </div>

          <form id="calendar-gas-form" class="card-soft" style="padding:14px;display:flex;flex-direction:column;gap:8px;">
            <div style="font-weight:600;font-size:13.5px;">方式二：連結私人 Google Apps Script 唯讀代理（免費）</div>
            <div style="font-size:12px;color:var(--ink-muted);">將本專案 <code>gas/CalendarProxy.gs</code> 部署至您的 Google 帳號即可自動讀取近 60 天預定瑜伽課。</div>
            <input name="webAppUrl" class="input" value="${escHtml(calCfg.webAppUrl)}" placeholder="https://script.google.com/macros/s/.../exec" />
            <input name="apiToken" class="input" value="${escHtml(calCfg.apiToken)}" placeholder="個人 API Token" />
            <div style="display:flex;gap:8px;">
              <button type="submit" class="btn btn-outline btn-xs">儲存設定</button>
              <button type="button" class="btn btn-primary btn-xs" data-action="sync-calendar-gas">同步預定行程</button>
            </div>
          </form>
        </div>
      </section>

      <!-- 4. Export, Backup & Restore -->
      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">資料匯出、完整備份與還原</h3>
            <div class="card-subtitle">所有練習日誌、能力地圖、體式進度與私人照片皆由您完全掌控</div>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <button type="button" class="btn btn-primary btn-sm" data-action="export-json" data-media="0">匯出輕量 JSON 備份</button>
            <button type="button" class="btn btn-outline btn-sm" data-action="export-json" data-media="1">匯出完整 JSON（含私人照片）</button>
            <button type="button" class="btn btn-outline btn-sm" data-action="trigger-json-restore">匯入 JSON 還原</button>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <button type="button" class="btn btn-outline btn-sm" data-action="export-practice-csv">匯出練習日誌 CSV</button>
            <button type="button" class="btn btn-outline btn-sm" data-action="export-atlas-csv">匯出體式能力地圖 CSV</button>
          </div>
          <div class="field-hint" style="margin-top:6px;">
            目前圖鑑收錄 ${getAllAsanas(catalog, state).length} 式（含自訂 ${(state.customAsanas || []).length} 式）、${getAllCategories(catalog, state).length} 個分類、${(state.practiceSessions || []).length} 筆練習紀錄、${Object.keys(state.mediaIndex || {}).length} 個私人媒體檔案。
          </div>
        </div>
      </section>
    </div>
  `;
}
