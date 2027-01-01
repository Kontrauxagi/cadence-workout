/**
 * Cross-platform safe haptics for Android Chrome and iOS 17.4+/18+ PWAs.
 * Never calls navigator.vibrate() unguarded so iOS WebKit never throws.
 */
export function triggerHaptic(pattern: number | number[] = 18): void {
  try {
    if (
      typeof navigator !== 'undefined' &&
      'vibrate' in navigator &&
      typeof navigator.vibrate === 'function'
    ) {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore blocked vibration calls when ringer muted or before user gesture
  }
}

/**
 * Detects iOS / iPadOS devices where the hidden <input type="checkbox" switch>
 * Taptic trick is supported. On Android Chrome and desktop browsers, clicking a
 * hidden label/checkbox can steal focus and jump scroll position to the top.
 */
function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

/**
 * Triggers the native iOS 17.4/18+ Taptic pulse via a hidden <input type="checkbox" switch>
 * label click on iOS only, and falls back to guarded navigator.vibrate().
 */
export function triggerSetCompleteHaptic(switchLabelId?: string): void {
  if (typeof document !== 'undefined' && switchLabelId && isIOSDevice()) {
    const label = document.getElementById(switchLabelId);
    if (label) {
      label.click();
      const active = document.activeElement as HTMLElement | null;
      if (active && label.contains(active) && typeof active.blur === 'function') {
        active.blur();
      }
    }
  }
  triggerHaptic(18);
}
