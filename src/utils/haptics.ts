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
 * Triggers the native iOS 17.4/18+ Taptic pulse via a hidden <input type="checkbox" switch>
 * label click when available, and falls back to guarded navigator.vibrate().
 */
export function triggerSetCompleteHaptic(switchLabelId?: string): void {
  if (typeof document !== 'undefined' && switchLabelId) {
    const label = document.getElementById(switchLabelId);
    if (label) {
      label.click();
    }
  }
  triggerHaptic(18);
}
