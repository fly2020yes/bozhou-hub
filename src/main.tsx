import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/bozhou.css';
import './styles/shell.css';
import './styles/app.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
