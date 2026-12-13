/// <reference types="vite/client" />
import { useEffect, useRef, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface PwaStatus {
  isOnline: boolean;
  offlineReady: boolean;
  updateAvailable: boolean;
  isStandalone: boolean;
  isIOS: boolean;
  isSafariOnIOS: boolean;
  canPromptInstall: boolean;
  promptInstall: () => Promise<boolean>;
  applyUpdate: () => void;
  checkForUpdate: () => Promise<void>;
}

function detectIOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const iOSDevice = /iPhone|iPad|iPod/i.test(ua);
  const iPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return iOSDevice || iPadOS;
}

function detectSafariOnIOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (!detectIOS()) return false;
  const ua = navigator.userAgent || '';
  return /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA/i.test(ua);
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    nav.standalone === true
  );
}

export function usePwaOffline(): PwaStatus {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [offlineReady, setOfflineReady] = useState<boolean>(() =>
    typeof navigator !== 'undefined' && Boolean(navigator.serviceWorker?.controller)
  );
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const waitingWorkerRef = useRef<ServiceWorker | null>(null);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(() => detectStandalone());

  const isIOS = detectIOS();
  const isSafariOnIOS = detectSafariOnIOS();

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    // Pede armazenamento persistente para proteger o save no celular
    if (navigator.storage?.persist) {
      navigator.storage.persist().catch(() => {});
    }

    let reloading = false;
    const handleControllerChange = () => {
      setOfflineReady(true);
      if (reloading) return;
      if (waitingWorkerRef.current) {
        reloading = true;
        window.location.reload();
      }
    };

    if ('serviceWorker' in navigator && import.meta.env.PROD) {
      navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

      navigator.serviceWorker
        .register('./sw.js', { scope: './' })
        .then((reg) => {
          registrationRef.current = reg;
          if (reg.active) {
            setOfflineReady(true);
          }
          if (reg.waiting) {
            waitingWorkerRef.current = reg.waiting;
            setUpdateAvailable(true);
          }
          reg.addEventListener('updatefound', () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed') {
                if (navigator.serviceWorker.controller) {
                  waitingWorkerRef.current = installing;
                  setUpdateAvailable(true);
                } else {
                  setOfflineReady(true);
                }
              }
            });
          });
        })
        .catch(() => {
          // Navegador em modo privado restrito ou ambiente sem SW
        });
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      }
    };
  }, []);

  const promptInstall = async (): Promise<boolean> => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    return outcome === 'accepted';
  };

  const applyUpdate = () => {
    const worker = waitingWorkerRef.current;
    if (worker) {
      worker.postMessage({ type: 'SKIP_WAITING' });
      setTimeout(() => window.location.reload(), 650);
    } else {
      window.location.reload();
    }
  };

  const checkForUpdate = async () => {
    if (registrationRef.current) {
      await registrationRef.current.update().catch(() => {});
    }
  };

  return {
    isOnline,
    offlineReady,
    updateAvailable,
    isStandalone,
    isIOS,
    isSafariOnIOS,
    canPromptInstall: Boolean(deferredPrompt),
    promptInstall,
    applyUpdate,
    checkForUpdate,
  };
}
