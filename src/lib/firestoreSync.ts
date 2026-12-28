import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { RuqyahSection } from '../data/ruqyahData';
import { ReadingSessionLog, SectionProgressState, UserSettings } from '../types/app';
import { db, handleFirestoreError, OperationType } from './firebase';

const HHMM_REGEX = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
const safeTime = (value: string, fallback: string) => (HHMM_REGEX.test(value) ? value : fallback);

export async function fetchRemoteSettings(uid: string): Promise<Partial<UserSettings> | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      themeMode: data.themeMode,
      dayNightOverride: data.dayNightOverride,
      fontSize: typeof data.fontSize === 'number' ? data.fontSize : 26,
      hapticsEnabled: Boolean(data.hapticsEnabled),
      reducedMotion: Boolean(data.reducedMotion),
      calmMode: Boolean(data.calmMode),
      dailyReminderEnabled: Boolean(data.dailyReminderEnabled),
      morningReminderTime: safeTime(data.morningReminderTime, '06:30'),
      eveningReminderTime: safeTime(data.eveningReminderTime, '17:30'),
      quietHoursStart: safeTime(data.quietHoursStart, '22:30'),
      quietHoursEnd: safeTime(data.quietHoursEnd, '05:00'),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function syncRemoteSettings(
  uid: string,
  settings: UserSettings,
  displayName?: string | null,
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const payload = {
    themeMode: settings.themeMode,
    dayNightOverride: settings.dayNightOverride,
    fontSize: Math.min(38, Math.max(20, Math.round(settings.fontSize))),
    hapticsEnabled: settings.hapticsEnabled,
    reducedMotion: settings.reducedMotion,
    calmMode: settings.calmMode,
    dailyReminderEnabled: settings.dailyReminderEnabled,
    morningReminderTime: safeTime(settings.morningReminderTime, '06:30'),
    eveningReminderTime: safeTime(settings.eveningReminderTime, '17:30'),
    quietHoursStart: safeTime(settings.quietHoursStart, '22:30'),
    quietHoursEnd: safeTime(settings.quietHoursEnd, '05:00'),
    ...(displayName ? { displayName: displayName.slice(0, 80) } : {}),
  };
  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchRemoteProgress(
  uid: string,
  section: RuqyahSection,
): Promise<Partial<SectionProgressState> | null> {
  const path = `users/${uid}/progress/${section}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'progress', section));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      section,
      currentIndex: typeof data.currentIndex === 'number' ? data.currentIndex : 0,
      completedIds: Array.isArray(data.completedIds) ? data.completedIds : [],
      skippedIds: Array.isArray(data.skippedIds) ? data.skippedIds : [],
      totalItems: typeof data.totalItems === 'number' ? data.totalItems : 1,
      isCompleted: Boolean(data.isCompleted),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function syncRemoteProgress(
  uid: string,
  progress: SectionProgressState,
): Promise<void> {
  const path = `users/${uid}/progress/${progress.section}`;
  const ref = doc(db, 'users', uid, 'progress', progress.section);
  const completedIds = progress.completedIds.slice(0, 200);
  const skippedIds = progress.skippedIds.slice(0, 200);
  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        section: progress.section,
        currentIndex: Math.min(500, Math.max(0, Math.floor(progress.currentIndex))),
        completedIds,
        skippedIds,
        totalItems: Math.min(500, Math.max(1, Math.floor(progress.totalItems))),
        isCompleted: progress.isCompleted,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        currentIndex: Math.min(500, Math.max(0, Math.floor(progress.currentIndex))),
        completedIds,
        skippedIds,
        totalItems: Math.min(500, Math.max(1, Math.floor(progress.totalItems))),
        isCompleted: progress.isCompleted,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchRemoteFavorites(uid: string): Promise<string[]> {
  const path = `users/${uid}/favorites`;
  try {
    const q = query(
      collection(db, 'users', uid, 'favorites'),
      where('ownerId', '==', uid),
      limit(200),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function syncAddFavorite(
  uid: string,
  itemId: string,
  section: RuqyahSection,
): Promise<void> {
  const path = `users/${uid}/favorites/${itemId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'favorites', itemId), {
      ownerId: uid,
      itemId,
      section,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function syncRemoveFavorite(uid: string, itemId: string): Promise<void> {
  const path = `users/${uid}/favorites/${itemId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'favorites', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchRemoteSessions(uid: string): Promise<ReadingSessionLog[]> {
  const path = `users/${uid}/sessions`;
  try {
    const q = query(
      collection(db, 'users', uid, 'sessions'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        section: data.section as RuqyahSection,
        readCount: Number(data.readCount ?? 0),
        skippedCount: Number(data.skippedCount ?? 0),
        totalItems: Number(data.totalItems ?? 1),
        percent: Number(data.percent ?? 0),
        dateKey: String(data.dateKey ?? ''),
        timestamp:
          data.createdAt && typeof data.createdAt.toDate === 'function'
            ? data.createdAt.toDate().toISOString()
            : new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function syncAddSession(uid: string, entry: ReadingSessionLog): Promise<void> {
  const sessionId = entry.id.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 64) || `ses_${Date.now()}`;
  const path = `users/${uid}/sessions/${sessionId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'sessions', sessionId), {
      ownerId: uid,
      section: entry.section,
      readCount: Math.min(500, Math.max(0, Math.floor(entry.readCount))),
      skippedCount: Math.min(500, Math.max(0, Math.floor(entry.skippedCount))),
      totalItems: Math.min(500, Math.max(1, Math.floor(entry.totalItems))),
      percent: Math.min(100, Math.max(0, Math.floor(entry.percent))),
      dateKey: /^\d{4}-\d{2}-\d{2}$/.test(entry.dateKey) ? entry.dateKey : new Date().toISOString().slice(0, 10),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
