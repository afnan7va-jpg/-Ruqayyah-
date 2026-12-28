import type { User } from 'firebase/auth';
import { UserSettings } from '../types/app';
import { getOrCreateDeviceId } from './storage';

const PUSH_SYNC_PENDING_KEY = 'ruqyah_push_sync_pending_v1';
const HHMM_REGEX = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

export const NOTIFICATION_TITLE = 'الرقية الشرعية';
export const NOTIFICATION_BODY = 'حان وقت رقيتك، توكل على الله وابدأ.';

function getWorkerBaseUrl(): string {
  const raw = (import.meta.env.VITE_PUSH_WORKER_URL || '').trim();
  return raw.replace(/\/+$/, '');
}

function getEnvVapidPublicKey(): string {
  return (import.meta.env.VITE_VAPID_PUBLIC_KEY || '').trim();
}

export function isPushWorkerConfigured(): boolean {
  return Boolean(getWorkerBaseUrl());
}

export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function isIOSNonStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent.toLowerCase();
  const isIOS = /iphone|ipad|ipod/.test(ua);
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  return isIOS && !isStandalone;
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isPushSupported()) return 'unsupported';
  return Notification.permission;
}

export function getDeviceTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function isPushSyncPending(): boolean {
  try {
    return localStorage.getItem(PUSH_SYNC_PENDING_KEY) === '1';
  } catch {
    return false;
  }
}

function setPushSyncPending(pending: boolean): void {
  try {
    if (pending) localStorage.setItem(PUSH_SYNC_PENDING_KEY, '1');
    else localStorage.removeItem(PUSH_SYNC_PENDING_KEY);
  } catch {
    // ignore storage errors
  }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function resolveVapidPublicKey(): Promise<string> {
  const fromEnv = getEnvVapidPublicKey();
  if (fromEnv) return fromEnv;

  const baseUrl = getWorkerBaseUrl();
  if (!baseUrl) {
    throw new Error('لم يتم ضبط رابط خادم الإشعارات (VITE_PUSH_WORKER_URL).');
  }
  const res = await fetch(`${baseUrl}/api/push/config`, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error('تعذر جلب المفتاح العام للإشعارات من الخادم.');
  }
  const data = (await res.json()) as { vapidPublicKey?: string };
  if (!data.vapidPublicKey) {
    throw new Error('المفتاح العام VAPID غير متاح على الخادم.');
  }
  return data.vapidPublicKey;
}

function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

async function getReadyServiceWorker(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration('/');
  if (existing?.active) return existing;

  const readyPromise = navigator.serviceWorker.ready;
  const timeoutPromise = new Promise<never>((_, reject) => {
    window.setTimeout(() => {
      reject(new Error('الخدمة الخلفية للتطبيق غير جاهزة بعد. أعد فتح التطبيق بالإنترنت ثم حاول مجدداً.'));
    }, 10000);
  });
  return Promise.race([readyPromise, timeoutPromise]);
}

export async function getActivePushSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupported()) return null;
  try {
    const reg = await navigator.serviceWorker.getRegistration('/');
    if (!reg) return null;
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

function safeHHMM(val: string, fallback: string): string {
  return HHMM_REGEX.test(val) ? val : fallback;
}

/**
 * Explicitly triggered by a user button click. Never called automatically on page load.
 * Requests Notification permission, subscribes via Web Push, and registers with Cloudflare Worker
 * using a verified Firebase ID Token.
 */
export async function subscribeAndSyncPush(
  user: User,
  settings: UserSettings,
): Promise<PushSubscription> {
  const baseUrl = getWorkerBaseUrl();
  if (!baseUrl) {
    throw new Error('لم يتم ضبط رابط خادم الإشعارات بعد.');
  }
  if (!isPushSupported()) {
    throw new Error('المتصفح أو الجهاز الحالي لا يدعم إشعارات الويب.');
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('تم رفض إذن الإشعارات من الجهاز.');
  }

  const [vapidPublicKey, reg, idToken] = await Promise.all([
    resolveVapidPublicKey(),
    getReadyServiceWorker(),
    user.getIdToken(true),
  ]);

  const expectedKeyBytes = urlBase64ToUint8Array(vapidPublicKey);
  let subscription = await reg.pushManager.getSubscription();
  if (subscription?.options?.applicationServerKey) {
    const existingKeyBytes = new Uint8Array(subscription.options.applicationServerKey);
    if (!bytesEqual(existingKeyBytes, expectedKeyBytes)) {
      await subscription.unsubscribe().catch(() => {});
      subscription = null;
    }
  }
  if (!subscription) {
    subscription = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: expectedKeyBytes,
    });
  }

  const subJson = subscription.toJSON();
  const payload = {
    deviceId: getOrCreateDeviceId(),
    timezone: getDeviceTimezone(),
    enabled: Boolean(settings.dailyReminderEnabled),
    morningReminderTime: safeHHMM(settings.morningReminderTime, '06:30'),
    eveningReminderTime: safeHHMM(settings.eveningReminderTime, '17:30'),
    subscription: {
      endpoint: subJson.endpoint,
      keys: {
        p256dh: subJson.keys?.p256dh,
        auth: subJson.keys?.auth,
      },
    },
  };

  let res: Response;
  try {
    res = await fetch(`${baseUrl}/api/push/subscribe`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('تعذر الاتصال بخادم الإشعارات (تحقق من إعدادات CORS واتصال الإنترنت).');
  }

  if (res.status === 401) {
    throw new Error('انتهت جلسة تسجيل الدخول. سجّل الدخول مرة أخرى ثم أعد المحاولة.');
  }
  if (!res.ok) {
    throw new Error('تعذر حفظ اشتراك الإشعارات على الخادم.');
  }

  setPushSyncPending(false);
  return subscription;
}

/**
 * Syncs updated reminder enabled state, morning/evening times, and local timezone to Worker.
 * Automatically queues a silent retry flag if offline or temporarily unreachable.
 */
export async function syncPushPreferencesWithWorker(
  user: User | null,
  settings: UserSettings,
): Promise<boolean> {
  const baseUrl = getWorkerBaseUrl();
  if (!baseUrl || !user) return false;

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    setPushSyncPending(true);
    return false;
  }

  try {
    const idToken = await user.getIdToken();
    const res = await fetch(`${baseUrl}/api/push/preferences`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        enabled: Boolean(settings.dailyReminderEnabled),
        morningReminderTime: safeHHMM(settings.morningReminderTime, '06:30'),
        eveningReminderTime: safeHHMM(settings.eveningReminderTime, '17:30'),
        timezone: getDeviceTimezone(),
      }),
    });

    if (!res.ok) {
      setPushSyncPending(true);
      return false;
    }

    setPushSyncPending(false);
    return true;
  } catch {
    setPushSyncPending(true);
    return false;
  }
}

/**
 * Unsubscribes this device locally and removes its record from Cloudflare D1.
 */
export async function unsubscribeAndSyncPush(user: User | null): Promise<void> {
  const subscription = await getActivePushSubscription();
  const endpoint = subscription?.endpoint;
  const deviceId = getOrCreateDeviceId();

  if (subscription) {
    await subscription.unsubscribe().catch(() => {});
  }

  const baseUrl = getWorkerBaseUrl();
  if (!baseUrl || !user) return;

  try {
    const idToken = await user.getIdToken();
    await fetch(`${baseUrl}/api/push/unsubscribe`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ endpoint, deviceId }),
    });
  } catch {
    setPushSyncPending(true);
  }
}

/**
 * Triggers a real immediate test push notification from the Cloudflare Worker to this device.
 */
export interface TestPushResponse {
  ok: boolean;
  sent: number;
  removed?: number;
  failed?: number;
  lastStatus?: number | null;
}

export async function sendTestPush(user: User): Promise<TestPushResponse> {
  const baseUrl = getWorkerBaseUrl();
  if (!baseUrl) {
    throw new Error('لم يتم ضبط رابط خادم الإشعارات بعد.');
  }
  const idToken = await user.getIdToken();
  let res: Response;
  try {
    res = await fetch(`${baseUrl}/api/push/test`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ deviceId: getOrCreateDeviceId() }),
    });
  } catch {
    throw new Error('تعذر الاتصال بخادم الإشعارات (تحقق من إعدادات CORS أو الاتصال).');
  }

  if (res.status === 401) {
    throw new Error('انتهت جلسة تسجيل الدخول. سجّل الدخول مرة أخرى.');
  }
  if (res.status === 404) {
    throw new Error('لا يوجد اشتراك مسجّل لهذا الجهاز بعد. اضغط «تفعيل إشعارات هذا الجهاز» أولاً.');
  }

  const data = (await res.json().catch(() => ({}))) as Partial<TestPushResponse>;
  if (!res.ok) {
    throw new Error(
      data.lastStatus
        ? `رفضت خدمة الإشعارات الإرسال (رمز ${data.lastStatus}).`
        : 'تعذر إرسال الإشعار التجريبي. تأكد من تفعيل الاشتراك ونشر الخادم.',
    );
  }
  return {
    ok: Boolean(data.ok),
    sent: Number(data.sent ?? 0),
    removed: Number(data.removed ?? 0),
    failed: Number(data.failed ?? 0),
    lastStatus: data.lastStatus ?? null,
  };
}
