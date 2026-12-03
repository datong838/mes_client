import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * W.page.reviewRoleBrowse —— 用户与权限浏览
 *
 * 2026-12-02 以老库为准改造（接线台账 §6.4）：
 *   服务端返回的是 `sys_czy` 操作员（435 人）：userid / usename / workerid / barCode /
 *   useqx 位掩码（置位数量 permissionBitCount、掩码长度 permissionMaskLength，实测 150/213/214 三种长度）/
 *   computer1-3 机器指纹（boundComputers）。
 *   **"评审角色统计（reviewCount/pendingCount）"老库没有这个概念**，页面改为用户与权限浏览，
 *   并在顶部显式说明"位与权限名的对应关系库内没有字典表"（permissionNamesUnavailable），不编权限名。
 */

export interface ReviewRoleUser {
  id: string;
  userId: string;
  userName: string;
  workerId: string;
  barcode: string;
  permissionBitCount: number;
  permissionMaskLength: number;
  stopped: boolean;
  boundComputers: string[];
}

export interface ReviewRoleBrowseApi {
  listUsers(params?: { keyword?: string }): Promise<ReviewRoleUser[]>;
}

export type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; code: string; message: string }
  | { status: 'ready'; users: ReviewRoleUser[] };

export interface ReviewRoleBrowseProps {
  api: ReviewRoleBrowseApi;
  onSelectUser?: (user: ReviewRoleUser) => void;
}

export const ERROR_CODES = {
  INVALID_KEYWORD: 'E_INVALID_KEYWORD',
  FETCH_FAILED: 'E_FETCH_FAILED',
  EMPTY_API: 'E_EMPTY_API',
} as const;

export function validateKeyword(keyword: string): { ok: true; value: string } | { ok: false; code: string; message: string } {
  const trimmed = keyword.trim();
  if (trimmed.length > 64) {
    return { ok: false, code: ERROR_CODES.INVALID_KEYWORD, message: '关键词长度不能超过 64 个字符' };
  }
  return { ok: true, value: trimmed };
}

export async function loadUsers(
  api: ReviewRoleBrowseApi,
  keyword: string,
): Promise<{ ok: true; users: ReviewRoleUser[] } | { ok: false; code: string; message: string }> {
  if (!api || typeof api.listUsers !== 'function') {
    return { ok: false, code: ERROR_CODES.EMPTY_API, message: '用户接口不可用' };
  }
  const validated = validateKeyword(keyword);
  if (!validated.ok) {
    return { ok: false, code: validated.code, message: validated.message };
  }
  try {
    const users = await api.listUsers(validated.value ? { keyword: validated.value } : undefined);
    if (!Array.isArray(users)) {
      return { ok: false, code: ERROR_CODES.FETCH_FAILED, message: '接口返回数据格式非法' };
    }
    return { ok: true, users };
  } catch (err) {
    const message = err instanceof Error ? err.message : '加载用户失败';
    return { ok: false, code: ERROR_CODES.FETCH_FAILED, message };
  }
}

export function ReviewRoleBrowse(props: ReviewRoleBrowseProps): React.ReactElement {
  const { api, onSelectUser } = props;
  const [keyword, setKeyword] = useState<string>('');
  const [state, setState] = useState<LoadState>({ status: 'idle' });

  const refresh = useCallback(
    async (kw: string): Promise<void> => {
      setState({ status: 'loading' });
      const outcome = await loadUsers(api, kw);
      if (outcome.ok) {
        setState({ status: 'ready', users: outcome.users });
      } else {
        setState({ status: 'error', code: outcome.code, message: outcome.message });
      }
    },
    [api],
  );

  useEffect(() => {
    void refresh('');
    // 只在挂载时加载一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const users = useMemo<ReviewRoleUser[]>(
    () => (state.status === 'ready' ? state.users : []),
    [state],
  );

  return (
    <section className="review-role-browse" data-testid="review-role-browse">
      <header className="review-role-browse__header">
        <h1>用户与权限浏览</h1>
        <p className="review-role-browse__notice" data-testid="permission-notice">
          老库权限是 0/1 位掩码（useqx，长度 150/213/214 不等），**位与权限名的对应关系库内没有字典表**：
          本页只给置位数量与掩码长度，不显示权限名称。
        </p>
        <form
          className="review-role-browse__form"
          onSubmit={(e) => {
            e.preventDefault();
            void refresh(keyword);
          }}
        >
          <label htmlFor="rrb-keyword">关键词</label>
          <input
            id="rrb-keyword"
            data-testid="keyword-input"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="用户名 / 工号 / 条码"
          />
          <button type="submit" data-testid="search-button">查询</button>
        </form>
      </header>

      {state.status === 'loading' ? <p data-testid="state-loading">加载中…</p> : null}
      {state.status === 'error' ? (
        <p className="review-role-browse__error" data-testid="state-error" role="alert">
          [{state.code}] {state.message}
        </p>
      ) : null}

      {state.status === 'ready' ? (
        <table className="review-role-browse__table" data-testid="user-table">
          <thead>
            <tr>
              <th>用户名</th>
              <th>工号</th>
              <th>条码</th>
              <th>权限置位数</th>
              <th>掩码长度</th>
              <th>状态</th>
              <th>绑定终端</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr><td colSpan={7} data-testid="empty-row">没有匹配的用户</td></tr>
            ) : (
              users.map((u) => (
                <tr
                  key={u.id}
                  data-testid={`user-row-${u.id}`}
                  style={{ cursor: onSelectUser ? 'pointer' : undefined }}
                  onClick={() => onSelectUser?.(u)}
                >
                  <td>{u.userName || u.userId}</td>
                  <td>{u.workerId || '—'}</td>
                  <td>{u.barcode || '—'}</td>
                  <td>{u.permissionBitCount}</td>
                  <td>{u.permissionMaskLength}</td>
                  <td>{u.stopped ? '已停用' : '正常'}</td>
                  <td>{u.boundComputers.length}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      ) : null}
    </section>
  );
}

export default ReviewRoleBrowse;

// ── 真服务接线（GET page/reviewRoleBrowse?keyword=…）───────────────────────────
export interface HttpReviewRoleBrowseApiOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

export function createHttpReviewRoleBrowseApi(
  options: HttpReviewRoleBrowseApiOptions,
): ReviewRoleBrowseApi {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl.replace(/\/+$/, '');

  return {
    async listUsers(params?: { keyword?: string }): Promise<ReviewRoleUser[]> {
      const qs = new URLSearchParams({ pageSize: '200' });
      if (params?.keyword) qs.set('keyword', params.keyword);
      let res: Response;
      try { res = await fetchImpl(`${baseUrl}/api/tnet/page/reviewRoleBrowse?${qs.toString()}`, { headers: { Accept: 'application/json' } }); }
      catch (err) { throw new Error(`网络请求失败：${err instanceof Error ? err.message : String(err)}`); }
      let body: unknown;
      try { body = await res.json(); } catch { throw new Error('响应不是合法 JSON'); }
      const o = (body ?? {}) as Record<string, unknown>;
      if (typeof o.code === 'number') {
        if (o.code !== 0) throw new Error(String(o.message ?? `业务错误码 ${o.code}`));
      } else if (!res.ok) {
        throw new Error(String(o.message ?? `服务端错误：HTTP ${res.status}`));
      }
      const payload = (typeof o.code === 'number' ? o.data : body) as Record<string, unknown>;
      const raw = Array.isArray(payload.items) ? payload.items as Array<Record<string, unknown>> : [];
      return raw.map((r) => ({
        id: String(r.id ?? r.userId ?? ''),
        userId: String(r.userId ?? ''),
        userName: String(r.userName ?? ''),
        workerId: String(r.workerId ?? ''),
        barcode: String(r.barcode ?? ''),
        permissionBitCount: Number(r.permissionBitCount ?? 0),
        permissionMaskLength: Number(r.permissionMaskLength ?? 0),
        stopped: Boolean(r.stopped),
        boundComputers: Array.isArray(r.boundComputers) ? r.boundComputers.map(String) : [],
      }));
    },
  };
}
