/// <reference types="@profitstudio/restaurant-engine/vite-env" />
/// <reference types="vite/client" />
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Two self-hosted OFL families. Bowlby One (a heavy wood-type poster face) sets the giant words,
// names and headings; Kanit (drawn by Cadson Demak in Bangkok, Latin and Thai together) sets
// everything people read, and the Thai words.
import '@fontsource/bowlby-one/latin-400.css';
import '@fontsource/kanit/latin-400.css';
import '@fontsource/kanit/latin-500.css';
import '@fontsource/kanit/latin-600.css';
import '@fontsource/kanit/thai-500.css';
import { App } from './App';
import './styles.css';

createRoot(document.getElementById('root') as HTMLElement).render(<StrictMode><App /></StrictMode>);
