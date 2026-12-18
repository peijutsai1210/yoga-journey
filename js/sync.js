/**
 * Yoga Journey — Kiki OS Private Cloud Sync, Life Blueprint Integration & Optional Calendar Proxy
 *
 * 1. 共用 Kiki OS 既有 Supabase 專案（嚴格 PostgreSQL RLS auth.uid() = user_id）
 * 2. 串接 Kiki OS Life Blueprint（life_blueprint_states），讀取 dim_health 目標並可同步年度瑜伽練習成果
 * 3. 可選 Google Calendar 唯讀預定行程串接（僅作預定課程顯示，絕不自動標記為已完成練習）
 */
import { APP_CONFIG, DEFAULT_SUPABASE_CONFIG } from './config.js';
import { computePracticeStats, computeAtlasMetrics } from './engine.js';

export class CloudSyncManager {
  constructor({ storage = null, fetchImpl = null } = {}) {
    this.storage = storage || (typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null);
    this.fetch = fetchImpl || (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : null);
    this.lastSyncedAt = null;
    this.lifeBlueprintSummary = null;
  }

  getSupabaseConfig() {
    if (this.storage) {
      try {
        const raw = this.storage.getItem(APP_CONFIG.supabaseConfigKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.url && parsed.anonKey) {
            return { url: parsed.url.replace(/\/+$/, ''), anonKey: parsed.anonKey.trim() };
          }
        }
      } catch { /* fallback */ }
    }
    return {
      url: DEFAULT_SUPABASE_CONFIG.url.replace(/\/+$/, ''),
      anonKey: DEFAULT_SUPABASE_CONFIG.anonKey.trim(),
    };
  }

  saveSupabaseConfig({ url, anonKey }) {
    const clean = {
      url: String(url || '').trim().replace(/\/+$/, ''),
      anonKey: String(anonKey || '').trim(),
    };
    if (this.storage) {
      this.storage.setItem(APP_CONFIG.supabaseConfigKey, JSON.stringify(clean));
    }
    return clean;
  }

  getSession() {
    if (!this.storage) return null;
    try {
      const raw = this.storage.getItem(APP_CONFIG.supabaseSessionKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  saveSession(session) {
    if (!this.storage) return;
    if (!session) this.storage.removeItem(APP_CONFIG.supabaseSessionKey);
    else this.storage.setItem(APP_CONFIG.supabaseSessionKey, JSON.stringify(session));
  }

  async signIn(email, password) {
    const { url, anonKey } = this.getSupabaseConfig();
    const res = await this.fetch(`${url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: anonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), password }),
    });
    const data = await res.json();
    if (!res.ok || !data.access_token) {
      throw new Error(data.error_description || data.msg || 'Supabase 登入失敗，請確認 Kiki OS 帳號與密碼');
    }
    const session = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: Date.now() + (Number(data.expires_in || 3600) - 60) * 1000,
      user: { id: data.user?.id, email: data.user?.email },
    };
    this.saveSession(session);
    return session;
  }

  signOut() {
    this.saveSession(null);
    this.lifeBlueprintSummary = null;
  }

  async ensureFreshSession() {
    const session = this.getSession();
    if (!session) return null;
    if (Date.now() < session.expiresAt) return session;
    const { url, anonKey } = this.getSupabaseConfig();
    const res = await this.fetch(`${url}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: { apikey: anonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: session.refreshToken }),
    });
    const data = await res.json();
    if (!res.ok || !data.access_token) {
      this.saveSession(null);
      return null;
    }
    const next = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: Date.now() + (Number(data.expires_in || 3600) - 60) * 1000,
      user: { id: data.user?.id || session.user?.id, email: data.user?.email || session.user?.email },
    };
    this.saveSession(next);
    return next;
  }

  /**
   * Non-destructive bidirectional merge sync with public.yoga_journey_states
   */
  async syncState(localState) {
    const session = await this.ensureFreshSession();
    if (!session) throw new Error('請先於「設定」登入您的 Kiki OS Supabase 帳號');
    const { url, anonKey } = this.getSupabaseConfig();
    const headers = {
      apikey: anonKey,
      Authorization: `Bearer ${session.accessToken}`,
      'Content-Type': 'application/json',
    };

    const getRes = await this.fetch(
      `${url}/rest/v1/yoga_journey_states?user_id=eq.${encodeURIComponent(session.user.id)}&select=*`,
      { headers }
    );
    if (!getRes.ok) {
      const txt = await getRes.text();
      if (/relation .* does not exist|42P01|PGRST205/i.test(txt)) {
        throw new Error('Supabase 尚未建立 yoga_journey_states 資料表，請先在 SQL Editor 執行 supabase/schema.sql');
      }
      throw new Error(`Supabase 讀取失敗（HTTP ${getRes.status}）`);
    }

    const rows = await getRes.json();
    let merged = localState;
    let nextRevision = 1;

    if (rows.length > 0 && rows[0].state) {
      const remote = rows[0].state;
      nextRevision = Number(rows[0].revision || 0) + 1;
      merged = mergeYogaStates(localState, remote);
    }

    merged = { ...merged, updatedAt: new Date().toISOString() };

    const upsertRes = await this.fetch(`${url}/rest/v1/yoga_journey_states`, {
      method: 'POST',
      headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({
        user_id: session.user.id,
        schema_version: APP_CONFIG.schemaVersion,
        revision: nextRevision,
        state: merged,
      }),
    });
    if (!upsertRes.ok) {
      throw new Error(`Supabase 寫入失敗（HTTP ${upsertRes.status}）`);
    }

    this.lastSyncedAt = new Date().toISOString();
    return merged;
  }

  /**
   * Kiki OS Life Blueprint Integration:
   * Read existing dim_health goals/KPIs from public.life_blueprint_states (same Kiki OS account)
   */
  async fetchLifeBlueprintHealthGoals() {
    const session = await this.ensureFreshSession();
    if (!session) return null;
    const { url, anonKey } = this.getSupabaseConfig();
    const headers = { apikey: anonKey, Authorization: `Bearer ${session.accessToken}` };
    const res = await this.fetch(
      `${url}/rest/v1/life_blueprint_states?user_id=eq.${encodeURIComponent(session.user.id)}&select=state,updated_at`,
      { headers }
    );
    if (!res.ok) return null;
    const rows = await res.json();
    const bpState = rows[0]?.state;
    if (!bpState) return null;

    const healthGoals = (bpState.goals || []).filter((g) => g.dimensionId === 'dim_health' && g.status !== 'archived');
    const healthKpis = (bpState.kpis || []).filter((k) => k.dimensionId === 'dim_health');
    const yogaArchives = (bpState.archive || []).filter((a) => /瑜珈|瑜伽|yoga/i.test(a.title || ''));
    this.lifeBlueprintSummary = {
      updatedAt: rows[0].updated_at,
      healthGoals,
      healthKpis,
      yogaArchives,
    };
    return this.lifeBlueprintSummary;
  }

  /**
   * Build Kiki OS Life Blueprint annual yoga summary payload (for display or KPI sync)
   */
  buildLifeBlueprintBridgePayload(catalog, state) {
    const practice = computePracticeStats(state);
    const atlas = computeAtlasMetrics(catalog, state);
    const year = practice.refYear;
    const goalHours = Number(state.settings?.annualHoursGoal || 100);
    return {
      source: 'kiki-os-yoga-journey',
      dimensionId: 'dim_health',
      year: Number(year),
      generatedAt: new Date().toISOString(),
      kpi: {
        id: `kpi_yoga_hours_${year}`,
        dimensionId: 'dim_health',
        title: `${year} 年度瑜伽練習累積時數`,
        unit: '小時',
        direction: 'increase',
        startValue: 0,
        currentValue: practice.yearHours,
        targetValue: goalHours,
        note: `共 ${practice.yearSessions} 次練習｜輕鬆掌握 ${atlas.counts.comfortable} 式（本年新增 ${atlas.yearMastered.length} 式）`,
      },
      summary: {
        yearHours: practice.yearHours,
        yearSessions: practice.yearSessions,
        totalHours: practice.totalHours,
        comfortableCount: atlas.counts.comfortable,
        independentCount: atlas.counts.independentOrAbove,
        yearNewMasteredCount: atlas.yearMastered.length,
      },
    };
  }

  /**
   * Optional Google Calendar Read-Only Proxy Config (via user's own free GAS web app)
   */
  getCalendarProxyConfig() {
    if (!this.storage) return { webAppUrl: '', apiToken: '' };
    try {
      const raw = this.storage.getItem(APP_CONFIG.calendarConfigKey);
      return raw ? JSON.parse(raw) : { webAppUrl: '', apiToken: '' };
    } catch {
      return { webAppUrl: '', apiToken: '' };
    }
  }

  saveCalendarProxyConfig({ webAppUrl, apiToken }) {
    const clean = {
      webAppUrl: String(webAppUrl || '').trim(),
      apiToken: String(apiToken || '').trim(),
    };
    if (clean.webAppUrl && !/^https:\/\/script\.google\.com\/macros\/s\//i.test(clean.webAppUrl)) {
      throw new Error('Google Apps Script 網址須為 https://script.google.com/macros/s/... 格式');
    }
    if (this.storage) {
      this.storage.setItem(APP_CONFIG.calendarConfigKey, JSON.stringify(clean));
    }
    return clean;
  }

  async fetchPlannedCalendarEventsFromGas() {
    const { webAppUrl, apiToken } = this.getCalendarProxyConfig();
    if (!webAppUrl || !apiToken) {
      throw new Error('請先於「設定」填入 Google Calendar 唯讀代理網址與 Token');
    }
    const url = `${webAppUrl}${webAppUrl.includes('?') ? '&' : '?'}action=yoga_schedule&token=${encodeURIComponent(apiToken)}`;
    const res = await this.fetch(url, { method: 'GET' });
    const data = await res.json();
    if (!data.ok || !Array.isArray(data.events)) {
      throw new Error(data.error || '讀取 Google Calendar 預定行程失敗');
    }
    // Strictly mark as scheduled — NEVER completed!
    return data.events.map((ev) => ({
      id: ev.id || `gas_${ev.date}_${ev.title}`,
      date: ev.date,
      startTime: ev.startTime || '',
      durationMinutes: Number(ev.durationMinutes || 60),
      title: ev.title || '瑜伽課程',
      location: ev.location || '',
      status: 'scheduled',
    }));
  }
}

/**
 * Non-destructive state merge preserving every pose history entry and practice log
 */
export function mergeYogaStates(local, remote) {
  if (!remote) return local;
  if (!local) return remote;
  const newer = new Date(remote.updatedAt || 0) > new Date(local.updatedAt || 0) ? remote : local;
  const older = newer === remote ? local : remote;

  // Merge practiceSessions by id
  const sessionMap = new Map();
  for (const s of [...(older.practiceSessions || []), ...(newer.practiceSessions || [])]) {
    const prev = sessionMap.get(s.id);
    if (!prev || new Date(s.updatedAt || 0) >= new Date(prev.updatedAt || 0)) {
      sessionMap.set(s.id, s);
    }
  }

  // Merge asanaProgress by preserving combined history
  const progress = { ...(older.asanaProgress || {}) };
  for (const [aid, np] of Object.entries(newer.asanaProgress || {})) {
    const op = progress[aid];
    if (!op) {
      progress[aid] = np;
    } else {
      const histMap = new Map();
      for (const h of [...(op.history || []), ...(np.history || [])]) histMap.set(h.id, h);
      progress[aid] = {
        ...op,
        ...np,
        flags: { ...(op.flags || {}), ...(np.flags || {}) },
        mediaIds: [...new Set([...(op.mediaIds || []), ...(np.mediaIds || [])])],
        history: [...histMap.values()].sort((a, b) => String(b.date).localeCompare(String(a.date))),
      };
    }
  }

  // Merge focusGoals by id
  const goalMap = new Map();
  for (const g of [...(older.focusGoals || []), ...(newer.focusGoals || [])]) goalMap.set(g.id, g);

  return {
    ...older,
    ...newer,
    settings: { ...(older.settings || {}), ...(newer.settings || {}) },
    asanaProgress: progress,
    practiceSessions: [...sessionMap.values()].sort((a, b) => b.date.localeCompare(a.date)),
    focusGoals: [...goalMap.values()],
    bodyAwareness: { ...(older.bodyAwareness || {}), ...(newer.bodyAwareness || {}) },
    customAsanas: dedupById([...(older.customAsanas || []), ...(newer.customAsanas || [])]),
    customCategories: dedupById([...(older.customCategories || []), ...(newer.customCategories || [])]),
    atlasSnapshots: dedupById([...(older.atlasSnapshots || []), ...(newer.atlasSnapshots || [])]),
    plannedCalendarEvents: dedupById([...(older.plannedCalendarEvents || []), ...(newer.plannedCalendarEvents || [])]),
  };
}

function dedupById(arr) {
  const m = new Map();
  for (const x of arr) if (x && x.id) m.set(x.id, x);
  return [...m.values()];
}
