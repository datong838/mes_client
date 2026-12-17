import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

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
    <section data-testid="review-role-browse">
      <ProtoPage
        eyebrow="SYS-01 / 用户与权限浏览"
        title="用户与权限浏览"
        hint={
          <>
            现有数据权限是 0/1 位掩码（useqx，长度 150/213/214 不等），位与权限名的对应关系库内没有字典表——
            所以本页只给置位数量与掩码长度，不显示权限名称。不知道就说不知道，不编权限名。
          </>
        }
        tabs={[
          { label: '权限浏览（本步骤）', path: '/system/role-browse', current: true },
          { label: '报表字段清单', path: '/stock/report-columns' },
          { label: '主数据导入', path: '/master/imports' },
          { label: '全部页面', path: '/pages' },
        ]}
        stepLabel={{ title: '平台链', note: '用户 → 权限掩码 → 终端绑定 → 审计' }}
        steps={[
          { title: '用户建档', owner: '管理员', state: 'done' },
          { title: '权限置位', owner: '管理员', state: 'current' },
          { title: '终端绑定', owner: '管理员' },
          { title: '操作审计', owner: '管理员' },
          { title: '停用回收', owner: '管理员' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '用户', value: state.status === 'ready' ? `${users.length} 个` : '读取中' },
              {
                label: '已停用',
                value: state.status === 'ready' ? `${users.filter((u) => u.stopped).length} 个` : '—',
                tone: 'amber',
              },
              { label: '权限字典', value: '来源缺失', tone: 'amber' },
            ]}
          />
        }
      >
      <ProtoSection title="用户清单" bleed={false} lead="权限只给置位数与掩码长度，不给权限名——现有数据没有位到权限名的字典。要显示具体权限，先补字典，不是页面猜。">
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

      {state.status === 'loading' ? <p data-testid="state-loading">加载中…</p> : null}
      {state.status === 'error' ? (
        <div className="notice" data-testid="state-error" role="alert">
          <span>[{state.code}] {state.message}</span>
        </div>
      ) : null}

      {state.status === 'ready' ? (
        <div className="table-scroll">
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
        </div>
      ) : null}
      </ProtoSection>

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <p>
          <strong>位掩码没有字典就不显示权限名。</strong> 现有数据权限是 0/1 位掩码，位与权限名的对应关系库内没有表。本页只给置位数量与掩码长度——要显示具体权限，先补字典，不是页面猜。
        </p>
        <p>
          <strong>数量是线索，不是权限清单。</strong> 置位数多不代表权限高、也不代表能用；要判断某个操作能不能做，得回到业务页的准入判定，而不是看这一页的数字。
        </p>
      </ProtoSection>
      </ProtoPage>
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
