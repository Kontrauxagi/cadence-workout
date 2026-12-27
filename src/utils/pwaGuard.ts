import { useEffect, useRef } from 'react';

/**
 * Requests persistent browser storage so low-disk LRU eviction never clears IndexedDB.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      return await navigator.storage.persist();
    }
  } catch {
    // Ignore unsupported or denied storage APIs
  }
  return false;
}

/**
 * Detects whether the app is running as an installed standalone PWA or native Capacitor app.
 */
export function isStandalonePWA(): boolean {
  if (typeof window === 'undefined') return true;
  const isCapacitor = Boolean(
    (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } })
      .Capacitor?.isNativePlatform?.()
  );
  if (isCapacitor) return true;
  const matchStandalone = window.matchMedia?.('(display-mode: standalone)').matches;
  const iosStandalone =
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  return Boolean(matchStandalone || iosStandalone);
}

/**
 * Detects mobile Safari browser tabs vulnerable to Apple's 7-day script storage eviction.
 */
export function isIosSafariTab(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  const isIOS = /iP(hone|ad|od)/i.test(ua);
  const isMobile = isIOS || (/Macintosh/i.test(ua) && 'ontouchend' in document);
  return isMobile && !isStandalonePWA();
}

/**
 * Keeps the screen awake while actively lifting via the Screen Wake Lock API.
 * Automatically re-acquires the lock when returning from a backgrounded tab.
 */
export function useWakeLock(enabled: boolean): void {
  const sentinelRef = useRef<{ release: () => Promise<void> } | null>(null);

  useEffect(() => {
    if (!enabled) {
      sentinelRef.current?.release().catch(() => {});
      sentinelRef.current = null;
      return;
    }

    let cancelled = false;

    const acquire = async () => {
      try {
        const nav = navigator as unknown as {
          wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
        };
        if (!nav.wakeLock?.request || document.visibilityState !== 'visible') return;
        const sentinel = await nav.wakeLock.request('screen');
        if (cancelled) {
          await sentinel.release().catch(() => {});
          return;
        }
        sentinelRef.current = sentinel;
      } catch {
        // Wake lock may be unavailable on older WebKit or low battery mode
      }
    };

    acquire();
    const onVis = () => {
      if (document.visibilityState === 'visible') acquire();
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVis);
      sentinelRef.current?.release().catch(() => {});
      sentinelRef.current = null;
    };
  }, [enabled]);
}
