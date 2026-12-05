import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-N-improvementJourney
 * 页面：经营风险与改进跟进（模块 TNET / 域 page）
 * 依赖：T-D2-api-client 类型化 HTTP 客户端（接真 API，不 mock）
 */

export interface ImprovementJourneyItem {
  id: string;
  title: string;
  riskLevel: 'high' | 'medium' | 'low';
  owner: string;
  status: 'open' | 'in_progress' | 'closed';
  dueDate: string;
  progress: number;
  updatedAt: string;
}

export interface ImprovementJourneyListResponse {
  items: ImprovementJourneyItem[];
  total: number;
}

export interface ImprovementJourneyApiClient {
  get<T>(path: string, init?: { query?: Record<string, string | number | undefined> }): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export type ImprovementJourneyErrorCode =
  | 'INVALID_FILTER'
  | 'INVALID_PAYLOAD'
  | 'DUPLICATE_SUBMIT'
  | 'NETWORK_ERROR';

export class ImprovementJourneyError extends Error {
  readonly code: ImprovementJourneyErrorCode;
  constructor(code: ImprovementJourneyErrorCode, message: string) {
    super(message);
    this.name = 'ImprovementJourneyError';
    this.code = code;
  }
}

export interface ImprovementJourneyFilter {
  keyword: string;
  riskLevel: 'all' | 'high' | 'medium' | 'low';
  status: 'all' | 'open' | 'in_progress' | 'closed';
}

export const DEFAULT_FILTER: ImprovementJourneyFilter = {
  keyword: '',
  riskLevel: 'all',
  status: 'all',
};

const RISK_LEVELS: ReadonlyArray<ImprovementJourneyFilter['riskLevel']> = [
  'all',
  'high',
  'medium',
  'low',
];
const STATUSES: ReadonlyArray<ImprovementJourneyFilter['status']> = [
  'all',
  'open',
  'in_progress',
  'closed',
];

/** 输入校验：过滤条件非法时抛出 INVALID_FILTER */
export function validateFilter(input: unknown): ImprovementJourneyFilter {
  if (typeof input !== 'object' || input === null) {
    throw new ImprovementJourneyError('INVALID_FILTER', '过滤条件必须是对象');
  }
  const raw = input as Record<string, unknown>;
  const keyword = raw.keyword === undefined ? '' : raw.keyword;
  if (typeof keyword !== 'string' || keyword.length > 100) {
    throw new ImprovementJourneyError('INVALID_FILTER', 'keyword 必须为不超过 100 字符的字符串');
  }
  const riskLevel = raw.riskLevel === undefined ? 'all' : raw.riskLevel;
  if (typeof riskLevel !== 'string' || !RISK_LEVELS.includes(riskLevel as ImprovementJourneyFilter['riskLevel'])) {
    throw new ImprovementJourneyError('INVALID_FILTER', 'riskLevel 取值非法');
  }
  const status = raw.status === undefined ? 'all' : raw.status;
  if (typeof status !== 'string' || !STATUSES.includes(status as ImprovementJourneyFilter['status'])) {
    throw new ImprovementJourneyError('INVALID_FILTER', 'status 取值非法');
  }
  return {
    keyword: keyword.trim(),
    riskLevel: riskLevel as ImprovementJourneyFilter['riskLevel'],
    status: status as ImprovementJourneyFilter['status'],
  };
}

/** 输入校验：跟进提交载荷 */
export function validateFollowUpPayload(input: unknown): { itemId: string; note: string } {
  if (typeof input !== 'object' || input === null) {
    throw new ImprovementJourneyError('INVALID_PAYLOAD', '提交内容必须是对象');
  }
  const raw = input as Record<string, unknown>;
  if (typeof raw.itemId !== 'string' || raw.itemId.trim().length === 0) {
    throw new ImprovementJourneyError('INVALID_PAYLOAD', 'itemId 不能为空');
  }
  if (typeof raw.note !== 'string' || raw.note.trim().length === 0 || raw.note.length > 500) {
    throw new ImprovementJourneyError('INVALID_PAYLOAD', 'note 必须为 1-500 字符');
  }
  return { itemId: raw.itemId.trim(), note: raw.note.trim() };
}

/** 幂等键：同一 itemId + note 在窗口内视为重复提交 */
export function buildIdempotencyKey(itemId: string, note: string): string {
  return `${itemId}::${note}`;
}

export interface ImprovementJourneyService {
  list(filter: ImprovementJourneyFilter): Promise<ImprovementJourneyListResponse>;
  submitFollowUp(payload: { itemId: string; note: string }): Promise<{ ok: true; id: string }>;
}

export function createImprovementJourneyService(
  client: ImprovementJourneyApiClient,
): ImprovementJourneyService {
  return {
    async list(filter) {
      const safe = validateFilter(filter);
      const query: Record<string, string | number | undefined> = {};
      if (safe.keyword) query.keyword = safe.keyword;
      if (safe.riskLevel !== 'all') query.riskLevel = safe.riskLevel;
      if (safe.status !== 'all') query.status = safe.status;
      try {
        const res = await client.get<ImprovementJourneyListResponse>(
          '/api/tnet/page/improvement-journey',
          { query },
        );
        if (!res || !Array.isArray(res.items)) {
          throw new ImprovementJourneyError('NETWORK_ERROR', '接口返回结构非法');
        }
        return res;
      } catch (err) {
        if (err instanceof ImprovementJourneyError) throw err;
        throw new ImprovementJourneyError(
          'NETWORK_ERROR',
          err instanceof Error ? err.message : '网络请求失败',
        );
      }
    },
    async submitFollowUp(payload) {
      const safe = validateFollowUpPayload(payload);
      try {
        return await client.post<{ ok: true; id: string }>(
          '/api/tnet/page/improvement-journey/follow-up',
          { ...safe, idempotencyKey: buildIdempotencyKey(safe.itemId, safe.note) },
        );
      } catch (err) {
        if (err instanceof ImprovementJourneyError) throw err;
        throw new ImprovementJourneyError(
          'NETWORK_ERROR',
          err instanceof Error ? err.message : '网络请求失败',
        );
      }
    },
  };
}

export interface ImprovementJourneyPageProps {
  client: ImprovementJourneyApiClient;
}

const RISK_LABEL: Record<ImprovementJourneyItem['riskLevel'], string> = {
  high: '高风险',
  medium: '中风险',
  low: '低风险',
};

const STATUS_LABEL: Record<ImprovementJourneyItem['status'], string> = {
  open: '待处理',
  in_progress: '跟进中',
  closed: '已关闭',
};

export function ImprovementJourneyPage(props: ImprovementJourneyPageProps): JSX.Element {
  const service = useMemo(() => createImprovementJourneyService(props.client), [props.client]);
  const [filter, setFilter] = useState<ImprovementJourneyFilter>(DEFAULT_FILTER);
  const [items, setItems] = useState<ImprovementJourneyItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string>('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submittedKeys, setSubmittedKeys] = useState<Record<string, true>>({});
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await service.list(filter);
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [service, filter]);

  useEffect(() => {
    void load();
  }, [load]);

  const onKeywordChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setFilter((prev) => ({ ...prev, keyword: e.target.value }));
  }, []);

  const onRiskChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    setFilter((prev) => ({
      ...prev,
      riskLevel: e.target.value as ImprovementJourneyFilter['riskLevel'],
    }));
  }, []);

  const onStatusChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    setFilter((prev) => ({
      ...prev,
      status: e.target.value as ImprovementJourneyFilter['status'],
    }));
  }, []);

  const onSubmitFollowUp = useCallback(async () => {
    if (!activeId) {
      setToast('请先选择一条改进事项');
      return;
    }
    let payload: { itemId: string; note: string };
    try {
      payload = validateFollowUpPayload({ itemId: activeId, note });
    } catch (err) {
      setToast(err instanceof Error ? err.message : '提交内容非法');
      return;
    }
    const key = buildIdempotencyKey(payload.itemId, payload.note);
    if (submittedKeys[key]) {
      setToast('该跟进内容已提交，请勿重复提交');
      return;
    }
    setSubmitting(true);
    try {
      await service.submitFollowUp(payload);
      setSubmittedKeys((prev) => ({ ...prev, [key]: true }));
      setNote('');
      setToast('跟进已提交');
      await load();
    } catch (err) {
      setToast(err instanceof Error ? err.message : '提交失败');
    } finally {
      setSubmitting(false);
    }
  }, [activeId, note, submittedKeys, service, load]);

  return (
    <div className="tnet-improvement-journey" data-testid="improvement-journey-page">
      <header className="tnet-improvement-journey__header">
        <h1>经营风险与改进跟进</h1>
        <p className="tnet-improvement-journey__subtitle">
          跟踪经营风险事项与改进闭环，共 {total} 条
        </p>
      </header>

      <section className="tnet-improvement-journey__filters" aria-label="筛选">
        <input
          type="search"
          aria-label="关键词"
          placeholder="搜索标题 / 负责人"
          value={filter.keyword}
          onChange={onKeywordChange}
        />
        <select aria-label="风险等级" value={filter.riskLevel} onChange={onRiskChange}>
          <option value="all">全部风险</option>
          <option value="high">高风险</option>
          <option value="medium">中风险</option>
          <option value="low">低风险</option>
        </select>
        <select aria-label="状态" value={filter.status} onChange={onStatusChange}>
          <option value="all">全部状态</option>
          <option value="open">待处理</option>
          <option value="in_progress">跟进中</option>
          <option value="closed">已关闭</option>
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </section>

      {error ? (
        <div role="alert" className="tnet-improvement-journey__error">
          {error}
        </div>
      ) : null}

      <table className="tnet-improvement-journey__table">
        <thead>
          <tr>
            <th>事项</th>
            <th>风险等级</th>
            <th>负责人</th>
            <th>状态</th>
            <th>截止日期</th>
            <th>进度</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && !loading ? (
            <tr>
              <td colSpan={7}>暂无改进事项</td>
            </tr>
          ) : (
            items.map((item) => (
              <tr
                key={item.id}
                data-testid={`row-${item.id}`}
                className={activeId === item.id ? 'is-active' : undefined}
              >
                <td>{item.title}</td>
                <td>{RISK_LABEL[item.riskLevel]}</td>
                <td>{item.owner}</td>
                <td>{STATUS_LABEL[item.status]}</td>
                <td>{item.dueDate}</td>
                <td>{Number.isFinite(item.progress) ? `${Math.max(0, Math.min(100, item.progress))}%` : '—'}</td>
                <td>
                  <button type="button" onClick={() => setActiveId(item.id)}>
                    选择跟进
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <section className="tnet-improvement-journey__follow-up" aria-label="跟进提交">
        <h2>改进跟进</h2>
        <p>当前事项：{activeId ?? '未选择'}</p>
        <textarea
          aria-label="跟进说明"
          placeholder="填写改进跟进说明（1-500 字）"
          value={note}
          maxLength={500}
          onChange={(e) => setNote(e.target.value)}
        />
        <button type="button" onClick={() => void onSubmitFollowUp()} disabled={submitting}>
          {submitting ? '提交中…' : '提交跟进'}
        </button>
        {toast ? <div role="status">{toast}</div> : null}
      </section>
    </div>
  );
}

export default ImprovementJourneyPage;
