/**
 * Yoga Journey — Practice & Body Views:
 * 4. Body Map｜身體能力與感受地圖 (Front & Back Interactive Editorial Human Figure + 13 Regions)
 * 5. Practice Journal｜瑜伽練習日誌 (5-Second Minimalist Quick Log + Rich Optional Details)
 * 6. Calendar｜練習日曆 (Monthly Calendar + Multi-Session Day Inspector + Annual 52-Week Heatmap)
 */
import {
  DURATION_PRESETS,
  DEFAULT_PRACTICE_TYPES,
  INTENSITY_OPTIONS,
  getTodayTaipeiDate,
} from './config.js';
import {
  getAllAsanas,
  getAsanaProgress,
  computePracticeStats,
  buildCalendarMonthGrid,
  buildAnnualHeatmap,
} from './engine.js';
import { escHtml, renderMasteryPill, renderPoseVisual } from './ui_helpers.js';

// Coordinates on Front & Back 200x430 editorial SVG anatomical figures for all 13 regions
const FRONT_HOTSPOTS = [
  { id: 'neck', x: 100, y: 72, label: '頸部' },
  { id: 'shoulders', x: 64, y: 98, label: '肩部' },
  { id: 'wrists', x: 40, y: 214, label: '手腕' },
  { id: 'core', x: 100, y: 168, label: '核心' },
  { id: 'hips', x: 75, y: 204, label: '髖部' },
  { id: 'quads', x: 79, y: 262, label: '大腿前側' },
  { id: 'knees', x: 80, y: 314, label: '膝部' },
  { id: 'ankles', x: 82, y: 386, label: '腳踝' },
];

const BACK_HOTSPOTS = [
  { id: 'neck', x: 100, y: 72, label: '頸部' },
  { id: 'shoulders', x: 136, y: 98, label: '肩部' },
  { id: 'thoracic', x: 100, y: 128, label: '胸椎' },
  { id: 'lower_back', x: 100, y: 176, label: '腰部' },
  { id: 'wrists', x: 160, y: 214, label: '手腕' },
  { id: 'glutes', x: 122, y: 214, label: '臀部' },
  { id: 'hamstrings', x: 120, y: 268, label: '大腿後側' },
  { id: 'calves', x: 118, y: 348, label: '小腿' },
  { id: 'ankles', x: 118, y: 386, label: '腳踝' },
];

/* ==========================================================================
   4. BODY MAP｜身體能力與感受地圖
   ========================================================================== */
export function renderBodyMapView(ctx) {
  const { catalog, state, ui } = ctx;
  const regions = catalog.bodyRegions || [];
  const selectedId = ui.selectedBodyRegion || 'hips';
  const region = regions.find((r) => r.id === selectedId) || regions[0];
  const record = state.bodyAwareness?.[region.id] || { current: null, history: [], mediaIds: [] };
  const cur = record.current || {};
  const allAsanas = getAllAsanas(catalog, state);
  const relatedAsanas = allAsanas.filter((a) => (a.bodyParts || []).includes(region.id));

  const renderFigureSvg = (side, hotspots) => `
    <div class="figure-panel">
      <div class="figure-label">${side === 'front' ? 'FRONT · 正面視圖' : 'BACK · 背面視圖'}</div>
      <svg class="body-svg" viewBox="0 0 200 430" role="img" aria-label="${side === 'front' ? '正面人體身體覺察地圖' : '背面人體身體覺察地圖'}">
        <defs>
          <linearGradient id="figGrad_${side}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#E7EAE2"/>
            <stop offset="100%" stop-color="#DCE1D6"/>
          </linearGradient>
        </defs>
        <!-- Graceful Wellness Editorial Silhouette -->
        <ellipse cx="100" cy="408" rx="46" ry="7" fill="rgba(64,91,77,0.09)"/>
        <!-- Head & Neck -->
        <ellipse cx="100" cy="42" rx="17" ry="21" fill="url(#figGrad_${side})" stroke="#8C9A8C" stroke-width="1.4"/>
        <path d="M92 61 L92 78 L108 78 L108 61" fill="url(#figGrad_${side})" stroke="#8C9A8C" stroke-width="1.3"/>
        <!-- Torso & Pelvis -->
        <path d="M62 94 Q100 80 138 94 L131 154 Q126 176 135 204 Q118 222 100 222 Q82 222 65 204 Q74 176 69 154 Z"
          fill="url(#figGrad_${side})" stroke="#8C9A8C" stroke-width="1.5" stroke-linejoin="round"/>
        ${side === 'back'
          ? '<path d="M100 84 L100 206" stroke="rgba(64,91,77,0.28)" stroke-width="1.3" stroke-dasharray="3 3"/>'
          : '<path d="M74 128 Q100 136 126 128" fill="none" stroke="rgba(64,91,77,0.2)" stroke-width="1.2"/>'}
        <!-- Left & Right Arms -->
        <path d="M63 95 Q49 124 44 166 L36 218 Q33 230 41 232 Q48 232 50 218 L59 166 L68 122"
          fill="url(#figGrad_${side})" stroke="#8C9A8C" stroke-width="1.4" stroke-linejoin="round"/>
        <path d="M137 95 Q151 124 156 166 L164 218 Q167 230 159 232 Q152 232 150 218 L141 166 L132 122"
          fill="url(#figGrad_${side})" stroke="#8C9A8C" stroke-width="1.4" stroke-linejoin="round"/>
        <!-- Left & Right Legs -->
        <path d="M67 205 L68 308 L72 392 Q72 404 86 404 Q94 404 92 394 L92 310 L98 220"
          fill="url(#figGrad_${side})" stroke="#8C9A8C" stroke-width="1.4" stroke-linejoin="round"/>
        <path d="M133 205 L132 308 L128 392 Q128 404 114 404 Q106 404 108 394 L108 310 L102 220"
          fill="url(#figGrad_${side})" stroke="#8C9A8C" stroke-width="1.4" stroke-linejoin="round"/>

        <!-- Interactive Clickable Hotspots -->
        ${hotspots.map((hs) => {
          const rState = state.bodyAwareness?.[hs.id]?.current;
          const cls = [
            'body-hotspot',
            hs.id === region.id ? 'active' : '',
            rState?.discomfort ? 'has-discomfort' : rState ? 'has-log' : '',
          ].filter(Boolean).join(' ');
          return `
            <g class="${cls}" data-action="select-body-region" data-region="${hs.id}" role="button" tabindex="0">
              <circle class="hs-ring" cx="${hs.x}" cy="${hs.y}" r="${hs.id === region.id ? 11 : 8.5}"/>
              <circle class="hs-core" cx="${hs.x}" cy="${hs.y}" r="${hs.id === region.id ? 5 : 3.8}"/>
              <title>${escHtml(hs.label)}</title>
            </g>
          `;
        }).join('')}
      </svg>
    </div>
  `;

  return `
    <div class="atlas-disclaimer">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="flex-shrink:0;"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
      <span>身體能力地圖以溫柔認識自身變化與左右差異為目的，<strong>不提供醫療診斷</strong>；若標記感到不適或有受傷疑慮，請優先休息或諮詢專業醫療與瑜伽老師，切勿強行加深體式。</span>
    </div>

    <div class="body-map-layout">
      <!-- Left: Interactive Front & Back Human Figures + 13 Clickable Region Chips -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">正面與背面身體覺察圖</h3>
            <div class="card-subtitle">點擊身體部位查看相關體式、記錄左右差異與歷史變化</div>
          </div>
        </div>

        <div class="body-figures-stage">
          ${renderFigureSvg('front', FRONT_HOTSPOTS)}
          ${renderFigureSvg('back', BACK_HOTSPOTS)}
        </div>

        <div style="display:flex;gap:14px;font-size:12px;color:var(--ink-faint);margin-top:12px;flex-wrap:wrap;">
          <span>● 淺綠：尚未記錄</span>
          <span style="color:var(--forest-deep);font-weight:600;">● 深森林綠：已有覺察紀錄</span>
          <span style="color:var(--terracotta-deep);font-weight:600;">● 陶土色：標記練習不適</span>
        </div>

        <div class="body-region-chips" role="tablist" aria-label="13 個身體部位選擇">
          ${regions.map((r) => {
            const st = state.bodyAwareness?.[r.id]?.current;
            return `
              <button type="button"
                class="filter-pill ${r.id === region.id ? 'active' : ''}"
                data-action="select-body-region" data-region="${r.id}">
                ${escHtml(r.zh)}${st?.discomfort ? ' · 留意' : st ? ' ✓' : ''}
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <!-- Right: Selected Body Region Check-in, History & Related Asanas -->
      <div style="display:flex;flex-direction:column;gap:18px;">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">${escHtml(region.zh)}｜${escHtml(region.en)}</h3>
              <div class="card-subtitle">
                ${cur.date ? `最近紀錄：${escHtml(cur.date)}（共 ${record.history.length} 筆歷史）` : '尚未建立此部位覺察紀錄'}
              </div>
            </div>
            ${cur.discomfort ? `<span class="flag-pill flag-discomfort">已標記不適 · 建議溫和</span>` : ''}
          </div>

          ${cur.discomfort ? `
            <div class="safety-notice" style="margin-bottom:14px;">
              <strong>溫柔提醒：</strong>您目前標記「${escHtml(region.zh)}」有練習不適（${escHtml(cur.discomfortNote || '已記錄不適')}）。此時不應強行加深相關體式，建議減少負荷、善用輔具或請老師與專業人員評估。
            </div>
          ` : ''}

          <form id="body-awareness-form" data-region="${escHtml(region.id)}" style="display:flex;flex-direction:column;gap:12px;">
            <div class="grid-2" style="gap:10px;">
              <div>
                <label class="field-label" for="ba-date">紀錄日期</label>
                <input id="ba-date" name="date" type="date" class="input" value="${escHtml(getTodayTaipeiDate())}" />
              </div>
              <div>
                <label class="field-label" for="ba-lr">左側及右側差異</label>
                <input id="ba-lr" name="leftRightDiff" class="input" value="${escHtml(cur.leftRightDiff || '')}" placeholder="例如：右側較緊、左側外旋較順" />
              </div>
            </div>

            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;">
              <div>
                <label class="field-label" for="ba-mob">活動度 (1-5)</label>
                <input id="ba-mob" name="mobilityScore" type="number" min="1" max="5" class="input" value="${cur.mobilityScore ?? ''}" placeholder="1-5" />
              </div>
              <div>
                <label class="field-label" for="ba-tight">緊繃感 (1-5)</label>
                <input id="ba-tight" name="tightnessScore" type="number" min="1" max="5" class="input" value="${cur.tightnessScore ?? ''}" placeholder="1-5" />
              </div>
              <div>
                <label class="field-label" for="ba-stab">穩定性 (1-5)</label>
                <input id="ba-stab" name="stabilityScore" type="number" min="1" max="5" class="input" value="${cur.stabilityScore ?? ''}" placeholder="1-5" />
              </div>
              <div>
                <label class="field-label" for="ba-str">力量感受 (1-5)</label>
                <input id="ba-str" name="strengthScore" type="number" min="1" max="5" class="input" value="${cur.strengthScore ?? ''}" placeholder="1-5" />
              </div>
            </div>

            <label style="display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:600;color:var(--terracotta-deep);cursor:pointer;">
              <input name="discomfort" type="checkbox" ${cur.discomfort ? 'checked' : ''} />
              <span>目前在練習中感到此部位不適（不會觸發診斷，僅作為溫柔保護提醒）</span>
            </label>

            <div>
              <label class="field-label" for="ba-discomfort-note">不適情境與避開動作備註（選填）</label>
              <input id="ba-discomfort-note" name="discomfortNote" class="input" value="${escHtml(cur.discomfortNote || '')}" placeholder="例如：深蹲或膝蓋直接跪硬墊時較敏感" />
            </div>

            <div>
              <label class="field-label" for="ba-improve">最近改善的變化（選填，將同步出現於成長時間軸）</label>
              <input id="ba-improve" name="recentImprovement" class="input" placeholder="例如：睡鴿式臀部更貼近墊面，呼吸較能放鬆" />
            </div>

            <details class="card-soft" style="padding:12px 14px;">
              <summary style="cursor:pointer;font-size:13px;font-weight:600;color:var(--forest-deep);">選填：一致量測方式的活動度參考數據（非醫療診斷）</summary>
              <div class="grid-2" style="gap:10px;margin-top:10px;">
                <div>
                  <label class="field-label">量測項目</label>
                  <input name="metricLabel" class="input" value="${escHtml(cur.metricLabel || '')}" placeholder="例如：坐姿前彎指尖距腳掌" />
                </div>
                <div>
                  <label class="field-label">量測數值</label>
                  <input name="metricValue" class="input" value="${escHtml(cur.metricValue || '')}" placeholder="例如：+2 cm / 觸及腳踝" />
                </div>
              </div>
              <div style="margin-top:8px;">
                <label class="field-label">一致量測條件備註</label>
                <input name="metricMethod" class="input" value="${escHtml(cur.metricMethod || '')}" placeholder="例如：暖身 10 分鐘後、微收核心不圓背狀態下量測" />
              </div>
            </details>

            <div>
              <label class="field-label" for="ba-notes">個人覺察備註</label>
              <textarea id="ba-notes" name="notes" class="textarea" placeholder="記錄身體回饋、輔具感受或老師提醒...">${escHtml(cur.notes || '')}</textarea>
            </div>

            <div>
              <label class="field-label" for="ba-photo">附加私人照片（選填，僅存本機與私人雲端）</label>
              <input id="ba-photo" name="photo" type="file" accept="image/*" class="input" />
            </div>

            <div style="display:flex;justify-content:flex-end;">
              <button type="submit" class="btn btn-primary">儲存「${escHtml(region.zh)}」覺察紀錄</button>
            </div>
          </form>
        </div>

        <!-- Related Asanas for this Body Region -->
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">與「${escHtml(region.zh)}」相關的體式（${relatedAsanas.length} 式）</h3>
              <div class="card-subtitle">${cur.discomfort ? '目前此部位有不適標記，以下僅供查詢與檢視注意事項，請勿勉強練習' : '點擊體式卡片可查看輔具版本、注意事項與個人紀錄'}</div>
            </div>
            <button type="button" class="btn btn-ghost btn-xs" data-action="nav-library-body" data-body="${escHtml(region.id)}">在圖鑑開啟全部 →</button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(178px,1fr));gap:10px;max-height:300px;overflow-y:auto;">
            ${relatedAsanas.slice(0, 18).map((a) => {
              const p = getAsanaProgress(state, a.id);
              return `
                <div class="card-soft" style="padding:10px;display:flex;align-items:center;gap:9px;cursor:pointer;" data-action="open-asana" data-id="${escHtml(a.id)}">
                  <div class="list-thumb" style="width:46px;height:46px;">${renderPoseVisual(a, p, { compact: true })}</div>
                  <div style="min-width:0;">
                    <div style="font-weight:600;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(a.zhName)}</div>
                    <div style="margin-top:3px;">${renderMasteryPill(p.mastery)}</div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Region History & Photos -->
        ${record.history.length > 0 ? `
          <div class="card">
            <div class="card-header"><div><h3 class="card-title">「${escHtml(region.zh)}」歷史覺察紀錄</h3></div></div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${record.history.slice(0, 8).map((h) => `
                <div class="card-soft" style="padding:12px 14px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                    <strong class="num" style="color:var(--forest-deep)">${escHtml(h.date)}</strong>
                    <div style="font-size:12px;color:var(--ink-muted);">
                      ${h.mobilityScore ? `活動度 ${h.mobilityScore}/5 · ` : ''}
                      ${h.tightnessScore ? `緊繃 ${h.tightnessScore}/5 · ` : ''}
                      ${h.stabilityScore ? `穩定 ${h.stabilityScore}/5 · ` : ''}
                      ${h.strengthScore ? `力量 ${h.strengthScore}/5` : ''}
                    </div>
                  </div>
                  ${h.leftRightDiff ? `<div style="font-size:12.5px;margin-top:4px;"><strong>左右差異：</strong>${escHtml(h.leftRightDiff)}</div>` : ''}
                  ${h.recentImprovement ? `<div style="font-size:12.5px;color:var(--forest-deep);margin-top:4px;"><strong>改善變化：</strong>${escHtml(h.recentImprovement)}</div>` : ''}
                  ${h.metricLabel ? `<div style="font-size:12px;color:var(--ink-muted);margin-top:4px;">量測（${escHtml(h.metricLabel)}）：${escHtml(h.metricValue)}${h.metricMethod ? `（${escHtml(h.metricMethod)}）` : ''}</div>` : ''}
                  ${h.notes ? `<div style="font-size:12.5px;color:var(--ink-muted);margin-top:4px;">${escHtml(h.notes)}</div>` : ''}
                  ${(h.mediaIds || []).length > 0 ? `
                    <div class="photo-thumb-grid" style="margin-top:8px;">
                      ${h.mediaIds.map((mid) => `<div class="photo-thumb-card"><img data-media-id="${escHtml(mid)}" alt="身體覺察照片" /></div>`).join('')}
                    </div>
                  ` : ''}
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

/* ==========================================================================
   5. PRACTICE JOURNAL｜瑜伽練習日誌
   ========================================================================== */
export function renderJournalView(ctx) {
  const { catalog, state, ui } = ctx;
  const today = getTodayTaipeiDate();
  const practice = computePracticeStats(state, today);
  const asanas = getAllAsanas(catalog, state);
  const asanaById = Object.fromEntries(asanas.map((a) => [a.id, a]));
  const types = [...DEFAULT_PRACTICE_TYPES, ...(state.settings?.customPracticeTypes || [])];

  const filterType = ui.journalFilterType || 'all';
  const sessions = (state.practiceSessions || []).filter((s) => filterType === 'all' || s.practiceType === filterType);

  return `
    <!-- 5-Second Minimalist Inline Quick-Add Strip -->
    <section class="card" style="margin-bottom:22px;background:linear-gradient(135deg,#FFFFFF 0%,#F7F5EF 100%);">
      <div class="card-header">
        <div>
          <h3 class="card-title">五秒極簡紀錄｜記下今天的瑜伽時光</h3>
          <div class="card-subtitle">僅「練習日期」與「時間長度」為必填；加入體式不會自動改變掌握等級</div>
        </div>
        <button type="button" class="btn btn-outline btn-sm" data-action="open-quick-log">開啟完整紀錄（含選填與體式圖片挑選）</button>
      </div>
      <form id="inline-quick-log-form" style="display:flex;flex-direction:column;gap:14px;">
        <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;">
          <div style="width:165px;">
            <label class="field-label" for="iq-date">練習日期 *</label>
            <input id="iq-date" name="date" type="date" class="input" value="${escHtml(today)}" required />
          </div>
          <div style="width:130px;">
            <label class="field-label" for="iq-dur">分鐘數 *</label>
            <input id="iq-dur" name="durationMinutes" type="number" min="1" max="600" class="input num" value="60" required />
          </div>
          <div style="min-width:170px;flex:1;">
            <label class="field-label" for="iq-type">課程類型（選填）</label>
            <select id="iq-type" name="practiceType" class="select">
              <option value="">不指定</option>
              ${types.map((t) => `<option value="${escHtml(t)}">${escHtml(t)}</option>`).join('')}
            </select>
          </div>
          <div style="min-width:190px;flex:1.4;">
            <label class="field-label" for="iq-note">一句感受（選填）</label>
            <input id="iq-note" name="notes" class="input" placeholder="例如：下班後上了一小時流動瑜伽，肩頸放鬆很多" />
          </div>
          <button type="submit" class="btn btn-primary">立即儲存</button>
        </div>
        <div class="duration-chips" aria-label="快速時間選項">
          ${DURATION_PRESETS.map((m) => `
            <button type="button" class="dur-chip ${m === 60 ? 'active' : ''}" data-action="inline-dur-preset" data-mins="${m}">${m} 分</button>
          `).join('')}
        </div>
      </form>
    </section>

    <div class="library-meta-bar">
      <div>
        累計 <strong class="num">${practice.totalSessions}</strong> 次練習 · <strong class="num">${practice.totalHours}</strong> 小時 · 共 <strong class="num">${practice.totalPracticeDays}</strong> 個練習日
      </div>
      <div style="display:flex;align-items:center;gap:8px;">
        <select id="journal-type-filter" class="select" style="width:auto;padding:6px 12px;font-size:13px;">
          <option value="all">全部課程類型</option>
          ${types.map((t) => `<option value="${escHtml(t)}" ${filterType === t ? 'selected' : ''}>${escHtml(t)}</option>`).join('')}
        </select>
        <button type="button" class="btn btn-outline btn-sm" data-action="export-practice-csv">匯出 CSV</button>
      </div>
    </div>

    ${sessions.length === 0 ? `
      <div class="empty-state">
        <div class="empty-state-title">尚無符合條件的練習日誌</div>
        <p style="margin:0;font-size:13.5px;">可直接使用上方五秒紀錄，或點擊「新增今日瑜伽紀錄」自由補上課程、老師與心情。</p>
      </div>
    ` : `
      <section style="display:flex;flex-direction:column;gap:14px;">
        ${sessions.map((s) => `
          <article class="session-card">
            <div class="session-head">
              <div style="display:flex;align-items:center;gap:9px;flex-wrap:wrap;">
                <strong class="num" style="font-family:var(--font-serif);font-size:20px;color:var(--forest-deep);">${escHtml(s.date)}</strong>
                ${s.startTime ? `<span class="num" style="font-size:12.5px;color:var(--ink-faint);">${escHtml(s.startTime)}</span>` : ''}
                <span class="mastery-pill mastery-independent num">${escHtml(s.durationMinutes)} 分鐘</span>
                ${s.practiceType ? `<span class="tag-chip">${escHtml(s.practiceType)}</span>` : ''}
                ${s.intensity ? `<span class="tag-chip">${escHtml(INTENSITY_OPTIONS.find((x) => x.id === s.intensity)?.zh || s.intensity)}</span>` : ''}
                ${s.teacher ? `<span style="font-size:12.5px;color:var(--ink-muted);">老師：${escHtml(s.teacher)}</span>` : ''}
                ${s.location ? `<span style="font-size:12.5px;color:var(--ink-faint);">＠ ${escHtml(s.location)}</span>` : ''}
              </div>
              <div style="display:flex;gap:6px;">
                <button type="button" class="btn btn-outline btn-xs" data-action="edit-session" data-id="${escHtml(s.id)}">編輯</button>
                <button type="button" class="btn btn-ghost btn-xs" data-action="delete-session" data-id="${escHtml(s.id)}">刪除</button>
              </div>
            </div>

            ${s.bodyFeeling || s.moodChange ? `
              <div style="display:flex;flex-wrap:wrap;gap:14px;font-size:13px;color:var(--ink-muted);">
                ${s.bodyFeeling ? `<span><strong>身體感受：</strong>${escHtml(s.bodyFeeling)}</span>` : ''}
                ${s.moodChange ? `<span><strong>心情變化：</strong>${escHtml(s.moodChange)}</span>` : ''}
              </div>
            ` : ''}

            ${s.notes ? `<div style="font-size:14px;color:var(--ink);white-space:pre-line;">${escHtml(s.notes)}</div>` : ''}

            ${(s.practicedAsanaIds || []).length > 0 || (s.highlightAsanaIds || []).length > 0 ? `
              <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
                ${(s.highlightAsanaIds || []).map((id) => {
                  const a = asanaById[id];
                  return a ? `<button type="button" class="flag-pill flag-inFocusList" data-action="open-asana" data-id="${escHtml(id)}">★ ${escHtml(a.zhName)}</button>` : '';
                }).join('')}
                ${(s.practicedAsanaIds || []).filter((id) => !(s.highlightAsanaIds || []).includes(id)).map((id) => {
                  const a = asanaById[id];
                  return a ? `<button type="button" class="mini-tag" style="cursor:pointer;" data-action="open-asana" data-id="${escHtml(id)}">${escHtml(a.zhName)}</button>` : '';
                }).join('')}
              </div>
            ` : ''}

            ${(s.mediaIds || []).length > 0 ? `
              <div class="photo-thumb-grid">
                ${s.mediaIds.map((mid) => {
                  const meta = state.mediaIndex?.[mid];
                  return `<div class="photo-thumb-card">${meta?.kind === 'video' ? `<video data-media-id="${escHtml(mid)}" controls></video>` : `<img data-media-id="${escHtml(mid)}" alt="練習紀錄照片" />`}</div>`;
                }).join('')}
              </div>
            ` : ''}
          </article>
        `).join('')}
      </section>
    `}
  `;
}

/* ==========================================================================
   6. CALENDAR｜練習日曆（月曆＋年度熱力圖＋單日檢視）
   ========================================================================== */
export function renderCalendarView(ctx) {
  const { state, ui } = ctx;
  const today = getTodayTaipeiDate();
  const year = ui.calendarYear;
  const month = ui.calendarMonth;
  const selectedDate = ui.calendarSelectedDate || today;
  const practice = computePracticeStats(state, today);

  const cells = buildCalendarMonthGrid(year, month, state.practiceSessions, state.plannedCalendarEvents, today);
  const heatCells = buildAnnualHeatmap(year, practice.dailyMinutes);
  const selectedSessions = (state.practiceSessions || []).filter((s) => s.date === selectedDate);
  const selectedPlanned = (state.plannedCalendarEvents || []).filter((e) => e.date === selectedDate);
  const selectedTotalMin = selectedSessions.reduce((acc, s) => acc + Number(s.durationMinutes || 0), 0);

  const monthPrefix = `${year}-${String(month).padStart(2, '0')}`;
  const viewMonthMins = practice.monthlyMinutes[monthPrefix] || 0;
  const viewYearMins = practice.yearlyMinutes[String(year)] || 0;

  return `
    <section class="kpi-grid" style="grid-template-columns:repeat(5,minmax(0,1fr));">
      <div class="kpi-card"><div class="kpi-label">本週練習次數</div><div class="kpi-value">${practice.weekSessions}<span class="kpi-unit">次</span></div><div class="kpi-sub">${practice.weekMinutes} 分鐘</div></div>
      <div class="kpi-card"><div class="kpi-label">${year}/${String(month).padStart(2, '0')} 累積時間</div><div class="kpi-value">${Math.round((viewMonthMins / 60) * 10) / 10}<span class="kpi-unit">小時</span></div><div class="kpi-sub">${viewMonthMins} 分鐘</div></div>
      <div class="kpi-card"><div class="kpi-label">${year} 年累積時間</div><div class="kpi-value">${Math.round((viewYearMins / 60) * 10) / 10}<span class="kpi-unit">小時</span></div><div class="kpi-sub">${viewYearMins} 分鐘</div></div>
      <div class="kpi-card"><div class="kpi-label">歷年練習天數</div><div class="kpi-value">${practice.totalPracticeDays}<span class="kpi-unit">天</span></div><div class="kpi-sub">共 ${practice.totalSessions} 次紀錄</div></div>
      <div class="kpi-card"><div class="kpi-label">歷年練習總時數</div><div class="kpi-value">${practice.totalHours}<span class="kpi-unit">小時</span></div><div class="kpi-sub">溫和累積的身體時間</div></div>
    </section>

    <div class="grid-asymmetric" style="margin-bottom:22px;">
      <!-- Monthly Calendar -->
      <div class="card">
        <div class="card-header" style="align-items:center;">
          <div style="display:flex;align-items:center;gap:10px;">
            <button type="button" class="btn btn-outline btn-xs" data-action="cal-prev-month">← 上月</button>
            <h3 class="card-title num">${year} 年 ${String(month).padStart(2, '0')} 月</h3>
            <button type="button" class="btn btn-outline btn-xs" data-action="cal-next-month">下月 →</button>
          </div>
          <button type="button" class="btn btn-ghost btn-xs" data-action="cal-today">回到今天</button>
        </div>

        <div class="cal-grid">
          ${['一', '二', '三', '四', '五', '六', '日'].map((d) => `<div class="cal-dow">${d}</div>`).join('')}
          ${cells.map((c) => `
            <button type="button"
              class="cal-cell ${c.isCurrentMonth ? '' : 'other-month'} ${c.isToday ? 'today' : ''} ${c.dateStr === selectedDate ? 'selected' : ''} ${c.totalMinutes >= 60 ? 'has-practice-deep' : c.totalMinutes > 0 ? 'has-practice' : ''}"
              data-action="cal-select-date" data-date="${escHtml(c.dateStr)}">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="cal-day-num">${c.day}</span>
                ${c.sessions.length > 1 ? `<span style="font-size:10px;color:var(--forest);font-weight:700;">×${c.sessions.length}</span>` : ''}
              </div>
              <div style="display:flex;flex-direction:column;gap:2px;">
                ${c.totalMinutes > 0 ? `<span class="cal-mins">${c.totalMinutes} 分</span>` : ''}
                ${c.planned.length > 0 ? `<span class="cal-planned-dot">預定 ${c.planned.length}</span>` : ''}
              </div>
            </button>
          `).join('')}
        </div>
      </div>

      <!-- Selected Date Inspector (Supports Multiple Sessions + Planned Calendar Events) -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title num">${escHtml(selectedDate)}</h3>
            <div class="card-subtitle">當日累積 ${selectedTotalMin} 分鐘（共 ${selectedSessions.length} 次練習）</div>
          </div>
          <button type="button" class="btn btn-primary btn-xs" data-action="open-quick-log" data-date="${escHtml(selectedDate)}">＋ 新增此日紀錄</button>
        </div>

        ${selectedPlanned.length > 0 ? `
          <div style="margin-bottom:14px;">
            <div style="font-size:12px;font-weight:600;color:var(--terracotta-deep);margin-bottom:6px;">Google Calendar 預定課程（未自動計入已完成練習）</div>
            ${selectedPlanned.map((ev) => `
              <div class="card-soft" style="padding:11px 13px;border-color:rgba(201,161,143,.45);margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div>
                  <div style="font-weight:600;font-size:13.5px;">${escHtml(ev.title)}</div>
                  <div style="font-size:11.5px;color:var(--ink-faint);">${ev.startTime ? `${escHtml(ev.startTime)} · ` : ''}${ev.durationMinutes} 分鐘${ev.location ? ` · ${escHtml(ev.location)}` : ''}</div>
                </div>
                <button type="button" class="btn btn-outline btn-xs" data-action="convert-planned-event" data-id="${escHtml(ev.id)}">轉為已完成</button>
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${selectedSessions.length === 0 ? `
          <div class="empty-state" style="padding:26px 16px;">
            <div class="empty-state-title" style="font-size:17px;">這一天目前是休息日</div>
            <p style="margin:0 0 12px;font-size:13px;">休息同樣是瑜伽練習的一部分。若有練習可隨時點擊補記，同一天也支援多場練習。</p>
            <button type="button" class="btn btn-outline btn-sm" data-action="open-quick-log" data-date="${escHtml(selectedDate)}">為 ${escHtml(selectedDate)} 新增紀錄</button>
          </div>
        ` : `
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${selectedSessions.map((s) => `
              <div class="card-soft" style="padding:13px 15px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <div>
                    <strong class="num" style="color:var(--forest-deep)">${s.durationMinutes} 分鐘</strong>
                    ${s.practiceType ? `<span class="mini-tag" style="margin-left:6px;">${escHtml(s.practiceType)}</span>` : ''}
                    ${s.startTime ? `<span class="num" style="font-size:11.5px;color:var(--ink-faint);margin-left:6px;">${escHtml(s.startTime)}</span>` : ''}
                  </div>
                  <div style="display:flex;gap:4px;">
                    <button type="button" class="btn btn-ghost btn-xs" data-action="edit-session" data-id="${escHtml(s.id)}">編輯</button>
                    <button type="button" class="btn btn-ghost btn-xs" data-action="delete-session" data-id="${escHtml(s.id)}">刪除</button>
                  </div>
                </div>
                ${s.teacher || s.location ? `<div style="font-size:12px;color:var(--ink-faint);margin-top:4px;">${s.teacher ? `${escHtml(s.teacher)} 老師` : ''}${s.teacher && s.location ? ' · ' : ''}${escHtml(s.location || '')}</div>` : ''}
                ${s.notes ? `<div style="font-size:13px;color:var(--ink-muted);margin-top:6px;">${escHtml(s.notes)}</div>` : ''}
              </div>
            `).join('')}
          </div>
        `}
      </div>
    </div>

    <!-- Annual Heatmap (Minute-shaded, Zero negative streak labels!) -->
    <section class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">${year} 年度練習熱力圖</h3>
          <div class="card-subtitle">以每日實際練習分鐘數溫柔著色；休息日為自然空白，絕不使用中斷懲罰標籤</div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;font-size:11.5px;color:var(--ink-faint);">
          <span>少</span>
          <span class="hm-cell" style="display:inline-block;"></span>
          <span class="hm-cell l1" style="display:inline-block;"></span>
          <span class="hm-cell l2" style="display:inline-block;"></span>
          <span class="hm-cell l3" style="display:inline-block;"></span>
          <span class="hm-cell l4" style="display:inline-block;"></span>
          <span>90+ 分</span>
        </div>
      </div>
      <div class="heatmap-scroll">
        <div class="heatmap-grid">
          ${heatCells.map((hc) => `
            <button type="button"
              class="hm-cell ${hc.inYear && hc.level ? `l${hc.level}` : ''}"
              style="${hc.inYear ? '' : 'opacity:0.18;'}"
              data-action="cal-select-date" data-date="${escHtml(hc.dateStr)}"
              title="${escHtml(hc.dateStr)}：${hc.minutes} 分鐘"></button>
          `).join('')}
        </div>
      </div>
    </section>
  `;
}
