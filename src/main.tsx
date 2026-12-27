import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './App';
import './index.css';
import { registerServiceWorker } from './registerSW';
import { reloadProgress, STORAGE_KEY } from './storage/progress';
import { trackAppHeight } from './viewport';

trackAppHeight();
window.addEventListener('storage', (e) => {
  if (e.key === STORAGE_KEY || e.key === null) reloadProgress();
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);

registerServiceWorker();
