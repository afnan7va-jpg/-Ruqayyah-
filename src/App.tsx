import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getRedirectResult, onAuthStateChanged, User } from 'firebase/auth';
import {
  QURAN_RUQYAH,
  RuqyahItem,
  RuqyahSection,
  SUNNAH_RUQYAH,
} from './data/ruqyahData';
import { auth, testConnection } from './lib/firebase';
import {
  fetchRemoteFavorites,
  fetchRemoteProgress,
  fetchRemoteSessions,
  fetchRemoteSettings,
  syncAddFavorite,
  syncAddSession,
  syncRemoteProgress,
  syncRemoteSettings,
  syncRemoveFavorite,
} from './lib/firestoreSync';
import {
  ensurePushAuthUser,
  getActivePushSubscription,
  isPushSyncPending,
  isPushWorkerConfigured,
  resyncExistingSubscriptionToUser,
  syncPushPreferencesWithWorker,
} from './lib/pushNotifications';
import {
  getInitialProgress,
  getOrCreateDeviceId,
  getTimeOfDayMode,
  getTodayDateKey,
  loadActiveSection,
  loadLocalFavorites,
  loadLocalHistory,
  loadLocalProgress,
  loadLocalSettings,
  saveActiveSection,
  saveLocalFavorites,
  saveLocalHistory,
  saveLocalProgress,
  saveLocalSettings,
  triggerHaptic,
} from './lib/storage';
import {
  AppView,
  CompletionSummary,
  ReadingSessionLog,
  SectionProgressState,
  UserSettings,
} from './types/app';
import { BottomNav } from './components/BottomNav';
import { CompletionView } from './components/CompletionView';
import { FavoritesView } from './components/FavoritesView';
import { GuidanceView } from './components/GuidanceView';
import { HistoryView } from './components/HistoryView';
import { HomeView } from './components/HomeView';
import { LibraryView } from './components/LibraryView';
import { OnboardingView } from './components/OnboardingView';
import { ReaderView } from './components/ReaderView';
import { RemindersView } from './components/RemindersView';
import { SettingsView } from './components/SettingsView';

export default function App() {
  const [showOnboarding, setShowOnboarding] = useState<boolean>(true);
  const [view, setView] = useState<AppView>('guidance');
  const [activeSection, setActiveSection] = useState<RuqyahSection>(() => loadActiveSection());
  const [settings, setSettings] = useState<UserSettings>(() => loadLocalSettings());
  const [quranProgress, setQuranProgress] = useState<SectionProgressState>(() =>
    loadLocalProgress('quran'),
  );
  const [sunnahProgress, setSunnahProgress] = useState<SectionProgressState>(() =>
    loadLocalProgress('sunnah'),
  );
  const [favorites, setFavorites] = useState<string[]>(() => loadLocalFavorites());
  const [history, setHistory] = useState<ReadingSessionLog[]>(() => loadLocalHistory());
  const [completionSummary, setCompletionSummary] = useState<CompletionSummary | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false,
  );

  const settingsSyncTimer = useRef<number | null>(null);
  const pushSyncTimer = useRef<number | null>(null);
  const anonBootAttemptedRef = useRef<boolean>(false);
  const prevWasAnonRef = useRef<boolean>(false);
  const latestSettingsRef = useRef<UserSettings>(settings);
  latestSettingsRef.current = settings;

  // Initialize local device id, settle any mobile redirect sign-in, and test Firestore connection on boot
  useEffect(() => {
    getOrCreateDeviceId();
    void getRedirectResult(auth).catch(() => {});
    void testConnection();
  }, []);

  // Track OS color scheme changes for 'system' mode
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const isDark = useMemo(() => {
    if (settings.themeMode === 'dark') return true;
    if (settings.themeMode === 'light') return false;
    return systemPrefersDark;
  }, [settings.themeMode, systemPrefersDark]);

  const dayNightMode: 'morning' | 'evening' = useMemo(() => {
    if (settings.dayNightOverride === 'morning') return 'morning';
    if (settings.dayNightOverride === 'evening') return 'evening';
    return isDark ? 'evening' : getTimeOfDayMode();
  }, [settings.dayNightOverride, isDark]);

  // Apply .dark class and reduced-motion class cleanly on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.classList.toggle('reduced-motion', settings.reducedMotion);
  }, [isDark, settings.reducedMotion]);

  // Subscribe to Firebase Auth, silently create an anonymous session if signed out,
  // hydrate Firestore only for verified real accounts, and rebind existing push subscriptions
  // cleanly when transitioning from an anonymous UID to a real account.
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        if (
          !anonBootAttemptedRef.current &&
          isPushWorkerConfigured() &&
          (typeof navigator === 'undefined' || navigator.onLine)
        ) {
          anonBootAttemptedRef.current = true;
          void ensurePushAuthUser(null).catch(() => {
            // Silent on boot: app stays fully usable offline and retries on user button click
          });
        }
        return;
      }

      if (nextUser.isAnonymous) {
        prevWasAnonRef.current = true;
        if (isPushSyncPending()) {
          void syncPushPreferencesWithWorker(nextUser, latestSettingsRef.current);
        }
        return;
      }

      const upgradedFromAnon = prevWasAnonRef.current;
      prevWasAnonRef.current = false;

      try {
        const [remoteSettings, remoteQuran, remoteSunnah, remoteFavs, remoteSessions] =
          await Promise.all([
            fetchRemoteSettings(nextUser.uid),
            fetchRemoteProgress(nextUser.uid, 'quran'),
            fetchRemoteProgress(nextUser.uid, 'sunnah'),
            fetchRemoteFavorites(nextUser.uid),
            fetchRemoteSessions(nextUser.uid),
          ]);

        let effectiveSettings = latestSettingsRef.current;
        if (remoteSettings) {
          effectiveSettings = { ...latestSettingsRef.current, ...remoteSettings };
          setSettings((prev) => {
            const merged = { ...prev, ...remoteSettings };
            saveLocalSettings(merged);
            return merged;
          });
        }

        if (upgradedFromAnon) {
          // Rebind existing device endpoint from anonymous UID -> real account UID with zero duplicates
          const rebound = await resyncExistingSubscriptionToUser(nextUser, effectiveSettings);
          if (!rebound && isPushSyncPending()) {
            void syncPushPreferencesWithWorker(nextUser, effectiveSettings);
          }
        } else if (remoteSettings || isPushSyncPending()) {
          void syncPushPreferencesWithWorker(nextUser, effectiveSettings);
        }

        if (remoteQuran) {
          setQuranProgress((prev) => {
            const merged: SectionProgressState = {
              ...prev,
              ...remoteQuran,
              section: 'quran',
              totalItems: QURAN_RUQYAH.length,
              repCounts: prev.repCounts,
              updatedAt: new Date().toISOString(),
            };
            saveLocalProgress(merged);
            return merged;
          });
        }
        if (remoteSunnah) {
          setSunnahProgress((prev) => {
            const merged: SectionProgressState = {
              ...prev,
              ...remoteSunnah,
              section: 'sunnah',
              totalItems: SUNNAH_RUQYAH.length,
              repCounts: prev.repCounts,
              updatedAt: new Date().toISOString(),
            };
            saveLocalProgress(merged);
            return merged;
          });
        }
        if (remoteFavs.length > 0) {
          setFavorites((prev) => {
            const merged = Array.from(new Set([...prev, ...remoteFavs]));
            saveLocalFavorites(merged);
            return merged;
          });
        }
        if (remoteSessions.length > 0) {
          setHistory((prev) => {
            const byId = new Map<string, ReadingSessionLog>();
            [...remoteSessions, ...prev].forEach((entry) => byId.set(entry.id, entry));
            const merged = Array.from(byId.values())
              .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
              .slice(0, 60);
            saveLocalHistory(merged);
            return merged;
          });
        }
      } catch (err) {
        // Keep local-first state if remote hydration fails transiently
        console.warn('Cloud sync skipped:', err);
      }
    });
    return () => unsub();
  }, []);

  // Re-sync queued push preferences silently when the device comes back online
  useEffect(() => {
    const handleOnline = () => {
      if (!authReady || !user) return;
      void (async () => {
        const sub = await getActivePushSubscription();
        if (sub || isPushSyncPending()) {
          await syncPushPreferencesWithWorker(user, latestSettingsRef.current);
        }
      })();
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [authReady, user]);

  const updateSettings = useCallback(
    (patch: Partial<UserSettings>) => {
      const touchesReminder =
        'dailyReminderEnabled' in patch ||
        'morningReminderTime' in patch ||
        'eveningReminderTime' in patch;

      setSettings((prev) => {
        const next: UserSettings = { ...prev, ...patch };
        saveLocalSettings(next);
        if (authReady && user) {
          if (!user.isAnonymous) {
            if (settingsSyncTimer.current) window.clearTimeout(settingsSyncTimer.current);
            settingsSyncTimer.current = window.setTimeout(() => {
              syncRemoteSettings(user.uid, next, user.displayName).catch((err) =>
                console.warn('Settings sync failed:', err),
              );
            }, 350);
          }

          if (touchesReminder) {
            if (pushSyncTimer.current) window.clearTimeout(pushSyncTimer.current);
            pushSyncTimer.current = window.setTimeout(() => {
              void syncPushPreferencesWithWorker(user, next);
            }, 350);
          }
        }
        return next;
      });
    },
    [authReady, user],
  );

  const persistProgress = useCallback(
    (next: SectionProgressState) => {
      saveLocalProgress(next);
      if (next.section === 'quran') setQuranProgress(next);
      else setSunnahProgress(next);

      if (authReady && user && !user.isAnonymous) {
        syncRemoteProgress(user.uid, next).catch((err) =>
          console.warn('Progress sync failed:', err),
        );
      }
    },
    [authReady, user],
  );

  const handleToggleDayNight = useCallback(() => {
    triggerHaptic(settings.hapticsEnabled, 10);
    const nextMode = dayNightMode === 'morning' ? 'evening' : 'morning';
    updateSettings({
      dayNightOverride: nextMode,
      themeMode: nextMode === 'evening' ? 'dark' : 'light',
    });
  }, [dayNightMode, settings.hapticsEnabled, updateSettings]);

  const handleSelectSection = useCallback(
    (section: RuqyahSection) => {
      triggerHaptic(settings.hapticsEnabled, 8);
      setActiveSection(section);
      saveActiveSection(section);
    },
    [settings.hapticsEnabled],
  );

  const getProgressRef = (section: RuqyahSection) =>
    section === 'quran' ? quranProgress : sunnahProgress;

  const getItems = (section: RuqyahSection) =>
    section === 'quran' ? QURAN_RUQYAH : SUNNAH_RUQYAH;

  const completeSession = useCallback(
    (progress: SectionProgressState) => {
      const readCount = progress.completedIds.length;
      const skippedCount = progress.skippedIds.length;
      const totalItems = progress.totalItems;
      const percent = totalItems > 0 ? Math.min(100, Math.round((readCount / totalItems) * 100)) : 0;

      const finalProgress: SectionProgressState = {
        ...progress,
        isCompleted: true,
        updatedAt: new Date().toISOString(),
      };
      persistProgress(finalProgress);

      const logEntry: ReadingSessionLog = {
        id: `ses_${Date.now().toString(36)}_${progress.section}`,
        section: progress.section,
        readCount,
        skippedCount,
        totalItems,
        percent,
        dateKey: getTodayDateKey(),
        timestamp: new Date().toISOString(),
      };

      setHistory((prev) => {
        const next = [logEntry, ...prev].slice(0, 60);
        saveLocalHistory(next);
        return next;
      });
      if (authReady && user && !user.isAnonymous) {
        syncAddSession(user.uid, logEntry).catch((err) =>
          console.warn('Session log sync failed:', err),
        );
      }

      setCompletionSummary({
        section: progress.section,
        readCount,
        skippedCount,
        totalItems,
      });
      setView('completion');
    },
    [authReady, persistProgress, user],
  );

  const advanceCard = useCallback(
    (section: RuqyahSection, markAs: 'read' | 'skip', openCompletionAtEnd: boolean) => {
      triggerHaptic(settings.hapticsEnabled, markAs === 'read' ? 14 : 8);
      const items = getItems(section);
      const prog = getProgressRef(section);
      const currentItem = items[Math.min(prog.currentIndex, items.length - 1)];
      if (!currentItem) return;

      const completedSet = new Set(prog.completedIds);
      const skippedSet = new Set(prog.skippedIds);
      if (markAs === 'read') {
        completedSet.add(currentItem.id);
        skippedSet.delete(currentItem.id);
      } else if (!completedSet.has(currentItem.id)) {
        skippedSet.add(currentItem.id);
      }

      const isLast = prog.currentIndex >= items.length - 1;
      const nextProgress: SectionProgressState = {
        ...prog,
        completedIds: Array.from(completedSet),
        skippedIds: Array.from(skippedSet),
        currentIndex: isLast ? prog.currentIndex : prog.currentIndex + 1,
        updatedAt: new Date().toISOString(),
      };

      if (isLast && openCompletionAtEnd) {
        completeSession(nextProgress);
      } else if (isLast && !openCompletionAtEnd) {
        // Quick home preview loops gently or shows completion
        persistProgress({ ...nextProgress, currentIndex: 0 });
      } else {
        persistProgress(nextProgress);
      }
    },
    [completeSession, persistProgress, quranProgress, settings.hapticsEnabled, sunnahProgress],
  );

  const toggleMarkRead = useCallback(
    (section: RuqyahSection, itemId: string) => {
      triggerHaptic(settings.hapticsEnabled, 10);
      const prog = getProgressRef(section);
      const completedSet = new Set(prog.completedIds);
      const skippedSet = new Set(prog.skippedIds);
      if (completedSet.has(itemId)) {
        completedSet.delete(itemId);
      } else {
        completedSet.add(itemId);
        skippedSet.delete(itemId);
      }
      persistProgress({
        ...prog,
        completedIds: Array.from(completedSet),
        skippedIds: Array.from(skippedSet),
        updatedAt: new Date().toISOString(),
      });
    },
    [persistProgress, quranProgress, settings.hapticsEnabled, sunnahProgress],
  );

  const stepPrev = useCallback(
    (section: RuqyahSection) => {
      triggerHaptic(settings.hapticsEnabled, 8);
      const prog = getProgressRef(section);
      if (prog.currentIndex <= 0) return;
      persistProgress({
        ...prog,
        currentIndex: prog.currentIndex - 1,
        updatedAt: new Date().toISOString(),
      });
    },
    [persistProgress, quranProgress, settings.hapticsEnabled, sunnahProgress],
  );

  const jumpToIndex = useCallback(
    (section: RuqyahSection, targetIndex: number) => {
      triggerHaptic(settings.hapticsEnabled, 8);
      const items = getItems(section);
      const prog = getProgressRef(section);
      const clamped = Math.max(0, Math.min(items.length - 1, targetIndex));
      persistProgress({
        ...prog,
        currentIndex: clamped,
        isCompleted: false,
        updatedAt: new Date().toISOString(),
      });
    },
    [persistProgress, quranProgress, settings.hapticsEnabled, sunnahProgress],
  );

  const handleToggleFavorite = useCallback(
    (itemId: string, section: RuqyahSection) => {
      triggerHaptic(settings.hapticsEnabled, 10);
      setFavorites((prev) => {
        const exists = prev.includes(itemId);
        const next = exists ? prev.filter((id) => id !== itemId) : [...prev, itemId];
        saveLocalFavorites(next);
        if (authReady && user && !user.isAnonymous) {
          const op = exists
            ? syncRemoveFavorite(user.uid, itemId)
            : syncAddFavorite(user.uid, itemId, section);
          op.catch((err) => console.warn('Favorite sync failed:', err));
        }
        return next;
      });
    },
    [authReady, settings.hapticsEnabled, user],
  );

  const handleIncrementRep = useCallback(
    (section: RuqyahSection, itemId: string) => {
      triggerHaptic(settings.hapticsEnabled, 12);
      const prog = getProgressRef(section);
      const current = prog.repCounts[itemId] || 0;
      const next: SectionProgressState = {
        ...prog,
        repCounts: { ...prog.repCounts, [itemId]: current + 1 },
        updatedAt: new Date().toISOString(),
      };
      saveLocalProgress(next);
      if (section === 'quran') setQuranProgress(next);
      else setSunnahProgress(next);
    },
    [quranProgress, settings.hapticsEnabled, sunnahProgress],
  );

  const handleResetRep = useCallback(
    (section: RuqyahSection, itemId: string) => {
      triggerHaptic(settings.hapticsEnabled, 8);
      const prog = getProgressRef(section);
      const nextReps = { ...prog.repCounts };
      delete nextReps[itemId];
      const next: SectionProgressState = {
        ...prog,
        repCounts: nextReps,
        updatedAt: new Date().toISOString(),
      };
      saveLocalProgress(next);
      if (section === 'quran') setQuranProgress(next);
      else setSunnahProgress(next);
    },
    [quranProgress, settings.hapticsEnabled, sunnahProgress],
  );

  const handleStartReading = useCallback(
    (section: RuqyahSection) => {
      setActiveSection(section);
      saveActiveSection(section);
      const prog = section === 'quran' ? quranProgress : sunnahProgress;
      if (prog.isCompleted) {
        persistProgress(getInitialProgress(section));
      }
      setView('reader');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [persistProgress, quranProgress, sunnahProgress],
  );

  const handleOpenItem = useCallback(
    (item: RuqyahItem) => {
      const items = getItems(item.section);
      const idx = Math.max(
        0,
        items.findIndex((i) => i.id === item.id),
      );
      const prog = getProgressRef(item.section);
      setActiveSection(item.section);
      saveActiveSection(item.section);
      persistProgress({
        ...prog,
        currentIndex: idx,
        isCompleted: false,
      });
      setView('reader');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [persistProgress, quranProgress, sunnahProgress],
  );

  const handleRestartFromCompletion = useCallback(() => {
    const sec = completionSummary?.section || activeSection;
    persistProgress(getInitialProgress(sec));
    setActiveSection(sec);
    saveActiveSection(sec);
    setView('reader');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeSection, completionSummary, persistProgress]);

  const navigate = useCallback((nextView: AppView) => {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleCompleteOnboarding = useCallback(() => {
    setShowOnboarding(false);
  }, []);

  const showBottomNav = !showOnboarding && view !== 'reader' && view !== 'completion';

  return (
    <div className="min-h-[100svh] sm:min-h-[100dvh] bg-[var(--bg-app)] text-[var(--text-primary)] transition-colors duration-300">
      {showBottomNav && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed top-0 left-0 right-0 z-30 h-[env(safe-area-inset-top,0px)] bg-[var(--bg-app)]/85 backdrop-blur-md"
        />
      )}
      {showOnboarding && <OnboardingView onContinue={handleCompleteOnboarding} />}
      {view === 'home' && (
        <HomeView
          activeSection={activeSection}
          dayNightMode={dayNightMode}
          quranProgress={quranProgress}
          sunnahProgress={sunnahProgress}
          onToggleDayNight={handleToggleDayNight}
          onSelectSection={handleSelectSection}
          onOpenSection={handleStartReading}
        />
      )}

      {view === 'reader' && (
        <ReaderView
          section={activeSection}
          progress={activeSection === 'quran' ? quranProgress : sunnahProgress}
          fontSize={settings.fontSize}
          isDark={isDark}
          favorites={favorites}
          onBack={() => navigate('home')}
          onChangeFontSize={(fontSize) => updateSettings({ fontSize })}
          onToggleRead={(itemId) => toggleMarkRead(activeSection, itemId)}
          onNextMarkRead={() => advanceCard(activeSection, 'read', true)}
          onSkip={() => advanceCard(activeSection, 'skip', true)}
          onPrev={() => stepPrev(activeSection)}
          onJumpToIndex={(idx) => jumpToIndex(activeSection, idx)}
          onToggleFavorite={handleToggleFavorite}
        />
      )}

      {view === 'completion' && completionSummary && (
        <CompletionView
          summary={completionSummary}
          onReturnHome={() => navigate('home')}
          onRestartSession={handleRestartFromCompletion}
        />
      )}

      {view === 'guidance' && <GuidanceView onBack={() => navigate('home')} />}

      {view === 'library' && (
        <LibraryView
          favorites={favorites}
          onBack={() => navigate('home')}
          onOpenItem={handleOpenItem}
          onToggleFavorite={handleToggleFavorite}
        />
      )}

      {view === 'favorites' && (
        <FavoritesView
          favorites={favorites}
          onBack={() => navigate('home')}
          onOpenItem={handleOpenItem}
          onRemoveFavorite={handleToggleFavorite}
        />
      )}

      {view === 'history' && (
        <HistoryView history={history} onBack={() => navigate('home')} />
      )}

      {view === 'reminders' && (
        <RemindersView
          user={user}
          settings={settings}
          onUpdateSettings={updateSettings}
          onBack={() => navigate('home')}
        />
      )}

      {view === 'settings' && (
        <SettingsView
          user={user}
          settings={settings}
          onUpdateSettings={updateSettings}
          onNavigate={navigate}
          onBack={() => navigate('home')}
        />
      )}

      {showBottomNav && (
        <BottomNav
          activeView={view}
          onNavigate={navigate}
        />
      )}
    </div>
  );
}
