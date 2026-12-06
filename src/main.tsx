import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from './App';
import { reloadOnceOnChunkError } from './utils/lazyImport';

window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  reloadOnceOnChunkError();
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
