import '../theme/tokens.css';
import '../styles/app.css';
import '../styles/pages.css';
import '../styles/concepts.css';
import '../styles/prototype.css';
import '../styles/live.css';
/** M4-0 dev 入口：只挂联调切片，不碰生产 App/router。 */
import React from 'react';
import { createRoot } from 'react-dom/client';
import { DevEntry } from './DevEntry.js';

const el = document.getElementById('root');
if (!el) throw new Error('M4_DEV_BOOT_FAILED: #root not found');
createRoot(el).render(
  <React.StrictMode>
    <DevEntry />
  </React.StrictMode>,
);
