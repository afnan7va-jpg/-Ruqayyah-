import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

// Register service worker in production for full silent offline support after first load
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    import('virtual:pwa-register')
      .then(({ registerSW }) => {
        registerSW({
          immediate: true,
          onOfflineReady() {
            // App shell, Ruqyah texts, and artworks are cached for offline reading
          },
          onRegisteredSW(_swUrl, registration) {
            if (!registration) return;
            document.addEventListener('visibilitychange', () => {
              if (document.visibilityState === 'visible' && navigator.onLine) {
                void registration.update().catch(() => {});
              }
            });
          },
        });
      })
      .catch(() => {});
  } else {
    // In dev preview, clean up any previously installed dev service worker and its caches once
    navigator.serviceWorker
      .getRegistrations()
      .then(async (registrations) => {
        const hadSW = registrations.length > 0;
        await Promise.all(registrations.map((r) => r.unregister()));
        if ('caches' in window) {
          const keys = await window.caches.keys();
          await Promise.all(keys.map((k) => window.caches.delete(k)));
        }
        const reloadFlag = 'ruqyah_dev_sw_cleaned';
        if (hadSW && !window.sessionStorage.getItem(reloadFlag)) {
          window.sessionStorage.setItem(reloadFlag, '1');
          window.location.reload();
        }
      })
      .catch(() => {});
  }
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
