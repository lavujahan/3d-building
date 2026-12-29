import { createRoot } from 'react-dom/client';
import './app.css';
import { Interface } from './ui/Interface';
import { Viewer } from './Viewer';
createRoot(document.getElementById('root')!).render(<><Viewer /><Interface /></>);
