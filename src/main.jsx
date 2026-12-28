import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter/wght.css'
import './index.css'
import App from './App.jsx'

// Tras publicar una versión nueva, las pestañas abiertas pueden pedir archivos que ya no existen:
// se recarga una vez para obtener la versión actual.
window.addEventListener('vite:preloadError', (evento) => {
  const ultima = Number(sessionStorage.getItem('recarga_version')) || 0;
  if (Date.now() - ultima < 60_000) return;
  evento.preventDefault();
  sessionStorage.setItem('recarga_version', String(Date.now()));
  window.location.reload();
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
