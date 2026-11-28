import { createRoot } from 'react-dom/client';
import { initPWAInstallListeners } from './hooks/usePWAInstall';
import { initServiceWorkerRegistration } from './hooks/usePWAUpdate';
import App from './App.tsx';
import './index.css';

initPWAInstallListeners();
initServiceWorkerRegistration();

createRoot(document.getElementById('root')!).render(<App />);
