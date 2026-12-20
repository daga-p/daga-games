// Taptic feedback. Uses the phone's haptic engine inside the app; in a browser
// it falls back to a short vibration where the device allows it.

import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { settings } from './store.js';

const enabled = () => settings.get().haptics;

function run(fn) {
  if (!enabled()) return;
  try {
    const p = fn();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch {
    /* no haptics on this device */
  }
}

export const haptic = {
  /** A light tick: selecting, toggling, moving a piece. */
  light: () => run(() => Haptics.impact({ style: ImpactStyle.Light })),
  /** A firmer tap: placing, confirming, popping. */
  medium: () => run(() => Haptics.impact({ style: ImpactStyle.Medium })),
  /** A thud: a hit, a sunk ship, a big moment. */
  heavy: () => run(() => Haptics.impact({ style: ImpactStyle.Heavy })),
  select: () => run(() => Haptics.selectionChanged()),
  success: () => run(() => Haptics.notification({ type: NotificationType.Success })),
  warning: () => run(() => Haptics.notification({ type: NotificationType.Warning })),
  error: () => run(() => Haptics.notification({ type: NotificationType.Error })),
};
