/**
 * Yoga Journey — Modals:
 * 1. 5-Second Minimalist Quick Practice Log Modal (with Visual Pose Thumbnail Picker)
 * 2. Asana Progress Journal Modal (Section 9 — Full Specs, Non-Destructive History, Side-by-Side Photo Compare)
 * 3. Custom Asana Creator Modal
 */
import {
  MASTERY_LEVELS,
  MASTERY_MAP,
  BODY_STATUS_FLAGS,
  DURATION_PRESETS,
  DEFAULT_PRACTICE_TYPES,
  INTENSITY_OPTIONS,
  getTodayTaipeiDate,
} from './config.js';
import { getAllAsanas, getAllCategories, getAsanaProgress } from './engine.js';
import {
  escHtml,
  DIFFICULTY_ZH,
  renderMasteryPill,
  renderFlagPills,
  renderPoseVisual,
  renderImageStatusTag,
} from './ui_helpers.js';

/* ==========================================================================
   1. QUICK PRACTICE LOG MODAL (5-Second Core + Optional Visual Pose Picker)
   ========================================================================== */
export function renderQuickLogModal(ctx, { session = null, presetDate = '' } = {}) {
  const { catalog, state } = ctx;
  const date = session?.date || presetDate || getTodayTaipeiDate();
  const duration = session?.durationMinutes || 60;
  const types = [...DEFAULT_PRACTICE_TYPES, ...(state.settings?.customPracticeTypes || [])];
  const asanas = getAllAsanas(catalog, state);
  const pickedSet = new Set(session?.practicedAsanaIds || []);
  const highlightSet = new Set(session?.highlightAsanaIds || []);

  // Show rendered poses first in quick visual picker so it looks vibrant and scannable
  const pickerPoses = [...asanas].sort((a, b) => (b.image ? 1 : 0) - (a.image ? 1 : 0) || (a.order || 999) - (b.order || 999));

  return `
    <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="ql-modal-title">
      <div class="modal-header">
        <div>
          <h2 id="ql-modal-title" class="modal-title">${session ? '編輯瑜伽練習紀錄' : '新增今日瑜伽紀錄'}</h2>
          <div style="font-size:12px;color:var(--ink-faint);">僅「練習日期」與「時間長度」為必填，5 秒即可完成儲存</div>
        </div>
        <button type="button" class="modal-close" data-action="close-modal" aria-label="關閉">×</button>
      </div>
      <form id="modal-practice-form" class="modal-body" data-session-id="${escHtml(session?.id || '')}">
        <div class="grid-2" style="gap:12px;">
          <div>
            <label class="field-label" for="mp-date">練習日期 *</label>
            <input id="mp-date" name="date" type="date" class="input" value="${escHtml(date)}" required />
          </div>
          <div>
            <label class="field-label" for="mp-dur">練習時間長度（分鐘）*</label>
            <input id="mp-dur" name="durationMinutes" type="number" min="1" max="600" class="input num" value="${escHtml(duration)}" required />
          </div>
        </div>

        <div>
          <div class="field-label">快速點選分鐘數</div>
          <div class="duration-chips">
            ${DURATION_PRESETS.map((m) => `
              <button type="button" class="dur-chip ${Number(duration) === m ? 'active' : ''}" data-action="modal-dur-preset" data-mins="${m}">${m} 分</button>
            `).join('')}
          </div>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:10px;padding-top:4px;">
          <button type="button" class="btn btn-outline" data-action="close-modal">取消</button>
          <button type="submit" class="btn btn-primary">儲存這場練習</button>
        </div>

        <!-- Optional Details (Zero Burden!) -->
        <details ${session ? 'open' : ''} class="card-soft" style="padding:14px 16px;">
          <summary style="cursor:pointer;font-weight:600;color:var(--forest-deep);font-size:14px;">
            選填細節（課程類型、老師、身體感受、體式圖片挑選、照片）
          </summary>

          <div style="display:flex;flex-direction:column;gap:12px;margin-top:14px;">
            <div class="grid-2" style="gap:10px;">
              <div>
                <label class="field-label">開始時間</label>
                <input name="startTime" type="time" class="input" value="${escHtml(session?.startTime || '')}" />
              </div>
              <div>
                <label class="field-label">瑜伽課程類型</label>
                <select name="practiceType" class="select">
                  <option value="">不指定</option>
                  ${types.map((t) => `<option value="${escHtml(t)}" ${session?.practiceType === t ? 'selected' : ''}>${escHtml(t)}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="grid-3" style="gap:10px;">
              <div>
                <label class="field-label">瑜伽老師</label>
                <input name="teacher" class="input" value="${escHtml(session?.teacher || '')}" placeholder="例如：Amy" />
              </div>
              <div>
                <label class="field-label">練習地點</label>
                <input name="location" class="input" value="${escHtml(session?.location || '')}" placeholder="例如：家裡 / 教室" />
              </div>
              <div>
                <label class="field-label">本次練習強度</label>
                <select name="intensity" class="select">
                  <option value="">不指定</option>
                  ${INTENSITY_OPTIONS.map((i) => `<option value="${i.id}" ${session?.intensity === i.id ? 'selected' : ''}>${i.zh}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="grid-2" style="gap:10px;">
              <div>
                <label class="field-label">身體感受</label>
                <input name="bodyFeeling" class="input" value="${escHtml(session?.bodyFeeling || '')}" placeholder="例如：右髖微緊、胸口打開很舒暢" />
              </div>
              <div>
                <label class="field-label">心情變化</label>
                <input name="moodChange" class="input" value="${escHtml(session?.moodChange || '')}" placeholder="例如：緊繃 → 平靜輕盈" />
              </div>
            </div>

            <div>
              <label class="field-label">今日練習心得</label>
              <textarea name="notes" class="textarea" placeholder="想記下來的瞬間、呼吸節奏或老師口令...">${escHtml(session?.notes || '')}</textarea>
            </div>

            <!-- Visual Pose Picker (Does NOT auto-upgrade mastery!) -->
            <div>
              <label class="field-label">透過體式圖片快速加入本次練習（選填，絕不自動提高掌握等級）</label>
              <input id="modal-pose-search" type="search" class="input" style="margin-bottom:8px;" placeholder="輸入關鍵字篩選體式..." />
              <div id="modal-pose-picker" class="pose-picker-grid">
                ${pickerPoses.map((a) => {
                  const picked = pickedSet.has(a.id);
                  const hi = highlightSet.has(a.id);
                  return `
                    <div class="pose-pick-item ${picked ? 'picked' : ''}" data-pick-asana="${escHtml(a.id)}" data-pick-label="${escHtml(`${a.zhName} ${a.enName} ${a.sanskritName}`.toLowerCase())}">
                      <div class="pose-pick-thumb">
                        ${a.image ? `<img src="${escHtml(a.image)}" alt="${escHtml(a.zhName)}" loading="lazy" />` : `<span>${escHtml(a.sanskritName.split(' ')[0])}</span>`}
                      </div>
                      <div style="font-size:12px;font-weight:600;line-height:1.25;">${escHtml(a.zhName)}</div>
                      <div style="display:flex;justify-content:center;gap:6px;font-size:10.5px;">
                        <label style="cursor:pointer;"><input type="checkbox" name="practicedAsanaIds" value="${escHtml(a.id)}" ${picked ? 'checked' : ''} /> 練習</label>
                        <label style="cursor:pointer;color:var(--terracotta-deep);"><input type="checkbox" name="highlightAsanaIds" value="${escHtml(a.id)}" ${hi ? 'checked' : ''} /> 有感</label>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>

            <div>
              <label class="field-label">上傳私人照片或短片（選填）</label>
              <input name="mediaFiles" type="file" accept="image/*,video/*" multiple class="input" />
            </div>
          </div>
        </details>
      </form>
    </div>
  `;
}

/* ==========================================================================
   2. ASANA PROGRESS JOURNAL MODAL (Section 9 + Side-by-Side Photo Compare)
   ========================================================================== */
export function renderAsanaDetailModal(ctx, asanaId) {
  const { catalog, state, ui } = ctx;
  const asanas = getAllAsanas(catalog, state);
  const pose = asanas.find((a) => a.id === asanaId);
  if (!pose) return '';

  const categories = getAllCategories(catalog, state);
  const catMap = Object.fromEntries(categories.map((c) => [c.id, c]));
  const bodyMap = Object.fromEntries((catalog.bodyRegions || []).map((b) => [b.id, b]));
  const abilityMap = Object.fromEntries((catalog.abilities || []).map((ab) => [ab.id, ab]));
  const progress = getAsanaProgress(state, pose.id);

  // Collect all dated personal image media for Side-by-Side Comparison
  const photoEntries = [];
  const seenIds = new Set();
  for (const h of (progress.history || [])) {
    for (const mid of (h.mediaIds || [])) {
      const meta = state.mediaIndex?.[mid];
      if (meta && meta.kind === 'image' && !seenIds.has(mid)) {
        seenIds.add(mid);
        photoEntries.push({
          mediaId: mid,
          date: h.date || meta.date || '',
          mastery: h.toMastery || '',
          propsUsed: h.propsUsed || '',
          note: h.note || h.bodySensation || meta.caption || '',
        });
      }
    }
  }
  for (const mid of (progress.mediaIds || [])) {
    const meta = state.mediaIndex?.[mid];
    if (meta && meta.kind === 'image' && !seenIds.has(mid)) {
      seenIds.add(mid);
      photoEntries.push({
        mediaId: mid,
        date: meta.date || '',
        mastery: '',
        propsUsed: '',
        note: meta.caption || '',
      });
    }
  }

  const cmpLeftId = ui.photoCompareLeft || photoEntries[photoEntries.length - 1]?.mediaId || '';
  const cmpRightId = ui.photoCompareRight || photoEntries[0]?.mediaId || '';
  const leftPhoto = photoEntries.find((x) => x.mediaId === cmpLeftId) || photoEntries[0];
  const rightPhoto = photoEntries.find((x) => x.mediaId === cmpRightId) || photoEntries[1];

  return `
    <div class="modal-panel wide" role="dialog" aria-modal="true" aria-labelledby="asana-detail-title">
      <div class="modal-header">
        <div>
          <h2 id="asana-detail-title" class="modal-title">${escHtml(pose.zhName)} · ${escHtml(pose.enName)}</h2>
          <div style="font-family:var(--font-serif);font-style:italic;font-size:15px;color:var(--terracotta-deep);">${escHtml(pose.sanskritName)}</div>
        </div>
        <button type="button" class="modal-close" data-action="close-modal" aria-label="關閉">×</button>
      </div>

      <div class="modal-body">
        <!-- Top Visual + Encyclopedia Metadata -->
        <div class="detail-hero-grid">
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="detail-visual-box">
              ${renderPoseVisual(pose, progress)}
              <div class="media-overlay-top">
                ${renderImageStatusTag(pose, progress)}
              </div>
            </div>

            <div class="card-soft" style="padding:12px 14px;font-size:12px;color:var(--ink-muted);line-height:1.55;">
              <div style="font-weight:600;color:var(--forest-deep);margin-bottom:4px;">視覺圖核對與資產狀態</div>
              <div>${escHtml(pose.imageAuditNote || '可上傳您的合法示範參考圖並標記人工核對狀態。')}</div>
              <div style="display:flex;flex-wrap:wrap;gap:7px;margin-top:9px;">
                <button type="button" class="btn ${progress.imageUserVerified ? 'btn-primary' : 'btn-outline'} btn-xs" data-action="toggle-image-verified" data-id="${escHtml(pose.id)}">
                  ${progress.imageUserVerified ? '✓ 我已人工核對確認' : '標記為我已人工核對'}
                </button>
                <label class="btn btn-outline btn-xs" style="cursor:pointer;">
                  上傳／替換體式參考圖
                  <input type="file" accept="image/*" style="display:none" data-action="upload-pose-ref" data-id="${escHtml(pose.id)}" />
                </label>
              </div>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:14px;">
            <!-- Mastery Level Direct Control -->
            <div class="card-soft" style="padding:16px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;">
                <strong style="color:var(--forest-deep);font-size:14.5px;">我的目前掌握程度</strong>
                ${renderMasteryPill(progress.mastery)}
              </div>
              <div class="quick-mastery-row" style="gap:6px;">
                ${MASTERY_LEVELS.map((lv) => `
                  <button type="button"
                    class="qm-dot-btn ${progress.mastery === lv.id ? 'active' : ''}"
                    style="height:34px;font-size:11.5px;"
                    data-action="quick-mastery" data-id="${escHtml(pose.id)}" data-level="${lv.id}" data-in-modal="1">
                    ${escHtml(lv.shortZh)}
                  </button>
                `).join('')}
              </div>

              <!-- Independent Body Status Flags -->
              <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border);">
                <div style="font-size:12px;font-weight:600;color:var(--ink-muted);margin-bottom:7px;">獨立身體狀態標記（與掌握等級完全分開）</div>
                <div style="display:flex;flex-wrap:wrap;gap:7px;">
                  ${BODY_STATUS_FLAGS.map((f) => `
                    <button type="button"
                      class="filter-pill ${progress.flags[f.id] ? 'active' : ''}"
                      data-action="toggle-flag" data-id="${escHtml(pose.id)}" data-flag="${f.id}" data-in-modal="1">
                      ${progress.flags[f.id] ? '✓ ' : ''}${escHtml(f.zh)}
                    </button>
                  `).join('')}
                </div>
              </div>

              <!-- Key Milestone Dates -->
              <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:14px;padding-top:12px;border-top:1px solid var(--border);font-size:12px;">
                <div><div style="color:var(--ink-faint);">首次練習</div><strong class="num">${escHtml(progress.firstPracticedDate || '尚未')}</strong></div>
                <div><div style="color:var(--ink-faint);">首次獨立</div><strong class="num">${escHtml(progress.firstIndependentDate || '尚未')}</strong></div>
                <div><div style="color:var(--ink-faint);">首次輕鬆</div><strong class="num">${escHtml(progress.firstComfortableDate || '尚未')}</strong></div>
                <div><div style="color:var(--ink-faint);">最近更新</div><strong class="num">${escHtml(progress.lastUpdatedDate || '尚未')}</strong></div>
              </div>
            </div>

            <!-- Encyclopedia Specs -->
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              <span class="tag-chip" style="background:var(--sage-soft);color:var(--forest-deep);font-weight:600;">難度：${escHtml(DIFFICULTY_ZH[pose.difficulty] || pose.difficulty)}</span>
              ${(pose.categories || []).map((c) => `<span class="tag-chip">${escHtml(catMap[c]?.zh || c)}</span>`).join('')}
            </div>

            <div style="font-size:13.5px;display:flex;flex-direction:column;gap:8px;">
              <div><strong>主要運用部位：</strong>${(pose.bodyParts || []).map((b) => escHtml(bodyMap[b]?.zh || b)).join('、') || '—'}</div>
              <div><strong>相關能力：</strong>${(pose.abilities || []).map((ab) => escHtml(abilityMap[ab]?.zh || ab)).join('、') || '—'}</div>
              <div><strong>基本動作說明：</strong>${escHtml(pose.instructions || '—')}</div>
              <div><strong>常見變化式：</strong>${(pose.variations || []).map((v) => escHtml(v)).join(' ／ ') || '—'}</div>
              <div><strong>可使用輔具版本：</strong>${(pose.props || []).map((p) => escHtml(p)).join('；') || '—'}</div>
              <div class="safety-notice"><strong>注意事項：</strong>${escHtml(pose.cautions || '請依當日身體感受溫和調整，不強行加深。')}</div>
            </div>
          </div>
        </div>

        <!-- Side-by-Side Personal Photo Comparison (Section 9) -->
        ${photoEntries.length >= 2 ? `
          <section class="card-soft" style="padding:16px 18px;">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
              <div>
                <strong style="font-family:var(--font-serif);font-size:19px;color:var(--forest-deep);">不同日期個人照片並排比較</strong>
                <div style="font-size:12px;color:var(--ink-faint);">選擇兩個日期的照片，安靜看見身體空間與從容度的變化</div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <select id="cmp-photo-left" class="select" style="width:auto;padding:5px 10px;font-size:12.5px;" data-asana-id="${escHtml(pose.id)}">
                  ${photoEntries.map((pe, idx) => `<option value="${escHtml(pe.mediaId)}" ${pe.mediaId === leftPhoto?.mediaId ? 'selected' : ''}>左側：${escHtml(pe.date || `照片 #${idx + 1}`)}</option>`).join('')}
                </select>
                <select id="cmp-photo-right" class="select" style="width:auto;padding:5px 10px;font-size:12.5px;" data-asana-id="${escHtml(pose.id)}">
                  ${photoEntries.map((pe, idx) => `<option value="${escHtml(pe.mediaId)}" ${pe.mediaId === rightPhoto?.mediaId ? 'selected' : ''}>右側：${escHtml(pe.date || `照片 #${idx + 1}`)}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="photo-compare-grid">
              ${[leftPhoto, rightPhoto].map((ph) => ph ? `
                <div class="photo-thumb-card">
                  <img data-media-id="${escHtml(ph.mediaId)}" alt="${escHtml(pose.zhName)} 個人練習照片" />
                  <div class="photo-thumb-meta">
                    <strong class="num">${escHtml(ph.date || '未註明日期')}</strong>
                    ${ph.mastery ? ` · ${escHtml(MASTERY_MAP[ph.mastery]?.zh || '')}` : ''}
                    ${ph.propsUsed ? `<div>輔具：${escHtml(ph.propsUsed)}</div>` : ''}
                    ${ph.note ? `<div>${escHtml(ph.note)}</div>` : ''}
                  </div>
                </div>
              ` : '').join('')}
            </div>
          </section>
        ` : ''}

        <!-- Add New Growth Journal Entry (Never Overwrites Past History!) -->
        <section class="card" style="padding:18px 20px;">
          <h3 class="card-title" style="margin-bottom:4px;">新增「${escHtml(pose.zhName)}」成長紀錄</h3>
          <div class="card-subtitle" style="margin-bottom:14px;">保留完整歷史軌跡，絕不覆蓋過去紀錄；若狀態暫時下降亦可如實記錄，絕不視為失敗</div>

          <form id="asana-journal-form" data-asana-id="${escHtml(pose.id)}" style="display:flex;flex-direction:column;gap:11px;">
            <div class="grid-3" style="gap:10px;">
              <div>
                <label class="field-label">紀錄日期</label>
                <input name="date" type="date" class="input" value="${escHtml(getTodayTaipeiDate())}" required />
              </div>
              <div>
                <label class="field-label">本次掌握狀態（可維持、提升或溫和下調）</label>
                <select name="mastery" class="select">
                  ${MASTERY_LEVELS.map((lv) => `<option value="${lv.id}" ${progress.mastery === lv.id ? 'selected' : ''}>${escHtml(lv.zh)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="field-label">當時完成的版本</label>
                <input name="versionCompleted" class="input" placeholder="例如：前臂落地半臥英雄 / 背後墊斜抱枕" />
              </div>
            </div>

            <div class="grid-3" style="gap:10px;">
              <div>
                <label class="field-label">使用的輔具</label>
                <input name="propsUsed" class="input" placeholder="例如：抱枕一顆、瑜伽磚兩塊" />
              </div>
              <div>
                <label class="field-label">緊繃部位感受</label>
                <input name="tightAreas" class="input" placeholder="例如：右大腿前側、右腳背" />
              </div>
              <div>
                <label class="field-label">左右側差異</label>
                <input name="leftRightDiff" class="input" placeholder="例如：左側較能放鬆，右側略緊" />
              </div>
            </div>

            <div class="grid-2" style="gap:10px;">
              <div>
                <label class="field-label">本次身體感受與心得</label>
                <textarea name="bodySensation" class="textarea" style="min-height:66px;" placeholder="記錄呼吸順暢度、身體空間或調整後的效果..."></textarea>
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;">
                <div>
                  <label class="field-label">瑜伽老師提供的建議</label>
                  <input name="teacherAdvice" class="input" placeholder="例如：先微收尾骨再躺下，膝蓋不外開" />
                </div>
                <div>
                  <label class="field-label">下一次想觀察的重點</label>
                  <input name="nextFocus" class="input" placeholder="例如：觀察吐氣時腹部是否更柔軟" />
                </div>
              </div>
            </div>

            <div>
              <label class="field-label">上傳本次個人練習照片或影片（私人儲存，可於上方並排比較）</label>
              <input name="mediaFiles" type="file" accept="image/*,video/*" multiple class="input" />
            </div>

            <div style="display:flex;justify-content:flex-end;">
              <button type="submit" class="btn btn-primary btn-sm">新增成長紀錄（保留歷史）</button>
            </div>
          </form>
        </section>

        <!-- Complete Non-Destructive History List -->
        <section>
          <h3 class="card-title" style="margin-bottom:10px;">完整歷史成長紀錄（${progress.history.length} 筆）</h3>
          ${progress.history.length === 0 ? `
            <div class="empty-state" style="padding:22px;">
              <p style="margin:0;font-size:13.5px;">尚無此體式的歷史紀錄。每次調整掌握程度或新增心得都會完整留存於此。</p>
            </div>
          ` : `
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${progress.history.map((h) => `
                <article class="card-soft" style="padding:14px 16px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                    <strong class="num" style="color:var(--forest-deep);">${escHtml(h.date)}</strong>
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                      ${h.fromMastery && h.toMastery && h.fromMastery !== h.toMastery
                        ? `${renderMasteryPill(h.fromMastery)} <span style="font-size:12px;color:var(--ink-faint);">→</span> ${renderMasteryPill(h.toMastery)}`
                        : h.toMastery ? renderMasteryPill(h.toMastery) : ''}
                    </div>
                  </div>
                  ${h.versionCompleted ? `<div style="font-size:13px;"><strong>完成版本：</strong>${escHtml(h.versionCompleted)}</div>` : ''}
                  ${h.propsUsed ? `<div style="font-size:13px;"><strong>使用輔具：</strong>${escHtml(h.propsUsed)}</div>` : ''}
                  ${h.tightAreas ? `<div style="font-size:13px;"><strong>緊繃部位：</strong>${escHtml(h.tightAreas)}</div>` : ''}
                  ${h.leftRightDiff ? `<div style="font-size:13px;"><strong>左右感受差異：</strong>${escHtml(h.leftRightDiff)}</div>` : ''}
                  ${h.bodySensation || h.note ? `<div style="font-size:13.5px;color:var(--ink);margin-top:4px;">${escHtml(h.bodySensation || h.note)}</div>` : ''}
                  ${h.teacherAdvice ? `<div style="font-size:12.5px;color:var(--terracotta-deep);margin-top:4px;"><strong>老師建議：</strong>${escHtml(h.teacherAdvice)}</div>` : ''}
                  ${h.nextFocus ? `<div style="font-size:12.5px;color:var(--forest-deep);margin-top:3px;"><strong>下次觀察重點：</strong>${escHtml(h.nextFocus)}</div>` : ''}
                  ${(h.mediaIds || []).length > 0 ? `
                    <div class="photo-thumb-grid" style="margin-top:8px;">
                      ${h.mediaIds.map((mid) => {
                        const meta = state.mediaIndex?.[mid];
                        return `<div class="photo-thumb-card">${meta?.kind === 'video' ? `<video data-media-id="${escHtml(mid)}" controls></video>` : `<img data-media-id="${escHtml(mid)}" alt="體式歷史照片" />`}</div>`;
                      }).join('')}
                    </div>
                  ` : ''}
                </article>
              `).join('')}
            </div>
          `}
        </section>
      </div>
    </div>
  `;
}

/* ==========================================================================
   3. CUSTOM ASANA CREATOR MODAL
   ========================================================================== */
export function renderCustomAsanaModal(ctx) {
  const { catalog, state } = ctx;
  const categories = getAllCategories(catalog, state);
  const bodyRegions = catalog.bodyRegions || [];
  const abilities = catalog.abilities || [];

  return `
    <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="custom-asana-title">
      <div class="modal-header">
        <div>
          <h2 id="custom-asana-title" class="modal-title">新增自訂瑜伽體式</h2>
          <div style="font-size:12px;color:var(--ink-faint);">自由擴充您流派中的特定變化式或個人練習動作</div>
        </div>
        <button type="button" class="modal-close" data-action="close-modal" aria-label="關閉">×</button>
      </div>
      <form id="custom-asana-form" class="modal-body">
        <div class="grid-3" style="gap:10px;">
          <div>
            <label class="field-label">中文名稱 *</label>
            <input name="zhName" class="input" required placeholder="例如：美人魚式" />
          </div>
          <div>
            <label class="field-label">英文名稱 *</label>
            <input name="enName" class="input" required placeholder="Mermaid Pose" />
          </div>
          <div>
            <label class="field-label">梵文名稱（選填）</label>
            <input name="sanskritName" class="input" placeholder="Eka Pāda Rājakapotāsana Var." />
          </div>
        </div>

        <div class="grid-2" style="gap:10px;">
          <div>
            <label class="field-label">難度參考</label>
            <select name="difficulty" class="select">
              <option value="restorative">修復溫和</option>
              <option value="beginner" selected>初階基礎</option>
              <option value="intermediate">中階進階</option>
              <option value="advanced">進階挑戰</option>
            </select>
          </div>
          <div>
            <label class="field-label">建議構圖視角</label>
            <select name="imageAngle" class="select">
              <option value="side">側面視角</option>
              <option value="front">正面視角</option>
              <option value="three_quarter" selected>斜側面視角</option>
            </select>
          </div>
        </div>

        <div>
          <label class="field-label">體式分類（可多選）*</label>
          <div style="display:flex;flex-wrap:wrap;gap:8px;padding:10px;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--ivory-card);">
            ${categories.map((c) => `
              <label style="font-size:12.5px;display:inline-flex;align-items:center;gap:4px;cursor:pointer;">
                <input type="checkbox" name="categories" value="${escHtml(c.id)}" /> ${escHtml(c.zh)}
              </label>
            `).join('')}
          </div>
        </div>

        <div>
          <label class="field-label">主要運用身體部位（可多選）</label>
          <div style="display:flex;flex-wrap:wrap;gap:8px;padding:10px;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--ivory-card);">
            ${bodyRegions.map((b) => `
              <label style="font-size:12.5px;display:inline-flex;align-items:center;gap:4px;cursor:pointer;">
                <input type="checkbox" name="bodyParts" value="${escHtml(b.id)}" /> ${escHtml(b.zh)}
              </label>
            `).join('')}
          </div>
        </div>

        <div>
          <label class="field-label">相關能力</label>
          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            ${abilities.map((ab) => `
              <label style="font-size:12.5px;display:inline-flex;align-items:center;gap:4px;cursor:pointer;">
                <input type="checkbox" name="abilities" value="${escHtml(ab.id)}" /> ${escHtml(ab.zh)}
              </label>
            `).join('')}
          </div>
        </div>

        <div class="grid-2" style="gap:10px;">
          <div>
            <label class="field-label">常見變化式（以逗號分隔）</label>
            <input name="variations" class="input" placeholder="伸展帶輔助版, 手肘勾腳版" />
          </div>
          <div>
            <label class="field-label">輔具版本（以逗號分隔）</label>
            <input name="props" class="input" placeholder="前臀下墊毛毯, 伸展帶輔助" />
          </div>
        </div>

        <div>
          <label class="field-label">基本動作說明</label>
          <textarea name="instructions" class="textarea" style="min-height:66px;"></textarea>
        </div>
        <div>
          <label class="field-label">注意事項</label>
          <input name="cautions" class="input" placeholder="安全提醒與保護關節重點" />
        </div>
        <div>
          <label class="field-label">體式示範參考圖（選填；未上傳將標示待補充）</label>
          <input name="refImage" type="file" accept="image/*" class="input" />
        </div>

        <div style="display:flex;justify-content:flex-end;gap:10px;">
          <button type="button" class="btn btn-outline" data-action="close-modal">取消</button>
          <button type="submit" class="btn btn-primary">加入體式圖鑑</button>
        </div>
      </form>
    </div>
  `;
}
