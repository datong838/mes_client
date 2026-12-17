import './theme/tokens.css';
import './styles/app.css';
import './styles/pages.css';
import './styles/concepts.css';
import './styles/prototype.css';
// B08 全站紧凑基线（compact-* token 与工具类，独立命名空间，不覆盖既有规则）
import './components/visualShared/compact.css';
import './styles/live.css';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.js';

/**
 * Renderer entry point.
 * Mounts the React root component into the #root element provided by the
 * Electron renderer HTML shell (see T-D1-shell).
 */
function getRootElement(): HTMLElement {
  const container = document.getElementById('root');
  if (!container) {
    throw new Error('RENDERER_BOOTSTRAP_FAILED: #root element not found in document');
  }
  return container;
}

function bootstrap(): void {
  const container = getRootElement();
  const root = createRoot(container);
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}

bootstrap();
