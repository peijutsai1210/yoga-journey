/**
 * Yoga Journey — Shared UI Helpers, Icons, Editorial Studio Plates & Async Private Media Hydrator
 */
import { MASTERY_MAP, BODY_STATUS_FLAGS } from './config.js';

export function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const NAV_ICONS = {
  home: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/></svg>',
  book: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
  compass: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
  body: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.3"/><path d="M6 10h12"/><path d="M12 10v5"/><path d="M9 21l3-6 3 6"/></svg>',
  journal: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
  calendar: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
  target: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>',
  timeline: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="2.2"/><circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="12" r="2.2"/><path d="M6 8.2v7.6"/><path d="M8 6.8l8 4.4"/></svg>',
  settings: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
};

const ANGLE_ZH = {
  front: '建議正面視角',
  side: '建議側面視角',
  three_quarter: '建議斜側面視角',
};

export const DIFFICULTY_ZH = {
  restorative: '修復溫和',
  beginner: '初階基礎',
  intermediate: '中階進階',
  advanced: '進階挑戰',
};

export function renderMasteryPill(levelId) {
  const m = MASTERY_MAP[levelId] || MASTERY_MAP.not_explored;
  return `<span class="mastery-pill mastery-${escHtml(m.id)}"><span class="dot"></span>${escHtml(m.zh)}</span>`;
}

export function renderFlagPills(flags = {}) {
  return BODY_STATUS_FLAGS
    .filter((f) => flags[f.id])
    .map((f) => `<span class="flag-pill ${f.cls}">${escHtml(f.zh)}</span>`)
    .join('');
}

/**
 * Render either the verified studio render image / user uploaded custom reference,
 * OR the serene Wellness Editorial "待補充圖片" studio plate (strictly honoring Section 3).
 */
export function renderPoseVisual(pose, progress = {}, { compact = false } = {}) {
  const customMediaId = progress?.customImageMediaId || '';
  if (customMediaId) {
    return `<img data-media-id="${escHtml(customMediaId)}" alt="${escHtml(pose.zhName)} ${escHtml(pose.enName)}" loading="lazy" />`;
  }
  if (pose.image) {
    return `<img src="${escHtml(pose.image)}" alt="${escHtml(pose.zhName)}（${escHtml(pose.enName)}）瑜伽體式示範圖" loading="lazy" />`;
  }
  if (compact) {
    return `
      <div style="text-align:center;padding:4px;line-height:1.25;">
        <div style="font-family:var(--font-serif);font-style:italic;font-size:11px;color:var(--forest-deep);">${escHtml(pose.sanskritName.split(' ')[0])}</div>
        <div style="font-size:9.5px;color:var(--ink-faint);margin-top:2px;">待補充</div>
      </div>
    `;
  }
  return `
    <div class="pending-plate">
      <div class="pending-emblem" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 4c-2.6 4.6-6.8 7.5-6.8 11.4a6.8 6.8 0 0 0 13.6 0C18.8 11.5 14.6 8.6 12 4z"/>
          <path d="M12 10.5v7.5"/>
          <path d="M9.5 14.5c1.5-.8 3.5-.8 5 0"/>
        </svg>
      </div>
      <div class="pending-sanskrit">${escHtml(pose.sanskritName)}</div>
      <div class="pending-en">${escHtml(pose.enName)}</div>
      <div class="pending-badge">
        <span>渲染圖待補充</span>
        <span>·</span>
        <span>${escHtml(ANGLE_ZH[pose.imageAngle] || '斜側面視角')}</span>
      </div>
    </div>
  `;
}

export function renderImageStatusTag(pose, progress = {}) {
  if (progress?.imageUserVerified) {
    return `<span class="render-status-tag user-verified" title="您已親自人工核對確認">✓ 已人工核對</span>`;
  }
  if (progress?.customImageMediaId) {
    return `<span class="render-status-tag" title="個人上傳參考圖">個人圖庫</span>`;
  }
  if (pose.image) {
    return `<span class="render-status-tag" title="AI 統一風格渲染並已視覺初審，點入體式頁可標記個人覆核">初審渲染圖</span>`;
  }
  return `<span class="render-status-tag" style="opacity:.82">待補充圖片</span>`;
}

export async function hydrateAsyncMedia(rootEl, vault) {
  if (!rootEl || !vault) return;
  const els = rootEl.querySelectorAll('[data-media-id]');
  for (const el of els) {
    const id = el.getAttribute('data-media-id');
    if (!id) continue;
    const url = await vault.getMediaUrl(id);
    if (url) {
      el.src = url;
    }
  }
}

export function formatMinutesToHoursText(minutes) {
  const m = Number(minutes || 0);
  if (m === 0) return '0 小時';
  const h = Math.round((m / 60) * 10) / 10;
  return `${h} 小時`;
}
