import { Injectable, PLATFORM_ID, computed, inject, signal, DestroyRef } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './firebase';

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  photoURL: string;
  role: 'user';
  translationCount: number;
}

export interface CloudTranslationRecord {
  id: string;
  ownerId: string;
  fileName: string;
  title: string;
  mode: string;
  model: string;
  pageCount: number;
  createdAtMs: number;
}

const VALID_MODES = new Set([
  'pdf_layout',
  'zero_math',
  'zero_svg',
  'normal',
  'bilingual',
  'phase1',
  'phase2',
  'translated_pdf_to_html',
  'beautify_translated_pdf',
]);

function sanitizeHttpsPhotoUrl(raw?: string | null): string {
  const trimmed = (raw || '').trim();
  if (!trimmed || trimmed.length > 500) return '';
  return trimmed.startsWith('https://') ? trimmed : '';
}

function clampStr(raw: string | undefined | null, maxLen: number, fallback = ''): string {
  const value = (raw || fallback).trim();
  return value.length > maxLen ? value.slice(0, maxLen) : value;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly destroyRef = inject(DestroyRef);

  readonly user = signal<User | null>(null);
  readonly authReady = signal<boolean>(false);
  readonly profile = signal<UserProfileRecord | null>(null);
  readonly recentTranslations = signal<CloudTranslationRecord[]>([]);
  readonly isSigningIn = signal<boolean>(false);
  readonly isSavingProfile = signal<boolean>(false);
  readonly authError = signal<string | null>(null);

  readonly authModalOpen = signal<boolean>(false);
  readonly authModalReason = signal<string | null>(null);

  readonly isAuthenticated = computed(() => Boolean(this.user()));
  readonly displayName = computed(() => {
    const p = this.profile();
    if (p?.displayName) return p.displayName;
    const u = this.user();
    if (u?.displayName) return u.displayName;
    if (u?.email) return u.email.split('@')[0];
    return 'Khách';
  });

  constructor() {
    if (!this.isBrowser) {
      this.authReady.set(true);
      return;
    }

    void testConnection();

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      this.user.set(firebaseUser);
      this.authReady.set(true);

      if (firebaseUser) {
        try {
          await this.ensureUserRecords(firebaseUser);
          await this.loadRecentTranslations(firebaseUser.uid);
        } catch (err) {
          console.error('Failed to sync account data:', err);
        }
      } else {
        this.profile.set(null);
        this.recentTranslations.set([]);
      }
    });

    this.destroyRef.onDestroy(() => unsubscribe());
  }

  openAuthModal(reason?: string) {
    this.authError.set(null);
    this.authModalReason.set(reason || null);
    this.authModalOpen.set(true);
  }

  closeAuthModal() {
    this.authModalOpen.set(false);
    this.authModalReason.set(null);
    this.authError.set(null);
  }

  async signInWithGoogle(): Promise<boolean> {
    if (!this.isBrowser || this.isSigningIn()) return false;
    this.isSigningIn.set(true);
    this.authError.set(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user) {
        this.user.set(cred.user);
        await this.ensureUserRecords(cred.user);
        await this.loadRecentTranslations(cred.user.uid);
      }
      this.authModalReason.set(null);
      return true;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        this.authError.set('Bạn đã đóng cửa sổ đăng nhập. Vui lòng thử lại để tiếp tục.');
      } else if (code === 'auth/popup-blocked') {
        this.authError.set('Trình duyệt đã chặn cửa sổ bật lên. Vui lòng cho phép popup rồi thử lại.');
      } else if (code === 'auth/unauthorized-domain') {
        this.authError.set('Tên miền hiện tại chưa được cấp phép trong Firebase Authentication.');
      } else {
        this.authError.set('Không thể đăng nhập lúc này. Vui lòng thử lại sau ít phút.');
      }
      return false;
    } finally {
      this.isSigningIn.set(false);
    }
  }

  async logOut(): Promise<void> {
    if (!this.isBrowser) return;
    await signOut(auth);
    this.profile.set(null);
    this.recentTranslations.set([]);
    this.authError.set(null);
  }

  async getIdToken(forceRefresh = false): Promise<string | null> {
    if (!this.isBrowser || !auth.currentUser) return null;
    try {
      return await auth.currentUser.getIdToken(forceRefresh);
    } catch {
      return null;
    }
  }

  async updateDisplayName(nextName: string): Promise<boolean> {
    const current = this.user();
    if (!this.isBrowser || !current) return false;
    const cleaned = clampStr(nextName, 120);
    if (!cleaned) {
      this.authError.set('Tên hiển thị không được để trống.');
      return false;
    }

    const path = `users/${current.uid}/profile/info`;
    this.isSavingProfile.set(true);
    this.authError.set(null);
    try {
      const profileRef = doc(db, 'users', current.uid, 'profile', 'info');
      await updateDoc(profileRef, {
        displayName: cleaned,
        photoURL: this.profile()?.photoURL || sanitizeHttpsPhotoUrl(current.photoURL),
        updatedAt: serverTimestamp(),
      });
      this.profile.update((prev) => (prev ? { ...prev, displayName: cleaned } : prev));
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    } finally {
      this.isSavingProfile.set(false);
    }
  }

  async recordTranslationCompleted(meta: {
    fileName: string;
    title: string;
    mode: string;
    model?: string;
    pageCount?: number;
  }): Promise<void> {
    const current = this.user();
    if (!this.isBrowser || !current || !current.emailVerified) return;

    const safeMode = VALID_MODES.has(meta.mode) ? meta.mode : 'pdf_layout';
    const safeFileName = clampStr(meta.fileName, 255, 'document.pdf');
    const safeTitle = clampStr(meta.title, 300, safeFileName);
    const safeModel = clampStr(meta.model, 100, '');
    const safePages = Math.max(0, Math.min(10000, Math.floor(meta.pageCount || 0)));

    const listPath = 'translations';
    try {
      await addDoc(collection(db, listPath), {
        ownerId: current.uid,
        fileName: safeFileName,
        title: safeTitle,
        mode: safeMode,
        model: safeModel,
        pageCount: safePages,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, listPath);
    }

    const profilePath = `users/${current.uid}/profile/info`;
    try {
      await updateDoc(doc(db, 'users', current.uid, 'profile', 'info'), {
        translationCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      this.profile.update((prev) =>
        prev ? { ...prev, translationCount: prev.translationCount + 1 } : prev
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, profilePath);
    }

    await this.loadRecentTranslations(current.uid);
  }

  private async ensureUserRecords(firebaseUser: User): Promise<void> {
    const uid = firebaseUser.uid;
    const profileRef = doc(db, 'users', uid, 'profile', 'info');
    const privateRef = doc(db, 'users', uid, 'private', 'info');

    const profilePath = `users/${uid}/profile/info`;
    const privatePath = `users/${uid}/private/info`;

    let profileSnap;
    try {
      profileSnap = await getDoc(profileRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, profilePath);
    }

    const fallbackName = clampStr(
      firebaseUser.displayName || (firebaseUser.email ? firebaseUser.email.split('@')[0] : 'Người dùng'),
      120
    );
    const safePhoto = sanitizeHttpsPhotoUrl(firebaseUser.photoURL);

    if (!profileSnap.exists()) {
      try {
        await setDoc(profileRef, {
          uid,
          displayName: fallbackName,
          photoURL: safePhoto,
          role: 'user',
          translationCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        this.profile.set({
          uid,
          displayName: fallbackName,
          photoURL: safePhoto,
          role: 'user',
          translationCount: 0,
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, profilePath);
      }
    } else {
      const data = profileSnap.data();
      this.profile.set({
        uid,
        displayName: typeof data['displayName'] === 'string' ? data['displayName'] : fallbackName,
        photoURL: typeof data['photoURL'] === 'string' ? data['photoURL'] : safePhoto,
        role: 'user',
        translationCount:
          typeof data['translationCount'] === 'number' ? data['translationCount'] : 0,
      });
    }

    const email = clampStr(firebaseUser.email, 254);
    if (email && firebaseUser.emailVerified) {
      let privateSnap;
      try {
        privateSnap = await getDoc(privateRef);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, privatePath);
      }
      if (!privateSnap.exists()) {
        try {
          await setDoc(privateRef, {
            uid,
            email,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, privatePath);
        }
      }
    }
  }

  private async loadRecentTranslations(uid: string): Promise<void> {
    const listPath = 'translations';
    try {
      const q = query(
        collection(db, listPath),
        where('ownerId', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(20)
      );
      const snap = await getDocs(q);
      const rows: CloudTranslationRecord[] = snap.docs.map((d) => {
        const data = d.data();
        const ts = data['createdAt'] as { toMillis?: () => number } | undefined;
        return {
          id: d.id,
          ownerId: String(data['ownerId'] || uid),
          fileName: String(data['fileName'] || ''),
          title: String(data['title'] || ''),
          mode: String(data['mode'] || 'pdf_layout'),
          model: String(data['model'] || ''),
          pageCount: typeof data['pageCount'] === 'number' ? data['pageCount'] : 0,
          createdAtMs: typeof ts?.toMillis === 'function' ? ts.toMillis() : Date.now(),
        };
      });
      this.recentTranslations.set(rows);
    } catch (error) {
      // If a composite index isn't ready yet, gracefully fall back to non-ordered bounded query.
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.toLowerCase().includes('index')) {
        try {
          const fallbackQ = query(
            collection(db, listPath),
            where('ownerId', '==', uid),
            limit(20)
          );
          const snap = await getDocs(fallbackQ);
          const rows: CloudTranslationRecord[] = snap.docs
            .map((d) => {
              const data = d.data();
              const ts = data['createdAt'] as { toMillis?: () => number } | undefined;
              return {
                id: d.id,
                ownerId: String(data['ownerId'] || uid),
                fileName: String(data['fileName'] || ''),
                title: String(data['title'] || ''),
                mode: String(data['mode'] || 'pdf_layout'),
                model: String(data['model'] || ''),
                pageCount: typeof data['pageCount'] === 'number' ? data['pageCount'] : 0,
                createdAtMs: typeof ts?.toMillis === 'function' ? ts.toMillis() : Date.now(),
              };
            })
            .sort((a, b) => b.createdAtMs - a.createdAtMs);
          this.recentTranslations.set(rows);
          return;
        } catch (fallbackError) {
          handleFirestoreError(fallbackError, OperationType.LIST, listPath);
        }
      }
      handleFirestoreError(error, OperationType.LIST, listPath);
    }
  }
}
