/**
 * DevEntry.tsx —— M4-0 最小纵切演示（只用于联调，不进生产路由）。
 *
 * 做三件事，缺一不可（评审 P0-2：装 vite 只是"载体"，还要"装配"）：
 *  1. 登录：`POST /api/auth/login`（经 vite 代理，真后端 + 真库）拿 accessToken；
 *  2. 装配：用 token 构造 ApiClient（Authorization 头），注入页面组件；
 *  3. 渲染：挂一个真实业务页 `CustomerConfirmPage`，让它自己发请求。
 *
 * 当前阶段"渲染出数据"会被后端 404（page/* 端点尚无实现，M4-2 才做），
 * 但请求链路必须真实可见 —— 这正是本切片要证明/证伪的东西。
 */
import React, { useState } from 'react';
import { createApiClient } from '../../../shared/api-client/index.js';
import { CustomerConfirmPage } from '../pages/d/customerConfirm/customerConfirm.js';
import { RuleDraftsPage } from '../pages/d/ruleDrafts/ruleDrafts.js';
import { WarehouseReceivingPage } from '../pages/d/warehouseReceiving/warehouseReceiving.js';

const DEFAULT_USER = 'm3v';
const DEFAULT_PASS = 'M3-Verify-2026';

interface LoginState {
  token: string;
  tenantId?: string;
  error?: string;
}

/** 三页试点（M4-2）：每页都真调 /api/tnet/page/*，数据来自真库。 */
type PageKey = 'customerConfirm' | 'ruleDrafts' | 'warehouseReceiving';
const PAGE_TABS: Array<{ key: PageKey; label: string }> = [
  { key: 'customerConfirm', label: '客户资料确认' },
  { key: 'ruleDrafts', label: '规则草稿' },
  { key: 'warehouseReceiving', label: '仓库收货' },
];

export function DevEntry(): React.ReactElement {
  const [pageKey, setPageKey] = useState<PageKey>('customerConfirm');
  const [cred, setCred] = useState({ username: DEFAULT_USER, password: DEFAULT_PASS });
  const [login, setLogin] = useState<LoginState>({ token: '' });
  const [busy, setBusy] = useState(false);
  const [probe, setProbe] = useState<string>('（未探测）');

  async function doLogin(): Promise<void> {
    setBusy(true);
    setLogin({ token: '' });
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(cred),
      });
      const body = (await res.json()) as {
        data?: { accessToken?: string };
        accessToken?: string;
        code?: string;
        message?: string;
      };
      const token = body.data?.accessToken ?? body.accessToken ?? '';
      if (!token) {
        setLogin({ token: '', error: `${res.status} ${body.code ?? ''} ${body.message ?? ''}` });
      } else {
        setLogin({ token });
      }
    } catch (e) {
      setLogin({ token: '', error: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  /** 直接探测一条前端真实端点，把状态码写出来（证明链路，不看 UI 猜测）。 */
  async function probeEndpoint(): Promise<void> {
    if (!login.token) return;
    const r = await fetch('/api/tnet/page/customerConfirm/list?page=1&pageSize=20', {
      headers: { authorization: `Bearer ${login.token}` },
    });
    const text = await r.text();
    setProbe(`HTTP ${r.status} · ${text.slice(0, 200)}`);
  }

  const client = createApiClient({
    baseUrl: '',
    headers: login.token ? { authorization: `Bearer ${login.token}` } : {},
  });

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', padding: 16, maxWidth: 1100, margin: '0 auto' }}>
      <h2 style={{ margin: '0 0 4px' }}>M4 联调切片（dev）</h2>
      <p style={{ color: '#666', margin: '0 0 16px', fontSize: 13 }}>
        登录 → 注入 client → 渲染真实业务页。后端 8080，前端 5173（vite 代理 /api）。
      </p>

      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
        <input
          value={cred.username}
          onChange={(e) => setCred({ ...cred, username: e.target.value })}
          placeholder="用户名"
          style={{ padding: 6, width: 140 }}
        />
        <input
          value={cred.password}
          onChange={(e) => setCred({ ...cred, password: e.target.value })}
          placeholder="密码"
          type="password"
          style={{ padding: 6, width: 160 }}
        />
        <button onClick={() => void doLogin()} disabled={busy} style={{ padding: '6px 14px' }}>
          {busy ? '登录中…' : '登录'}
        </button>
        <button onClick={() => void probeEndpoint()} disabled={!login.token} style={{ padding: '6px 14px' }}>
          探测 page 端点
        </button>
        <code style={{ fontSize: 12, color: login.token ? '#0a0' : '#c00' }}>
          {login.token ? `token ✓ ${login.token.slice(0, 8)}…` : `未登录 ${login.error ?? ''}`}
        </code>
      </div>

      <div style={{ fontSize: 12, color: '#555', marginBottom: 16 }}>
        探测结果：<code>{probe}</code>
      </div>

      <hr />

      <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
        {PAGE_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setPageKey(tab.key)}
            style={{
              padding: '5px 12px',
              background: pageKey === tab.key ? '#1d4ed8' : '#eee',
              color: pageKey === tab.key ? '#fff' : '#333',
              border: 'none', borderRadius: 4, cursor: 'pointer',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {!login.token && <p style={{ color: '#999' }}>登录后渲染三页试点（真实页面组件，真调 page 端点）。</p>}
      {login.token && pageKey === 'customerConfirm' && <CustomerConfirmPage client={client as never} />}
      {login.token && pageKey === 'ruleDrafts' && <RuleDraftsPage client={client as never} />}
      {login.token && pageKey === 'warehouseReceiving' && (
        <WarehouseReceivingPage client={client as never} operator={cred.username} />
      )}
    </div>
  );
}

export default DevEntry;
