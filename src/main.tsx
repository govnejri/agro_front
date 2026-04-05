import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { PwaStatusBanner } from './components/PwaStatusBanner';
import './index.css';

async function cacheCurrentAppAssets() {
  const cache = await caches.open('deepdala-shell-v1');
  const assetUrls = [
    ...Array.from(document.querySelectorAll<HTMLScriptElement>('script[src]')).map((node) => node.src),
    ...Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href]')).map((node) => node.href),
  ];

  await Promise.all(
    assetUrls
      .filter((url) => url.startsWith(window.location.origin))
      .map(async (url) => {
        const request = new Request(url, { mode: 'same-origin' });
        const response = await fetch(request);
        if (response.ok) {
          await cache.put(request, response.clone());
        }
      })
  );
}

if (import.meta.env.DEV && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.getRegistrations().then((registrations) => {
      registrations.forEach((registration) => {
        void registration.unregister();
      });
    });
  });
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((registration) => {
        registration.addEventListener('updatefound', () => {
          const worker = registration.installing;
          if (!worker) return;

          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              console.info('DeepDala update is ready to install');
            }
          });
        });
        void cacheCurrentAppAssets().catch((error) => {
          console.warn('DeepDala asset cache warmup failed', error);
        });
      })
      .catch((error) => {
        console.warn('Service worker registration failed', error);
      });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <>
      <PwaStatusBanner />
      <App />
    </>
  </StrictMode>
);
