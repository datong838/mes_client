import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface ImprovementVerifyItem {
  id: string;
  title: string;
  owner: string;
  status: 'pending' | 'verifying' | 'verified' | 'rejected';
  submittedAt: string;
  verifiedAt: string | null;
  remark: string;
}

export interface ImprovementVerifyApi {
  list(): Promise<ImprovementVerifyItem[]>;
  verify(id: string, decision: 'verified' | 'rejected', remark: string): Promise<ImprovementVerifyItem>;
}

export type ApiErrorCode =
  | 'INVALID_ID'
  | 'INVALID_DECISION'
  | 'INVALID_REMARK'
  | 'NOT_FOUND'
  | 'ALREADY_VERIFIED'
  | 'NETWORK_ERROR';

export class ImprovementVerifyError extends Error {
  readonly code: ApiErrorCode;
  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.name = 'ImprovementVerifyError';
    this.code = code;
  }
}

const STATUS_LABEL: Record<ImprovementVerifyItem['status'], string> = {
  pending: '待验证',
  verifying: '验证中',
  verified: '已通过',
  rejected: '已驳回',
};

const STATUS_COLOR: Record<ImprovementVerifyItem['status'], string> = {
  pending: '#b26a00',
  verifying: '#1a5fb4',
  verified: '#1b7f3b',
  rejected: '#b3261e',
};

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateVerifyInput(
  id: unknown,
  decision: unknown,
  remark: unknown,
): { id: string; decision: 'verified' | 'rejected'; remark: string } {
  if (!isNonEmptyString(id)) {
    throw new ImprovementVerifyError('INVALID_ID', '改善项 ID 不能为空');
  }
  if (decision !== 'verified' && decision !== 'rejected') {
    throw new ImprovementVerifyError('INVALID_DECISION', '验证结论必须为 verified 或 rejected');
  }
  if (typeof remark !== 'string') {
    throw new ImprovementVerifyError('INVALID_REMARK', '验证备注必须为字符串');
  }
  const trimmed = remark.trim();
  if (decision === 'rejected' && trimmed.length === 0) {
    throw new ImprovementVerifyError('INVALID_REMARK', '驳回时必须填写验证备注');
  }
  if (trimmed.length > 500) {
    throw new ImprovementVerifyError('INVALID_REMARK', '验证备注不能超过 500 字');
  }
  return { id: id.trim(), decision, remark: trimmed };
}

export function createHttpImprovementVerifyApi(
  baseUrl: string,
  fetchImpl: typeof fetch = fetch,
): ImprovementVerifyApi {
  const root = baseUrl.replace(/\/+$/, '');

  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    let res: Response;
    try {
      res = await fetchImpl(`${root}${path}`, {
        ...init,
        headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      });
    } catch (err) {
      throw new ImprovementVerifyError('NETWORK_ERROR', `网络请求失败: ${String(err)}`);
    }
    if (!res.ok) {
      let code: ApiErrorCode = 'NETWORK_ERROR';
      let message = `请求失败(${res.status})`;
      try {
        const body = (await res.json()) as { code?: unknown; message?: unknown };
        if (typeof body.code === 'string') code = body.code as ApiErrorCode;
        if (typeof body.message === 'string') message = body.message;
      } catch {
        /* 非 JSON 响应，保留默认错误 */
      }
      throw new ImprovementVerifyError(code, message);
    }
    return (await res.json()) as T;
  }

  return {
    list: () => request<ImprovementVerifyItem[]>('/n/improvement-verify'),
    // 声明返回 Promise，就必须让校验失败也走 rejected promise——
    // 否则同步 throw 会绕过调用方的 .catch()，成为漏网的运行时错误。
    verify: async (id, decision, remark) => {
      const input = validateVerifyInput(id, decision, remark);
      return request<ImprovementVerifyItem>(`/n/improvement-verify/${encodeURIComponent(input.id)}/verify`, {
        method: 'POST',
        body: JSON.stringify({ decision: input.decision, remark: input.remark }),
      });
    },
  };
}

export interface ImprovementVerifyPageProps {
  api: ImprovementVerifyApi;
}

export function ImprovementVerifyPage({ api }: ImprovementVerifyPageProps): JSX.Element {
  const [items, setItems] = useState<ImprovementVerifyItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [remark, setRemark] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.list();
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const pendingCount = useMemo(
    () => items.filter((it) => it.status === 'pending' || it.status === 'verifying').length,
    [items],
  );

  const submit = useCallback(
    async (id: string, decision: 'verified' | 'rejected') => {
      setError(null);
      let input: { id: string; decision: 'verified' | 'rejected'; remark: string };
      try {
        input = validateVerifyInput(id, decision, remark);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
        return;
      }
      setSubmitting(true);
      try {
        const updated = await api.verify(input.id, input.decision, input.remark);
        setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
        setActiveId(null);
        setRemark('');
      } catch (err) {
        if (err instanceof ImprovementVerifyError && err.code === 'ALREADY_VERIFIED') {
          setError('该改善项已完成验证，请勿重复提交');
        } else {
          setError(err instanceof Error ? err.message : String(err));
        }
      } finally {
        setSubmitting(false);
      }
    },
    [api, remark],
  );

  return (
    <div className="improvement-verify-page" style={{ padding: 16, fontFamily: 'system-ui, sans-serif' }}>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0 }}>交付改善与验证</h2>
        <span style={{ color: '#555' }}>待验证 {pendingCount} 项</span>
      </header>

      {error !== null && (
        <div role="alert" style={{ marginTop: 12, padding: 8, background: '#fdecea', color: '#b3261e', borderRadius: 4 }}>
          {error}
        </div>
      )}

      {loading ? (
        <p style={{ marginTop: 16 }}>加载中…</p>
      ) : items.length === 0 ? (
        <p style={{ marginTop: 16 }}>暂无待验证的改善项</p>
      ) : (
        <table style={{ width: '100%', marginTop: 16, borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>
              <th style={{ padding: 8 }}>改善项</th>
              <th style={{ padding: 8 }}>责任人</th>
              <th style={{ padding: 8 }}>状态</th>
              <th style={{ padding: 8 }}>提交时间</th>
              <th style={{ padding: 8 }}>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => {
              const actionable = it.status === 'pending' || it.status === 'verifying';
              return (
                <tr key={it.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                  <td style={{ padding: 8 }}>{it.title}</td>
                  <td style={{ padding: 8 }}>{it.owner}</td>
                  <td style={{ padding: 8, color: STATUS_COLOR[it.status] }}>{STATUS_LABEL[it.status]}</td>
                  <td style={{ padding: 8 }}>{it.submittedAt}</td>
                  <td style={{ padding: 8 }}>
                    {actionable ? (
                      activeId === it.id ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <textarea
                            aria-label={`验证备注-${it.id}`}
                            value={remark}
                            onChange={(e) => setRemark(e.target.value)}
                            placeholder="填写验证备注（驳回必填）"
                            rows={2}
                          />
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button disabled={submitting} onClick={() => void submit(it.id, 'verified')}>
                              通过
                            </button>
                            <button disabled={submitting} onClick={() => void submit(it.id, 'rejected')}>
                              驳回
                            </button>
                            <button
                              disabled={submitting}
                              onClick={() => {
                                setActiveId(null);
                                setRemark('');
                              }}
                            >
                              取消
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setActiveId(it.id);
                            setRemark('');
                          }}
                        >
                          验证
                        </button>
                      )
                    ) : (
                      <span style={{ color: '#888' }}>{it.remark || '—'}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default ImprovementVerifyPage;
