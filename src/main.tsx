import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

declare global {
  interface Window {
    __SALUDMAX_MOUNTED__?: boolean;
  }
}

try {
  registerSW({
    immediate: true,
    onRegisterError(err) {
      console.warn('Service Worker registration skipped:', err);
    },
  });
} catch {
  // Ignore SW errors in restricted environments
}

const rootEl = document.getElementById('root');
if (rootEl) {
  window.__SALUDMAX_MOUNTED__ = true;
  createRoot(rootEl).render(<App />);
}
