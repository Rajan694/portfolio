import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App';
import './styles/index.css';

const root = document.getElementById('root');
// the build prerenders the page for search engines and a fast first paint; hydrate it when present
if (root.firstElementChild) hydrateRoot(root, <App />);
else createRoot(root).render(<App />);

if (import.meta.env.DEV) import('./lib/store').then(({ store }) => (window.__store = store));
