import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './app.css';
import { Interface } from './ui/Interface';
import { Viewer } from './Viewer';
const Speed = location.search.includes('speed') ? lazy(() => import('./ui/Speed')) : null;
createRoot(document.getElementById('root')!).render(<><Viewer /><Interface />{Speed && <Suspense fallback={null}><Speed /></Suspense>}</>);
