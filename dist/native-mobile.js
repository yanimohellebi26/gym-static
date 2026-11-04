import {Capacitor} from '@capacitor/core';
import {Haptics, ImpactStyle} from '@capacitor/haptics';
import {App} from '@capacitor/app';

export const isNativeApp = () => Capacitor.isNativePlatform();

export function mobileHaptic(pattern = 10) {
  if (isNativeApp()) {
    const feedback = Array.isArray(pattern) && pattern[0] >= 150
      ? Haptics.vibrate({duration: 300})
      : Haptics.impact({style: Array.isArray(pattern) ? ImpactStyle.Medium : ImpactStyle.Light});
    feedback.catch(() => {});
  } else {
    try { globalThis.navigator?.vibrate?.(pattern); } catch {}
  }
}

export async function installMobileLifecycle({onBack, onResume}) {
  if (!isNativeApp()) return;
  await App.addListener('appStateChange', ({isActive}) => { if (isActive) onResume(); });
  if (Capacitor.getPlatform() === 'android') {
    await App.addListener('backButton', () => {
      // A panel or another tab consumes Back before the app is minimized.
      if (!onBack()) App.minimizeApp().catch(() => {});
    });
  }
}
