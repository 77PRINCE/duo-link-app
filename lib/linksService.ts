'use client';

import {
  collection,
  doc,
  getDoc,
  getDocs,
  deleteDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  query,
  where,
  limit,
  serverTimestamp,
  writeBatch,
  Timestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  ClickEventRecord,
  DevicePlatform,
  DuoLinkRecord,
  LinkStatus,
  MAX_APP_NAME_LEN,
  MAX_OWNER_NAME_LEN,
  MAX_URL_LEN,
  RESERVED_SLUGS,
  isValidSlugFormat,
} from './presets';
import {
  APPLE_STORE_HOSTS,
  GOOGLE_PLAY_HOSTS,
  sanitizeExternalUrl,
  sanitizeTextInput,
} from './security';

export type SlugAvailability = 'available' | 'owned' | 'taken' | 'invalid';

function toMillis(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === 'number') return value;
  return Date.now();
}

function mapDocToLink(data: Record<string, unknown>, id: string): DuoLinkRecord {
  return {
    slug: typeof data.slug === 'string' ? data.slug : id,
    appName: typeof data.appName === 'string' ? data.appName : id,
    iosUrl: typeof data.iosUrl === 'string' ? data.iosUrl : '',
    androidUrl: typeof data.androidUrl === 'string' ? data.androidUrl : '',
    fallbackUrl: typeof data.fallbackUrl === 'string' ? data.fallbackUrl : '',
    status: data.status === 'draft' ? 'draft' : 'published',
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
    ownerName: typeof data.ownerName === 'string' ? data.ownerName : 'Creator',
    iosClicks: typeof data.iosClicks === 'number' ? data.iosClicks : 0,
    androidClicks: typeof data.androidClicks === 'number' ? data.androidClicks : 0,
    desktopClicks: typeof data.desktopClicks === 'number' ? data.desktopClicks : 0,
    avgLatencyMs: typeof data.avgLatencyMs === 'number' ? data.avgLatencyMs : 110,
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

export async function checkSlugAvailability(
  slug: string,
  currentUid?: string | null
): Promise<SlugAvailability> {
  if (!slug || slug.length < 2 || RESERVED_SLUGS.includes(slug) || !isValidSlugFormat(slug)) {
    return 'invalid';
  }
  const docPath = `links/${slug}`;
  try {
    const snap = await getDoc(doc(db, 'links', slug));
    if (!snap.exists()) {
      return 'available';
    }
    const data = snap.data();
    if (currentUid && data.ownerId === currentUid) {
      return 'owned';
    }
    return 'taken';
  } catch (err) {
    // If another user owns a private draft at this slug, Firestore returns permission-denied on get.
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    if (msg.includes('permission') || msg.includes('insufficient')) {
      return 'taken';
    }
    return 'available';
  }
}

export async function getPublicLink(slug: string): Promise<DuoLinkRecord | null> {
  if (!isValidSlugFormat(slug)) return null;
  const docPath = `links/${slug}`;
  try {
    const snap = await getDoc(doc(db, 'links', slug));
    if (!snap.exists()) return null;
    return mapDocToLink(snap.data() as Record<string, unknown>, snap.id);
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : '';
    if (msg.includes('permission') || msg.includes('insufficient')) {
      return null;
    }
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export interface SaveLinkInput {
  slug: string;
  appName: string;
  iosUrl: string;
  androidUrl: string;
  fallbackUrl?: string;
  status: LinkStatus;
  ownerId: string;
  ownerName: string;
}

export async function saveOrPublishLink(input: SaveLinkInput): Promise<DuoLinkRecord> {
  const docRef = doc(db, 'links', input.slug);
  const docPath = `links/${input.slug}`;

  const safeAppName = sanitizeTextInput(input.appName, MAX_APP_NAME_LEN) || input.slug;
  const safeIosUrl = sanitizeExternalUrl(input.iosUrl, APPLE_STORE_HOSTS);
  const safeAndroidUrl = sanitizeExternalUrl(input.androidUrl, GOOGLE_PLAY_HOSTS);
  const safeFallbackUrl = input.fallbackUrl?.trim()
    ? sanitizeExternalUrl(input.fallbackUrl) || ''
    : '';
  const safeOwnerName = sanitizeTextInput(input.ownerName, MAX_OWNER_NAME_LEN) || 'Studio Creator';

  if (!safeIosUrl || !safeAndroidUrl) {
    throw new Error('Please provide valid HTTPS Apple App Store and Google Play URLs.');
  }

  let existingSnap;
  try {
    existingSnap = await getDoc(docRef);
  } catch (err) {
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    if (msg.includes('permission') || msg.includes('insufficient')) {
      throw new Error('This custom slug is already claimed by another workspace.');
    }
    handleFirestoreError(err, OperationType.GET, docPath);
  }

  if (existingSnap && existingSnap.exists()) {
    const existingData = existingSnap.data();
    if (existingData.ownerId !== input.ownerId) {
      throw new Error('This custom slug is already claimed by another workspace.');
    }

    try {
      await updateDoc(docRef, {
        appName: safeAppName,
        iosUrl: safeIosUrl,
        androidUrl: safeAndroidUrl,
        fallbackUrl: safeFallbackUrl,
        status: input.status,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }

    return {
      ...mapDocToLink(existingData as Record<string, unknown>, input.slug),
      appName: safeAppName,
      iosUrl: safeIosUrl,
      androidUrl: safeAndroidUrl,
      fallbackUrl: safeFallbackUrl,
      status: input.status,
      updatedAtMs: Date.now(),
    };
  }

  const payload = {
    slug: input.slug,
    appName: safeAppName,
    iosUrl: safeIosUrl,
    androidUrl: safeAndroidUrl,
    fallbackUrl: safeFallbackUrl,
    status: input.status,
    ownerId: input.ownerId,
    ownerName: safeOwnerName,
    iosClicks: 0,
    androidClicks: 0,
    desktopClicks: 0,
    avgLatencyMs: 110,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(docRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }

  return {
    ...payload,
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  };
}

export function subscribeToUserLinks(
  uid: string,
  onData: (links: DuoLinkRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, 'links'),
    where('ownerId', '==', uid),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const records = snapshot.docs
        .map((d) => mapDocToLink(d.data() as Record<string, unknown>, d.id))
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onData(records);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, 'links');
      }
    }
  );
}

export async function deleteDuoLink(slug: string): Promise<void> {
  const docPath = `links/${slug}`;
  try {
    await deleteDoc(doc(db, 'links', slug));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function recordRoutingHit(
  link: DuoLinkRecord,
  platform: DevicePlatform,
  targetUrl: string,
  latencyMs: number
): Promise<void> {
  const clampedLatency = Math.max(12, Math.min(4999, Math.round(latencyMs)));
  const clickId = `hit_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const linkRef = doc(db, 'links', link.slug);
  const clickRef = doc(db, 'links', link.slug, 'clicks', clickId);

  const totalPrev = link.iosClicks + link.androidClicks + link.desktopClicks;
  const nextAvgLatency = Math.max(
    12,
    Math.min(
      4999,
      Math.round((link.avgLatencyMs * Math.max(1, totalPrev) + clampedLatency) / (Math.max(1, totalPrev) + 1))
    )
  );

  const counterUpdate: Record<string, unknown> = {
    avgLatencyMs: nextAvgLatency,
    updatedAt: serverTimestamp(),
  };

  if (platform === 'ios') {
    counterUpdate.iosClicks = link.iosClicks + 1;
  } else if (platform === 'android') {
    counterUpdate.androidClicks = link.androidClicks + 1;
  } else {
    counterUpdate.desktopClicks = link.desktopClicks + 1;
  }

  const batch = writeBatch(db);
  batch.update(linkRef, counterUpdate);
  batch.set(clickRef, {
    slug: link.slug,
    ownerId: link.ownerId,
    platform,
    latencyMs: clampedLatency,
    targetUrl: targetUrl.slice(0, MAX_URL_LEN),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `links/${link.slug}/clicks/${clickId}`);
  }
}

export async function getLinkClicks(slug: string, uid: string): Promise<ClickEventRecord[]> {
  const colPath = `links/${slug}/clicks`;
  try {
    const q = query(
      collection(db, 'links', slug, 'clicks'),
      where('ownerId', '==', uid),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          slug: typeof data.slug === 'string' ? data.slug : slug,
          ownerId: typeof data.ownerId === 'string' ? data.ownerId : uid,
          platform:
            data.platform === 'android' || data.platform === 'desktop'
              ? (data.platform as DevicePlatform)
              : 'ios',
          latencyMs: typeof data.latencyMs === 'number' ? data.latencyMs : 110,
          targetUrl: typeof data.targetUrl === 'string' ? data.targetUrl : '',
          createdAtMs: toMillis(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

/**
 * Loads recent redirect click telemetry across up to 10 of the signed-in user's links.
 * Uses bounded one-time getDocs reads (quota-efficient, no per-item listeners).
 */
export async function getRecentWorkspaceClicks(
  slugs: string[],
  uid: string
): Promise<ClickEventRecord[]> {
  const targetSlugs = slugs.slice(0, 10);
  if (targetSlugs.length === 0) return [];

  const results = await Promise.all(
    targetSlugs.map(async (slug) => {
      try {
        return await getLinkClicks(slug, uid);
      } catch {
        return [] as ClickEventRecord[];
      }
    })
  );

  return results
    .flat()
    .sort((a, b) => b.createdAtMs - a.createdAtMs)
    .slice(0, 150);
}
