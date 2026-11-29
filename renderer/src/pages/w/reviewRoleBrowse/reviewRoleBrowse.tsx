import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface ReviewRole {
  id: string;
  name: string;
  code: string;
  description?: string;
  reviewCount: number;
  pendingCount: number;
  updatedAt: string;
}

export interface ReviewRoleBrowseApi {
  listReviewRoles(params?: { keyword?: string }): Promise<ReviewRole[]>;
}

export type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; code: string; message: string }
  | { status: 'ready'; roles: ReviewRole[] };

export interface ReviewRoleBrowseProps {
  api: ReviewRoleBrowseApi;
  onSelectRole?: (role: ReviewRole) => void;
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

export async function loadReviewRoles(
  api: ReviewRoleBrowseApi,
  keyword: string,
): Promise<{ ok: true; roles: ReviewRole[] } | { ok: false; code: string; message: string }> {
  if (!api || typeof api.listReviewRoles !== 'function') {
    return { ok: false, code: ERROR_CODES.EMPTY_API, message: '评审岗位接口不可用' };
  }
  const validated = validateKeyword(keyword);
  if (!validated.ok) {
    return { ok: false, code: validated.code, message: validated.message };
  }
  try {
    const roles = await api.listReviewRoles(validated.value ? { keyword: validated.value } : undefined);
    if (!Array.isArray(roles)) {
      return { ok: false, code: ERROR_CODES.FETCH_FAILED, message: '接口返回数据格式非法' };
    }
    return { ok: true, roles };
  } catch (err) {
    const message = err instanceof Error ? err.message : '加载评审岗位失败';
    return { ok: false, code: ERROR_CODES.FETCH_FAILED, message };
  }
}

export function ReviewRoleBrowse(props: ReviewRoleBrowseProps): React.ReactElement {
  const { api, onSelectRole } = props;
  const [keyword, setKeyword] = useState<string>('');
  const [state, setState] = useState<LoadState>({ status: 'idle' });

  const refresh = useCallback(
    async (kw: string): Promise<void> => {
      setState({ status: 'loading' });
      const result = await loadReviewRoles(api, kw);
      if (result.ok) {
        setState({ status: 'ready', roles: result.roles });
      } else {
        setState({ status: 'error', code: result.code, message: result.message });
      }
    },
    [api],
  );

  useEffect(() => {
    void refresh('');
  }, [refresh]);

  const handleSearch = useCallback((): void => {
    void refresh(keyword);
  }, [keyword, refresh]);

  const handleSelect = useCallback(
    (role: ReviewRole): void => {
      if (onSelectRole) {
        onSelectRole(role);
      }
    },
    [onSelectRole],
  );

  const body = useMemo<React.ReactNode>(() => {
    if (state.status === 'loading' || state.status === 'idle') {
      return <div data-testid="review-role-loading">加载中…</div>;
    }
    if (state.status === 'error') {
      return (
        <div data-testid="review-role-error" role="alert">
          <span>{state.message}</span>
          <code>{state.code}</code>
        </div>
      );
    }
    if (state.roles.length === 0) {
      return <div data-testid="review-role-empty">暂无评审岗位</div>;
    }
    return (
      <ul data-testid="review-role-list">
        {state.roles.map((role) => (
          <li key={role.id} data-testid={`review-role-item-${role.id}`}>
            <button type="button" onClick={() => handleSelect(role)}>
              <span className="role-name">{role.name}</span>
              <span className="role-code">{role.code}</span>
              <span className="role-count">待评审 {role.pendingCount} / 共 {role.reviewCount}</span>
            </button>
          </li>
        ))}
      </ul>
    );
  }, [state, handleSelect]);

  return (
    <section data-testid="review-role-browse" aria-label="按岗位浏览评审">
      <header>
        <h2>按岗位浏览评审</h2>
        <div>
          <input
            type="search"
            aria-label="搜索岗位"
            placeholder="搜索岗位名称或编码"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <button type="button" onClick={handleSearch}>
            搜索
          </button>
        </div>
      </header>
      {body}
    </section>
  );
}

export default ReviewRoleBrowse;
