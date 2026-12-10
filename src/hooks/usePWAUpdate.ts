import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { registerSW } from 'virtual:pwa-register';

let swNeedRefresh = false;
let swOfflineReady = false;
let swRegistered = false;
let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
let swRegistration: ServiceWorkerRegistration | null = null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

export function initServiceWorkerRegistration() {
  if (
    swRegistered ||
    typeof window === 'undefined' ||
    Capacitor.isNativePlatform() ||
    !('serviceWorker' in navigator)
  ) {
    return;
  }
  swRegistered = true;

  try {
    updateSWFn = registerSW({
      immediate: true,
      onNeedRefresh() {
        swNeedRefresh = true;
        notify();
      },
      onOfflineReady() {
        swOfflineReady = true;
        notify();
      },
      onRegisteredSW(_swUrl, registration) {
        if (registration) {
          swRegistration = registration;
          notify();
        }
      },
      onRegisterError() {
        // Recover gracefully if SW registration fails in restricted contexts
      },
    });
  } catch {
    // Graceful recovery when SW registration is unavailable
  }
}

export function usePWAUpdate() {
  initServiceWorkerRegistration();
  const [, setTick] = useState(0);

  useEffect(() => {
    const cb = () => setTick((t) => t + 1);
    listeners.add(cb);
    return () => {
      listeners.delete(cb);
    };
  }, []);

  const applyUpdate = async () => {
    if (updateSWFn) {
      await updateSWFn(true);
    } else {
      window.location.reload();
    }
  };

  const dismissUpdate = () => {
    swNeedRefresh = false;
    notify();
  };

  const dismissOfflineReady = () => {
    swOfflineReady = false;
    notify();
  };

  const checkForUpdates = async () => {
    try {
      await swRegistration?.update();
      return true;
    } catch {
      return false;
    }
  };

  return {
    needRefresh: swNeedRefresh,
    offlineReady: swOfflineReady,
    swActive: Boolean(swRegistration),
    applyUpdate,
    dismissUpdate,
    dismissOfflineReady,
    checkForUpdates,
  };
}
