import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import App from './App';
import './index.css';

// The artifact build is served from one fixed URL, so it routes with #/calculator-style links.
const app = <App />;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {import.meta.env.MODE === 'artifact' ? (
      <HashRouter>{app}</HashRouter>
    ) : (
      <BrowserRouter>{app}</BrowserRouter>
    )}
  </StrictMode>,
);
