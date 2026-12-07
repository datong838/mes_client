// 本地落盘（不只是聊天）：dev server 内挂一个 sqlite（Node 22 内置 node:sqlite，零依赖）。
// 落三类东西：群聊消息与 @ 交接记录、排程草案与方案状态链、需要跨越刷新的界面状态（排程结果等）。
// 目的：换登录人、刷新、关掉再开（dev server 重启）都还在。只读/写一份 JSON 快照（按 key 分行存），
// 不做消息级索引——原型演示够用，查询需求上来再拆表。
// 前端拿不到这个接口（静态托管 / dist 预览）时自动退回 localStorage，不影响演示。
//
// 来源：docs/产品视觉交互设计/交互原型/scripts/local-store-plugin.mjs（一比一移植，
// 唯一差别是路径与注释；两侧行为必须一致，否则双站比对会出现「视觉稿有草案、本侧无」）。
//
// 注意：本侧 vite 把 /api 全量代理到 8080 后端，因此这个中间件必须注册在 proxy 之前
// （configureServer 的 pre 钩子里 server.middlewares.use 就满足），否则 /api/chat/state
// 会被 8080 当成未知路由回 404，前端永远退回 localStorage。
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

// 用 createRequire 取 node:sqlite：Node 版本不满足时在这里抛错，被 ensure() 兜住并降级，
// 不会让整个 vite 启动失败（静态托管/老 Node 上仍能演示）。
const require = createRequire(import.meta.url);
// 除了群聊，排程草案与「需要跨刷新」的界面状态也存同一张表：
// 草案要能跨刷新看到；排程结果/采纳标记/通报标记要能跨重启看到。
const KEYS = ['messages', 'handoffs', 'scheduleDrafts', 'workspaceState'];

function openStore(root) {
  const file = join(root, '.data', 'chat.sqlite');
  mkdirSync(dirname(file), { recursive: true });
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(file);
  db.exec('CREATE TABLE IF NOT EXISTS chat_state (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL)');
  return { db, file };
}

export default function localStorePlugin() {
  let store = null;
  let failed = '';
  const ensure = root => {
    if (store || failed) return store;
    try {
      store = openStore(root);
    } catch (error) {
      failed = String(error && error.message ? error.message : error);
      console.warn(`[chat-store] sqlite 不可用，前端将退回浏览器本地存储：${failed}`);
    }
    return store;
  };

  return {
    name: 'mes-local-store',
    apply: 'serve',
    configureServer(server) {
      const root = server.config.root;
      const readAll = () => {
        const instance = ensure(root);
        if (!instance) return null;
        const rows = instance.db.prepare('SELECT key, value, updated_at FROM chat_state').all();
        const out = { updatedAt: 0 };
        KEYS.forEach(key => { out[key] = null; });
        rows.forEach(row => {
          if (!KEYS.includes(row.key)) return;
          try {
            out[row.key] = JSON.parse(row.value);
          } catch {
            out[row.key] = null;
          }
          out.updatedAt = Math.max(out.updatedAt, Number(row.updated_at) || 0);
        });
        return out;
      };
      const writeAll = payload => {
        const instance = ensure(root);
        if (!instance) return false;
        const at = Date.now();
        const statement = instance.db.prepare('INSERT INTO chat_state (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at');
        KEYS.forEach(key => {
          if (!(key in payload)) return;
          statement.run(key, JSON.stringify(payload[key]), at);
        });
        return true;
      };

      server.middlewares.use('/api/chat', (req, res, next) => {
        if (req.method === 'GET' && req.url.startsWith('/state')) {
          const data = readAll();
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          if (!data) {
            res.statusCode = 503;
            res.end(JSON.stringify({ ok: false, reason: failed || 'sqlite 未就绪' }));
            return;
          }
          res.end(JSON.stringify({ ok: true, store: 'sqlite', file: store.file, ...data }));
          return;
        }
        if (req.method === 'PUT' && req.url.startsWith('/state')) {
          let body = '';
          req.on('data', chunk => {
            body += chunk;
            if (body.length > 8 * 1024 * 1024) req.destroy();
          });
          req.on('end', () => {
            let payload = null;
            try {
              payload = JSON.parse(body || '{}');
            } catch {
              payload = null;
            }
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            if (!payload || typeof payload !== 'object') {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, reason: '请求体不是 JSON' }));
              return;
            }
            const ok = writeAll(payload);
            res.statusCode = ok ? 200 : 503;
            res.end(JSON.stringify(ok ? { ok: true, at: Date.now() } : { ok: false, reason: failed }));
          });
          return;
        }
        if (req.method === 'POST' && req.url.startsWith('/reset')) {
          const instance = ensure(root);
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          if (!instance) {
            res.statusCode = 503;
            res.end(JSON.stringify({ ok: false, reason: failed }));
            return;
          }
          instance.db.exec('DELETE FROM chat_state');
          res.end(JSON.stringify({ ok: true }));
          return;
        }
        next();
      });
    },
  };
}
