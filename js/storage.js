/**
 * Yoga Journey — Private Local Vault (IndexedDB + LocalStorage Fallback + Media Store + Export/Backup)
 * Stores personal yoga records and private photos/videos locally without hitting LocalStorage 5MB caps.
 */
import { APP_CONFIG, createDefaultUserState, generateId } from './config.js';

function openVaultDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const req = indexedDB.open(APP_CONFIG.idbName, APP_CONFIG.idbVersion);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('state')) {
        db.createObjectStore('state', { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains('media')) {
        db.createObjectStore('media', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txRequest(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export class LocalVault {
  constructor() {
    this.db = null;
    this.objectUrlCache = new Map();
  }

  async init() {
    try {
      this.db = await openVaultDB();
    } catch {
      this.db = null;
    }
  }

  mergeWithDefaults(parsed) {
    const base = createDefaultUserState();
    if (!parsed || typeof parsed !== 'object') return base;
    return {
      ...base,
      ...parsed,
      settings: { ...base.settings, ...(parsed.settings || {}) },
      asanaProgress: { ...(parsed.asanaProgress || {}) },
      practiceSessions: Array.isArray(parsed.practiceSessions) ? parsed.practiceSessions : [],
      bodyAwareness: { ...(parsed.bodyAwareness || {}) },
      focusGoals: Array.isArray(parsed.focusGoals) ? parsed.focusGoals : [],
      customAsanas: Array.isArray(parsed.customAsanas) ? parsed.customAsanas : [],
      customCategories: Array.isArray(parsed.customCategories) ? parsed.customCategories : [],
      atlasSnapshots: Array.isArray(parsed.atlasSnapshots) ? parsed.atlasSnapshots : [],
      plannedCalendarEvents: Array.isArray(parsed.plannedCalendarEvents) ? parsed.plannedCalendarEvents : [],
      mediaIndex: { ...(parsed.mediaIndex || {}) },
    };
  }

  async loadState() {
    if (this.db) {
      try {
        const tx = this.db.transaction('state', 'readonly');
        const row = await txRequest(tx.objectStore('state').get('primary'));
        if (row && row.value) return this.mergeWithDefaults(row.value);
      } catch { /* fallback to localStorage */ }
    }
    try {
      const raw = localStorage.getItem(APP_CONFIG.storageKey);
      if (raw) return this.mergeWithDefaults(JSON.parse(raw));
    } catch { /* return clean default */ }
    return createDefaultUserState();
  }

  async saveState(state) {
    const next = { ...state, updatedAt: new Date().toISOString() };
    if (this.db) {
      try {
        const tx = this.db.transaction('state', 'readwrite');
        await txRequest(tx.objectStore('state').put({ key: 'primary', value: next }));
      } catch { /* keep fallback */ }
    }
    try {
      localStorage.setItem(APP_CONFIG.storageKey, JSON.stringify(next));
    } catch {
      // IndexedDB holds the primary state even if LocalStorage quota is reached
    }
    return next;
  }

  /**
   * Compress uploaded image smoothly on-device before storing privately in IndexedDB.
   * Videos are stored directly as private Blobs (with reasonable browser size check).
   */
  async saveMediaFile(file, meta = {}) {
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    if (!isImage && !isVideo) {
      throw new Error('僅支援上傳圖片（JPG / PNG / WebP）或影片檔案。');
    }
    if (isVideo && file.size > 40 * 1024 * 1024) {
      throw new Error('單支影片請控制在 40 MB 以內以確保本機瀏覽器流暢存取。');
    }

    let blob = file;
    let mimeType = file.type;
    if (isImage) {
      const compressed = await compressImageFile(file, 1280, 0.84);
      blob = compressed.blob;
      mimeType = compressed.mimeType;
    }

    const id = generateId('media');
    const record = {
      id,
      mimeType,
      kind: isVideo ? 'video' : 'image',
      name: file.name || `${id}.${isVideo ? 'mp4' : 'webp'}`,
      size: blob.size,
      date: meta.date || new Date().toISOString().slice(0, 10),
      caption: meta.caption || '',
      scope: meta.scope || 'general',
      refId: meta.refId || '',
      createdAt: new Date().toISOString(),
      blob,
    };

    if (this.db) {
      const tx = this.db.transaction('media', 'readwrite');
      await txRequest(tx.objectStore('media').put(record));
    } else {
      const dataUrl = await blobToDataUrl(blob);
      localStorage.setItem(`kiki_yoga_media_${id}`, dataUrl);
    }

    const url = URL.createObjectURL(blob);
    this.objectUrlCache.set(id, url);

    const { blob: _omit, ...metadata } = record;
    return { metadata, url };
  }

  async getMediaUrl(mediaId) {
    if (!mediaId) return null;
    if (this.objectUrlCache.has(mediaId)) return this.objectUrlCache.get(mediaId);
    if (this.db) {
      try {
        const tx = this.db.transaction('media', 'readonly');
        const row = await txRequest(tx.objectStore('media').get(mediaId));
        if (row && row.blob) {
          const url = URL.createObjectURL(row.blob);
          this.objectUrlCache.set(mediaId, url);
          return url;
        }
      } catch { /* ignore */ }
    }
    try {
      const fallback = localStorage.getItem(`kiki_yoga_media_${mediaId}`);
      if (fallback) {
        this.objectUrlCache.set(mediaId, fallback);
        return fallback;
      }
    } catch { /* ignore */ }
    return null;
  }

  async deleteMedia(mediaId) {
    const cached = this.objectUrlCache.get(mediaId);
    if (cached && cached.startsWith('blob:')) URL.revokeObjectURL(cached);
    this.objectUrlCache.delete(mediaId);
    if (this.db) {
      try {
        const tx = this.db.transaction('media', 'readwrite');
        await txRequest(tx.objectStore('media').delete(mediaId));
      } catch { /* ignore */ }
    }
    try { localStorage.removeItem(`kiki_yoga_media_${mediaId}`); } catch { /* ignore */ }
  }

  async exportBackupJson(state, includeMedia = false) {
    const payload = {
      app: 'Yoga Journey — Personal Yoga Growth Map (Kiki OS)',
      exportedAt: new Date().toISOString(),
      schemaVersion: APP_CONFIG.schemaVersion,
      state,
      embeddedMedia: {},
    };
    if (includeMedia && this.db) {
      const tx = this.db.transaction('media', 'readonly');
      const all = await txRequest(tx.objectStore('media').getAll());
      for (const item of all) {
        if (item.kind === 'image' && item.blob) {
          payload.embeddedMedia[item.id] = {
            mimeType: item.mimeType,
            dataUrl: await blobToDataUrl(item.blob),
          };
        }
      }
    }
    return payload;
  }

  async importBackupJson(jsonObj) {
    const rawState = jsonObj.state || jsonObj;
    const merged = this.mergeWithDefaults(rawState);
    if (jsonObj.embeddedMedia && typeof jsonObj.embeddedMedia === 'object' && this.db) {
      for (const [id, entry] of Object.entries(jsonObj.embeddedMedia)) {
        if (!entry || !entry.dataUrl) continue;
        const blob = dataUrlToBlob(entry.dataUrl);
        const meta = merged.mediaIndex[id] || { id, kind: 'image', mimeType: entry.mimeType || 'image/webp' };
        const tx = this.db.transaction('media', 'readwrite');
        await txRequest(tx.objectStore('media').put({ ...meta, id, blob }));
      }
    }
    return this.saveState(merged);
  }
}

async function compressImageFile(file, maxDim = 1280, quality = 0.84) {
  if (typeof createImageBitmap === 'undefined' || typeof document === 'undefined') {
    return { blob: file, mimeType: file.type };
  }
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * scale);
    const h = Math.round(bmp.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bmp, 0, 0, w, h);
    bmp.close();
    const outBlob = await new Promise((res) => canvas.toBlob(res, 'image/webp', quality));
    if (outBlob) return { blob: outBlob, mimeType: 'image/webp' };
  } catch { /* fallback original */ }
  return { blob: file, mimeType: file.type };
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function dataUrlToBlob(dataUrl) {
  const [header, b64] = dataUrl.split(',');
  const mime = (header.match(/:(.*?);/) || [])[1] || 'image/webp';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export function triggerFileDownload(filename, content, mimeType = 'application/json;charset=utf-8') {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildPracticeCsv(sessions, asanaById) {
  const header = ['日期', '開始時間', '時間(分鐘)', '課程類型', '強度', '老師', '地點', '練習體式', '特別有感受體式', '身體感受', '心情變化', '心得'];
  const rows = [header];
  for (const s of sessions) {
    const names = (ids) => (ids || []).map((id) => asanaById[id]?.zhName || id).join(' / ');
    rows.push([
      s.date || '', s.startTime || '', s.durationMinutes ?? '', s.practiceType || '',
      s.intensity || '', s.teacher || '', s.location || '',
      names(s.practicedAsanaIds), names(s.highlightAsanaIds),
      s.bodyFeeling || '', s.moodChange || '', s.notes || '',
    ]);
  }
  return '\uFEFF' + rows.map((r) => r.map(csvEscape).join(',')).join('\n');
}

export function buildAtlasCsv(asanas, state, masteryMap) {
  const header = ['編號', '中文名稱', '英文名稱', '梵文名稱', '分類', '難度', '掌握程度', '暫停練習', '目前不適', '需老師確認', '精進清單', '首次練習日', '首次獨立日', '首次輕鬆日', '最近更新日', '心得'];
  const rows = [header];
  for (const a of asanas) {
    const p = state.asanaProgress?.[a.id] || {};
    const m = masteryMap[p.mastery || 'not_explored']?.zh || '尚未嘗試';
    const f = p.flags || {};
    rows.push([
      a.id, a.zhName, a.enName, a.sanskritName, (a.categories || []).join(' / '), a.difficulty,
      m, f.paused ? '是' : '', f.discomfort ? '是' : '', f.needsTeacher ? '是' : '', f.inFocusList ? '是' : '',
      p.firstPracticedDate || '', p.firstIndependentDate || '', p.firstComfortableDate || '', p.lastUpdatedDate || '',
      p.notes || '',
    ]);
  }
  return '\uFEFF' + rows.map((r) => r.map(csvEscape).join(',')).join('\n');
}

function csvEscape(v) {
  const s = String(v ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
