import { verifyFirebaseIdToken } from './auth';
import { sendWebPush, validatePushEndpoint } from './webpush';

export interface Env {
  DB: D1Database;
  FIREBASE_PROJECT_ID: string;
  ALLOWED_ORIGINS: string;
  VAPID_SUBJECT: string;
  // Stored strictly as Cloudflare Secrets (never in wrangler.toml or client code)
  VAPID_PUBLIC_KEY: string;
  VAPID_PRIVATE_KEY: string;
}

const FIXED_TITLE = 'الرقية الشرعية';
const FIXED_BODY = 'حان وقت رقيتك، توكل على الله وابدأ.';
const HHMM_REGEX = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
const DEVICE_ID_REGEX = /^[a-zA-Z0-9_\-]{3,128}$/;

interface SubRow {
  id: string;
  uid: string;
  device_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  timezone: string;
  enabled: number;
  morning_time: string;
  evening_time: string;
  last_morning_sent_date: string | null;
  last_evening_sent_date: string | null;
}

function getCorsHeaders(request: Request, env: Env): HeadersInit {
  const origin = request.headers.get('Origin') || '';
  const normalizedOrigin = origin.replace(/\/+$/, '');
  const allowedList = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const allowOrigin =
    normalizedOrigin && allowedList.includes(normalizedOrigin) ? origin : '';
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (allowOrigin) {
    headers['Access-Control-Allow-Origin'] = allowOrigin;
  }
  return headers;
}

function jsonResponse(
  body: unknown,
  status: number,
  corsHeaders: HeadersInit,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders,
    },
  });
}

function isValidTimeZone(tz: string): boolean {
  if (!tz || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

function getLocalDateAndTime(now: Date, timeZone: string): { dateKey: string; hhmm: string } {
  const safeTz = isValidTimeZone(timeZone) ? timeZone : 'UTC';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: safeTz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const get = (type: string) => parts.find((p) => p.type === type)?.value || '00';
  const hourRaw = get('hour');
  const hour = hourRaw === '24' ? '00' : hourRaw.padStart(2, '0');
  return {
    dateKey: `${get('year')}-${get('month')}-${get('day')}`,
    hhmm: `${hour}:${get('minute').padStart(2, '0')}`,
  };
}

async function makeSubscriptionId(uid: string, endpoint: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`${uid}:${endpoint}`),
  );
  const bytes = new Uint8Array(digest).slice(0, 16);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `sub_${hex}`;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const cors = getCorsHeaders(request, env);
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === 'GET' && path === '/health') {
      return jsonResponse({ ok: true }, 200, cors);
    }

    if (request.method === 'GET' && path === '/api/push/config') {
      if (!env.VAPID_PUBLIC_KEY) {
        return jsonResponse({ error: 'Push notifications are not configured yet.' }, 503, cors);
      }
      return jsonResponse({ vapidPublicKey: env.VAPID_PUBLIC_KEY }, 200, cors);
    }

    // All mutation and test routes require a verified Firebase ID Token
    let verifiedUid: string;
    try {
      const user = await verifyFirebaseIdToken(
        request.headers.get('Authorization'),
        env.FIREBASE_PROJECT_ID,
      );
      verifiedUid = user.uid;
    } catch {
      return jsonResponse({ error: 'Unauthorized' }, 401, cors);
    }

    try {
      // 1. Register or refresh a device PushSubscription
      if (request.method === 'POST' && path === '/api/push/subscribe') {
        const body = (await request.json()) as {
          deviceId?: string;
          timezone?: string;
          enabled?: boolean;
          morningReminderTime?: string;
          eveningReminderTime?: string;
          subscription?: {
            endpoint?: string;
            keys?: { p256dh?: string; auth?: string };
          };
        };

        const deviceId = String(body.deviceId || '').trim();
        if (!DEVICE_ID_REGEX.test(deviceId)) {
          return jsonResponse({ error: 'Invalid deviceId' }, 400, cors);
        }

        const endpointRaw = String(body.subscription?.endpoint || '').trim();
        validatePushEndpoint(endpointRaw);

        const p256dh = String(body.subscription?.keys?.p256dh || '').trim();
        const auth = String(body.subscription?.keys?.auth || '').trim();
        if (p256dh.length < 40 || p256dh.length > 200 || auth.length < 16 || auth.length > 100) {
          return jsonResponse({ error: 'Invalid subscription keys' }, 400, cors);
        }

        const timezone = isValidTimeZone(String(body.timezone || ''))
          ? String(body.timezone)
          : 'UTC';
        const morningTime = HHMM_REGEX.test(String(body.morningReminderTime || ''))
          ? String(body.morningReminderTime)
          : '06:30';
        const eveningTime = HHMM_REGEX.test(String(body.eveningReminderTime || ''))
          ? String(body.eveningReminderTime)
          : '17:30';
        const enabled = body.enabled ? 1 : 0;
        const nowIso = new Date().toISOString();
        const id = await makeSubscriptionId(verifiedUid, endpointRaw);

        // If the same endpoint was previously bound to another account, safely replace it
        await env.DB.prepare('DELETE FROM push_subscriptions WHERE endpoint = ? AND uid != ?')
          .bind(endpointRaw, verifiedUid)
          .run();

        await env.DB.prepare(
          `INSERT INTO push_subscriptions (
            id, uid, device_id, endpoint, p256dh, auth, timezone,
            enabled, morning_time, evening_time, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(endpoint) DO UPDATE SET
            uid = excluded.uid,
            device_id = excluded.device_id,
            p256dh = excluded.p256dh,
            auth = excluded.auth,
            timezone = excluded.timezone,
            enabled = excluded.enabled,
            morning_time = excluded.morning_time,
            evening_time = excluded.evening_time,
            last_morning_sent_date = CASE
              WHEN push_subscriptions.morning_time != excluded.morning_time THEN NULL
              ELSE push_subscriptions.last_morning_sent_date
            END,
            last_evening_sent_date = CASE
              WHEN push_subscriptions.evening_time != excluded.evening_time THEN NULL
              ELSE push_subscriptions.last_evening_sent_date
            END,
            updated_at = excluded.updated_at`,
        )
          .bind(
            id,
            verifiedUid,
            deviceId,
            endpointRaw,
            p256dh,
            auth,
            timezone,
            enabled,
            morningTime,
            eveningTime,
            nowIso,
            nowIso,
          )
          .run();

        return jsonResponse({ ok: true, id, enabled: Boolean(enabled) }, 200, cors);
      }

      // 2. Sync schedule/enabled changes across all devices of the authenticated user
      if (request.method === 'PATCH' && path === '/api/push/preferences') {
        const body = (await request.json()) as {
          enabled?: boolean;
          morningReminderTime?: string;
          eveningReminderTime?: string;
          timezone?: string;
        };

        const morningTime = HHMM_REGEX.test(String(body.morningReminderTime || ''))
          ? String(body.morningReminderTime)
          : null;
        const eveningTime = HHMM_REGEX.test(String(body.eveningReminderTime || ''))
          ? String(body.eveningReminderTime)
          : null;
        if (!morningTime || !eveningTime || typeof body.enabled !== 'boolean') {
          return jsonResponse({ error: 'Invalid preferences payload' }, 400, cors);
        }

        const timezone = isValidTimeZone(String(body.timezone || ''))
          ? String(body.timezone)
          : null;
        const enabled = body.enabled ? 1 : 0;
        const nowIso = new Date().toISOString();

        const result = await env.DB.prepare(
          `UPDATE push_subscriptions
           SET enabled = ?,
               last_morning_sent_date = CASE
                 WHEN morning_time != ? THEN NULL
                 ELSE last_morning_sent_date
               END,
               last_evening_sent_date = CASE
                 WHEN evening_time != ? THEN NULL
                 ELSE last_evening_sent_date
               END,
               morning_time = ?,
               evening_time = ?,
               timezone = COALESCE(?, timezone),
               updated_at = ?
           WHERE uid = ?`,
        )
          .bind(enabled, morningTime, eveningTime, morningTime, eveningTime, timezone, nowIso, verifiedUid)
          .run();

        return jsonResponse({ ok: true, updated: result.meta?.changes ?? 0 }, 200, cors);
      }

      // 3. Remove a device subscription for the authenticated user
      if (request.method === 'DELETE' && path === '/api/push/unsubscribe') {
        const body = (await request.json().catch(() => ({}))) as {
          endpoint?: string;
          deviceId?: string;
        };

        if (body.endpoint) {
          await env.DB.prepare('DELETE FROM push_subscriptions WHERE uid = ? AND endpoint = ?')
            .bind(verifiedUid, String(body.endpoint))
            .run();
        } else if (body.deviceId && DEVICE_ID_REGEX.test(String(body.deviceId))) {
          await env.DB.prepare('DELETE FROM push_subscriptions WHERE uid = ? AND device_id = ?')
            .bind(verifiedUid, String(body.deviceId))
            .run();
        } else {
          return jsonResponse({ error: 'endpoint or deviceId is required' }, 400, cors);
        }

        return jsonResponse({ ok: true }, 200, cors);
      }

      // 4. Send an immediate real test push to the authenticated user's active device(s)
      if (request.method === 'POST' && path === '/api/push/test') {
        if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
          return jsonResponse({ error: 'VAPID secrets are not configured' }, 503, cors);
        }

        const body = (await request.json().catch(() => ({}))) as { deviceId?: string };
        const stmt =
          body.deviceId && DEVICE_ID_REGEX.test(body.deviceId)
            ? env.DB.prepare(
                'SELECT * FROM push_subscriptions WHERE uid = ? AND device_id = ?',
              ).bind(verifiedUid, body.deviceId)
            : env.DB.prepare('SELECT * FROM push_subscriptions WHERE uid = ?').bind(verifiedUid);

        const rows = (await stmt.all<SubRow>()).results || [];
        if (rows.length === 0) {
          return jsonResponse({ error: 'No active subscription found for this account' }, 404, cors);
        }

        let sent = 0;
        let removed = 0;
        let failed = 0;
        let lastStatus: number | null = null;
        for (const sub of rows) {
          const outcome = await sendWebPush(
            { endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth },
            {
              title: FIXED_TITLE,
              body: FIXED_BODY,
              slot: 'test',
              url: '/',
            },
            env.VAPID_PUBLIC_KEY,
            env.VAPID_PRIVATE_KEY,
            env.VAPID_SUBJECT || 'https://ruqayyah-abf99.web.app',
          );
          if (outcome.ok) {
            sent++;
          } else {
            failed++;
            lastStatus = outcome.status;
            if (outcome.expired) {
              await env.DB.prepare('DELETE FROM push_subscriptions WHERE id = ?')
                .bind(sub.id)
                .run();
              removed++;
            }
          }
        }

        return jsonResponse(
          { ok: sent > 0, sent, removed, failed, lastStatus },
          sent > 0 ? 200 : 502,
          cors,
        );
      }

      return jsonResponse({ error: 'Not found' }, 404, cors);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal server error';
      return jsonResponse({ error: msg }, 500, cors);
    }
  },

  /**
   * Cron Trigger (every minute): delivers morning and evening Ruqyah reminders
   * in each device's local timezone with strict same-day deduplication.
   */
  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
      return;
    }

    const now = new Date();
    const { results } = await env.DB.prepare(
      'SELECT * FROM push_subscriptions WHERE enabled = 1',
    ).all<SubRow>();

    if (!results || results.length === 0) return;

    const tasks = results.map(async (sub) => {
      const { dateKey, hhmm } = getLocalDateAndTime(now, sub.timezone);
      const dueMorning = hhmm === sub.morning_time && sub.last_morning_sent_date !== dateKey;
      const dueEvening = hhmm === sub.evening_time && sub.last_evening_sent_date !== dateKey;

      const slots: Array<'morning' | 'evening'> = [];
      if (dueMorning) slots.push('morning');
      if (dueEvening) slots.push('evening');
      if (slots.length === 0) return;

      for (const slot of slots) {
        const isMorning = slot === 'morning';
        const prevDate = isMorning ? sub.last_morning_sent_date : sub.last_evening_sent_date;

        // Atomic claim prevents duplicate sends if two cron ticks overlap
        const claimSql = isMorning
          ? `UPDATE push_subscriptions
             SET last_morning_sent_date = ?, updated_at = ?
             WHERE id = ? AND enabled = 1 AND COALESCE(last_morning_sent_date, '') != ?`
          : `UPDATE push_subscriptions
             SET last_evening_sent_date = ?, updated_at = ?
             WHERE id = ? AND enabled = 1 AND COALESCE(last_evening_sent_date, '') != ?`;

        const claim = await env.DB.prepare(claimSql)
          .bind(dateKey, now.toISOString(), sub.id, dateKey)
          .run();

        if ((claim.meta?.changes ?? 0) === 0) continue;

        const rollbackSql = isMorning
          ? `UPDATE push_subscriptions SET last_morning_sent_date = ? WHERE id = ? AND last_morning_sent_date = ?`
          : `UPDATE push_subscriptions SET last_evening_sent_date = ? WHERE id = ? AND last_evening_sent_date = ?`;

        try {
          const outcome = await sendWebPush(
            { endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth },
            {
              title: FIXED_TITLE,
              body: FIXED_BODY,
              slot,
              dateKey,
              url: '/',
            },
            env.VAPID_PUBLIC_KEY,
            env.VAPID_PRIVATE_KEY,
            env.VAPID_SUBJECT || 'mailto:admin@example.com',
          );

          if (outcome.expired) {
            await env.DB.prepare('DELETE FROM push_subscriptions WHERE id = ?')
              .bind(sub.id)
              .run();
            return;
          }

          if (!outcome.ok) {
            await env.DB.prepare(rollbackSql)
              .bind(prevDate, sub.id, dateKey)
              .run();
          }
        } catch {
          await env.DB.prepare(rollbackSql)
            .bind(prevDate, sub.id, dateKey)
            .run();
        }
      }
    });

    ctx.waitUntil(Promise.allSettled(tasks));
  },
};
