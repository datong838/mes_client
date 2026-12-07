/**
 * vite.config.ts —— M4-0 前端运行载体（最小）。
 *
 * 两个必须点（2026-11-29 实测）：
 *  1. **`/api` 代理到 cloud server**：前端全部调用是相对路径 `/api/tnet/*`，
 *     浏览器同源只能靠代理（后端只绑 127.0.0.1，且无 CORS 头）。
 *  2. **`.js` 后缀导入要能解析到 `.ts/.tsx`**：本仓 TS 源码里写的是 ESM 风格
 *     `import { App } from './App.js'`（tsc 产物口径），vite 默认不认 →
 *     加一个 pre 插件在解析阶段把 `./x.js` 映射到 `./x.tsx` / `./x.ts`。
 *
 * 不装 @vitejs/plugin-react（store 里版本要求 vite ^8，peer 不匹配）：
 * 本项目 tsx 全部 `import React from 'react'`，esbuild 走 classic runtime 即可，
 * 只是没有 Fast Refresh —— M4-0 不需要。
 */
import { defineConfig, type Plugin } from 'vite';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
// 本机 sqlite 落盘（群聊/交接/排程草案/跨刷新界面状态）。
// 必须注册在 /api 代理之前，否则 /api/chat/state 会被后端 8080 当未知路由 404。
import localStore from './scripts/local-store-plugin.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));

/** `./x.js` → `./x.tsx` / `./x.ts`（源码才存在，构建产物不参与）。 */
function jsToTs(): Plugin {
  return {
    name: 'mrpmes-js-to-ts',
    enforce: 'pre',
    resolveId(source, importer) {
      if (!importer || !source.startsWith('.')) return null;
      // 坑（2026-12-06）：HMR 重导入带 ?t= 查询串（roleProfiles.js?t=179…），
      // 正则 $ 锚匹配不到 → 映射失效 404。先剥查询串再判定。
      const clean = source.split('?')[0];
      if (!/\.(js|jsx)$/.test(clean)) return null;
      const base = resolve(dirname(importer.split('?')[0]), clean);
      const candidates = [
        base.replace(/\.jsx?$/, '.tsx'),
        base.replace(/\.jsx?$/, '.ts'),
      ];
      for (const c of candidates) {
        if (existsSync(c)) return c;
      }
      return null;
    },
  };
}

export default defineConfig({
  root: HERE,
  server: {
    port: 5173,
    strictPort: true,
    // 视觉稿域组件会引用项目根的契约 JSON（system/新MES系统设计/...），
    // 默认 fs 只允许 root 内——放开到 mrpmes 根（2026-12-06 域级移植需要）。
    fs: { allow: [resolve(HERE, '../../')] },
    proxy: {
      // 后端默认端口 8080（src/index.ts: arg('--port','8080')）
      '/api': { target: 'http://127.0.0.1:8080', changeOrigin: false },
    },
  },
  esbuild: { jsx: 'automatic' },
  plugins: [jsToTs(), localStore()],
});
