import React, { useEffect, useState } from 'react';
import { signInWithPopup, signInWithRedirect, User } from 'firebase/auth';
import { BellOff, BellRing, Loader2, LogIn, Send } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import {
  getActivePushSubscription,
  getNotificationPermission,
  isIOSNonStandalone,
  isPushSupported,
  isPushWorkerConfigured,
  sendTestPush,
  subscribeAndSyncPush,
  unsubscribeAndSyncPush,
} from '../lib/pushNotifications';
import { UserSettings } from '../types/app';

interface PushNotificationRowProps {
  user: User | null;
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
}

export const PushNotificationRow: React.FC<PushNotificationRowProps> = ({
  user,
  settings,
  onUpdateSettings,
}) => {
  const [supported] = useState(() => isPushSupported());
  const [iosNeedsInstall] = useState(() => isIOSNonStandalone());
  const [workerConfigured] = useState(() => isPushWorkerConfigured());
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermission(),
  );
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [busy, setBusy] = useState<'login' | 'sub' | 'unsub' | 'test' | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      const sub = await getActivePushSubscription();
      if (!active) return;
      setIsSubscribed(Boolean(sub));
      setPermission(getNotificationPermission());
    })();
    return () => {
      active = false;
    };
  }, [user]);

  const handleSignIn = async () => {
    setBusy('login');
    setFeedback(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err ? String((err as { code: unknown }).code) : '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch {
          // Fall through to generic message
        }
      }
      setFeedback({ kind: 'err', text: 'تعذر تسجيل الدخول. تأكد من السماح بالنوافذ وحاول مرة أخرى.' });
    } finally {
      setBusy(null);
    }
  };

  const handleSubscribe = async () => {
    if (!user) return;
    setBusy('sub');
    setFeedback(null);
    try {
      const nextSettings: UserSettings = settings.dailyReminderEnabled
        ? settings
        : { ...settings, dailyReminderEnabled: true };
      await subscribeAndSyncPush(user, nextSettings);
      if (!settings.dailyReminderEnabled) {
        onUpdateSettings({ dailyReminderEnabled: true });
      }
      setPermission(getNotificationPermission());
      setIsSubscribed(true);
      setFeedback({ kind: 'ok', text: 'تم تفعيل الإشعارات لهذا الجهاز.' });
    } catch (err) {
      setPermission(getNotificationPermission());
      const msg = err instanceof Error ? err.message : 'تعذر تفعيل الإشعارات.';
      setFeedback({ kind: 'err', text: msg });
    } finally {
      setBusy(null);
    }
  };

  const handleUnsubscribe = async () => {
    setBusy('unsub');
    setFeedback(null);
    try {
      await unsubscribeAndSyncPush(user);
      setIsSubscribed(false);
      setFeedback({ kind: 'ok', text: 'تم إيقاف الإشعارات على هذا الجهاز.' });
    } catch {
      setFeedback({ kind: 'err', text: 'تعذر إيقاف الاشتراك.' });
    } finally {
      setBusy(null);
    }
  };

  const handleTest = async () => {
    if (!user) return;
    setBusy('test');
    setFeedback(null);
    try {
      const res = await sendTestPush(user);
      if (res.ok) {
        setFeedback({ kind: 'ok', text: 'تم إرسال الإشعار التجريبي بنجاح من الخادم.' });
      } else {
        setFeedback({ kind: 'err', text: 'لم يُقبل الإشعار التجريبي من خدمة الإشعارات.' });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر إرسال الإشعار التجريبي.';
      setFeedback({ kind: 'err', text: msg });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="py-3.5 border-t border-[var(--border-subtle)] space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-9 h-9 rounded-full bg-[#E14C70]/12 dark:bg-[#E14C70]/20 text-[#C83559] dark:text-[#F07592] flex items-center justify-center shrink-0">
            {isSubscribed ? (
              <BellRing className="w-[18px] h-[18px]" />
            ) : (
              <BellOff className="w-[18px] h-[18px]" />
            )}
          </span>
          <div className="min-w-0">
            <p className="text-[15px] font-semibold leading-snug text-[#C83559] dark:text-[#F07592]">
              إشعارات هذا الجهاز
            </p>
            <p className="text-xs mt-0.5 leading-snug text-[var(--text-secondary)]">
              {!supported
                ? iosNeedsInstall
                  ? 'لتفعيل الإشعارات على iPhone: اضغط مشاركة ثم إضافة إلى الصفحة الرئيسية وافتح التطبيق منها'
                  : 'المتصفح الحالي لا يدعم إشعارات الويب'
                : !workerConfigured
                  ? 'غير مفعّلة بعد — تحتاج ربط خدمة الإشعارات أولاً'
                  : permission === 'denied'
                    ? 'إذن الإشعارات مرفوض من إعدادات الجهاز'
                    : isSubscribed
                      ? settings.dailyReminderEnabled
                        ? 'مفعّلة حتى عند إغلاق التطبيق'
                        : 'الجهاز مشترك، لكن التنبيه اليومي متوقف حالياً'
                      : 'تصلك في مواعيد الصباح والمساء حتى عند إغلاق التطبيق'}
            </p>
          </div>
        </div>
      </div>

      {supported && workerConfigured && permission !== 'denied' && (
        <div className="flex flex-wrap items-center gap-2 pr-12">
          {!user ? (
            <button
              type="button"
              disabled={busy !== null}
              onClick={handleSignIn}
              className="h-9 px-4 rounded-full bg-[#E14C70]/12 dark:bg-[#E14C70]/22 text-[#C83559] dark:text-[#F07592] border border-[#E14C70]/25 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform disabled:opacity-60"
            >
              {busy === 'login' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LogIn className="w-3.5 h-3.5" />
              )}
              <span>تسجيل الدخول لتفعيل الإشعارات</span>
            </button>
          ) : !isSubscribed ? (
            <button
              type="button"
              disabled={busy !== null}
              onClick={handleSubscribe}
              className="h-9 px-4 rounded-full bg-[#E14C70] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform disabled:opacity-60"
            >
              {busy === 'sub' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <BellRing className="w-3.5 h-3.5" />
              )}
              <span>تفعيل إشعارات هذا الجهاز</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={busy !== null}
                onClick={handleTest}
                className="h-9 px-4 rounded-full bg-[#E14C70]/12 dark:bg-[#E14C70]/22 text-[#C83559] dark:text-[#F07592] border border-[#E14C70]/25 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform disabled:opacity-60"
              >
                {busy === 'test' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>إرسال إشعار تجريبي</span>
              </button>

              <button
                type="button"
                disabled={busy !== null}
                onClick={handleUnsubscribe}
                className="h-9 px-4 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-secondary)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform disabled:opacity-60"
              >
                {busy === 'unsub' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>إلغاء التفعيل</span>
              </button>
            </>
          )}
        </div>
      )}

      {feedback && (
        <p
          className={`text-xs pr-12 font-medium ${
            feedback.kind === 'ok'
              ? 'text-[#547C00] dark:text-[#9FD629]'
              : 'text-[#C83559] dark:text-[#F07592]'
          }`}
        >
          {feedback.text}
        </p>
      )}
    </div>
  );
};
