// The bits that only matter inside the iOS app: status bar, launch screen,
// and telling a running game that the app has gone to the background.

import { Capacitor } from '@capacitor/core';

export const isNative = () => Capacitor.isNativePlatform();

export async function initNative() {
  if (!isNative()) return;
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setStyle({ style: Style.Dark });
  } catch {
    /* status bar plugin missing: the default is fine */
  }
  try {
    const { App } = await import('@capacitor/app');
    App.addListener('pause', () => window.dispatchEvent(new Event('app:background')));
  } catch {
    /* no app plugin: the page's own visibility event still pauses the game */
  }
  try {
    const { SplashScreen } = await import('@capacitor/splash-screen');
    await SplashScreen.hide({ fadeOutDuration: 250 });
  } catch {
    /* no splash plugin */
  }
}
