import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-complaintJourney
 * 页面：客户问题与整改跟进（模块 TNET，域 page）
 * 接真 API：通过 T-D2-api-client 提供的类型化 HTTP 客户端访问后端。
 */

// ---------------------------------------------------------------------------
// 类型定义（与后端 TNET 域接口约定对齐）
// ---------------------------------------------------------------------------

export type ComplaintStatus = 'open' | 'processing' | 'rectifying' | 'closed';

export interface ComplaintItem {
  id: string;
  customerName: string;
  title: string;
  description: string;
  status: ComplaintStatus;
  severity: 'low' | 'medium' | 'high';
  createdAt: string;
  updatedAt: string;
  rectificationNote: string | null;
}

export interface ComplaintListResponse {
  items: ComplaintItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CreateComplaintInput {
  customerName: string;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high';
}

export interface UpdateRectificationInput {
  id: string;
  rectificationNote: string;
  status: ComplaintStatus;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 实现并注入） */
export interface ApiClient {
  get<T>(path: string, query?: Record<string, string | number>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
  put<T>(path: string, body?: unknown): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ErrorCode = {
  INVALID_INPUT: 'E_INVALID_INPUT',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  NETWORK: 'E_NETWORK',
  UNKNOWN: 'E_UNKNOWN',
} as const;

export type ErrorCodeValue = (typeof ErrorCode)[keyof typeof ErrorCode];

export class ComplaintJourneyError extends Error {
  readonly code: ErrorCodeValue;
  constructor(code: ErrorCodeValue, message: string) {
    super(message);
    this.name = 'ComplaintJourneyError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

export function validateCreateInput(input: CreateComplaintInput): void {
  if (!input || typeof input !== 'object') {
    throw new ComplaintJourneyError(ErrorCode.INVALID_INPUT, '请求体不能为空');
  }
  const customerName = (input.customerName ?? '').trim();
  const title = (input.title ?? '').trim();
  const description = (input.description ?? '').trim();
  if (customerName.length === 0 || customerName.length > 100) {
    throw new ComplaintJourneyError(ErrorCode.INVALID_INPUT, '客户名称长度需在 1-100 之间');
  }
  if (title.length === 0 || title.length > 200) {
    throw new ComplaintJourneyError(ErrorCode.INVALID_INPUT, '问题标题长度需在 1-200 之间');
  }
  if (description.length === 0 || description.length > 2000) {
    throw new ComplaintJourneyError(ErrorCode.INVALID_INPUT, '问题描述长度需在 1-2000 之间');
  }
  if (!['low', 'medium', 'high'].includes(input.severity)) {
    throw new ComplaintJourneyError(ErrorCode.INVALID_INPUT, '严重程度非法');
  }
}

export function validateRectificationInput(input: UpdateRectificationInput): void {
  if (!input || typeof input !== 'object') {
    throw new ComplaintJourneyError(ErrorCode.INVALID_INPUT, '请求体不能为空');
  }
  if (!input.id || input.id.trim().length === 0) {
    throw new ComplaintJourneyError(ErrorCode.INVALID_INPUT, '整改记录 ID 不能为空');
  }
  const note = (input.rectificationNote ?? '').trim();
  if (note.length === 0 || note.length > 2000) {
    throw new ComplaintJourneyError(ErrorCode.INVALID_INPUT, '整改说明长度需在 1-2000 之间');
  }
  if (!['open', 'processing', 'rectifying', 'closed'].includes(input.status)) {
    throw new ComplaintJourneyError(ErrorCode.INVALID_INPUT, '状态非法');
  }
}

// ---------------------------------------------------------------------------
// 幂等键生成（重复提交防护）
// ---------------------------------------------------------------------------

export function buildIdempotencyKey(input: CreateComplaintInput): string {
  const raw = `${input.customerName.trim()}|${input.title.trim()}|${input.severity}`;
  let hash = 0;
  for (let i = 0; i < raw.length; i += 1) {
    hash = (hash * 31 + raw.charCodeAt(i)) | 0;
  }
  return `complaint:${hash >>> 0}`;
}

// ---------------------------------------------------------------------------
// Service 层（业务编排，可独立测试）
// ---------------------------------------------------------------------------

export class ComplaintJourneyService {
  private readonly client: ApiClient;
  private readonly submittedKeys = new Set<string>();

  constructor(client: ApiClient) {
    this.client = client;
  }

  async list(page = 1, pageSize = 20): Promise<ComplaintListResponse> {
    if (!Number.isInteger(page) || page < 1) {
      throw new ComplaintJourneyError(ErrorCode.INVALID_INPUT, '页码必须为正整数');
    }
    if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
      throw new ComplaintJourneyError(ErrorCode.INVALID_INPUT, '每页条数需在 1-100 之间');
    }
    try {
      return await this.client.get<ComplaintListResponse>('/tnet/complaints', { page, pageSize });
    } catch (err) {
      throw wrapError(err);
    }
  }

  async create(input: CreateComplaintInput): Promise<ComplaintItem> {
    validateCreateInput(input);
    const key = buildIdempotencyKey(input);
    if (this.submittedKeys.has(key)) {
      throw new ComplaintJourneyError(ErrorCode.DUPLICATE_SUBMIT, '该问题已提交，请勿重复提交');
    }
    this.submittedKeys.add(key);
    try {
      return await this.client.post<ComplaintItem>('/tnet/complaints', {
        customerName: input.customerName.trim(),
        title: input.title.trim(),
        description: input.description.trim(),
        severity: input.severity,
      });
    } catch (err) {
      this.submittedKeys.delete(key);
      throw wrapError(err);
    }
  }

  async updateRectification(input: UpdateRectificationInput): Promise<ComplaintItem> {
    validateRectificationInput(input);
    try {
      return await this.client.put<ComplaintItem>(`/tnet/complaints/${encodeURIComponent(input.id)}/rectification`, {
        rectificationNote: input.rectificationNote.trim(),
        status: input.status,
      });
    } catch (err) {
      throw wrapError(err);
    }
  }
}

function wrapError(err: unknown): ComplaintJourneyError {
  if (err instanceof ComplaintJourneyError) return err;
  if (err instanceof Error) {
    return new ComplaintJourneyError(ErrorCode.NETWORK, err.message);
  }
  return new ComplaintJourneyError(ErrorCode.UNKNOWN, '未知错误');
}

// ---------------------------------------------------------------------------
// 状态展示映射
// ---------------------------------------------------------------------------

export const STATUS_LABEL: Record<ComplaintStatus, string> = {
  open: '待处理',
  processing: '处理中',
  rectifying: '整改中',
  closed: '已关闭',
};

export const SEVERITY_LABEL: Record<ComplaintItem['severity'], string> = {
  low: '低',
  medium: '中',
  high: '高',
};

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface ComplaintJourneyPageProps {
  apiClient: ApiClient;
}

export function ComplaintJourneyPage(props: ComplaintJourneyPageProps): JSX.Element {
  const service = useMemo(() => new ComplaintJourneyService(props.apiClient), [props.apiClient]);
  const [items, setItems] = useState<ComplaintItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<CreateComplaintInput>({
    customerName: '',
    title: '',
    description: '',
    severity: 'medium',
  });
  const [rectifyDraft, setRectifyDraft] = useState<Record<string, string>>({});

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await service.list(1, 20);
      setItems(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [service]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setError(null);
      try {
        await service.create(form);
        setForm({ customerName: '', title: '', description: '', severity: 'medium' });
        await refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : '提交失败');
      }
    },
    [form, refresh, service],
  );

  const handleRectify = useCallback(
    async (item: ComplaintItem) => {
      setError(null);
      const note = rectifyDraft[item.id] ?? '';
      try {
        await service.updateRectification({ id: item.id, rectificationNote: note, status: 'rectifying' });
        setRectifyDraft((prev) => ({ ...prev, [item.id]: '' }));
        await refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : '整改提交失败');
      }
    },
    [rectifyDraft, refresh, service],
  );

  return (
    <div className="complaint-journey-page" data-testid="complaint-journey-page">
      <header className="complaint-journey-header">
        <h1>客户问题与整改跟进</h1>
        <button type="button" onClick={() => void refresh()} disabled={loading}>
          {loading ? '刷新中…' : '刷新'}
        </button>
      </header>

      {error ? (
        <div className="complaint-journey-error" role="alert" data-testid="complaint-error">
          {error}
        </div>
      ) : null}

      <section className="complaint-journey-form">
        <h2>登记客户问题</h2>
        <form onSubmit={(e) => void handleSubmit(e)}>
          <label>
            客户名称
            <input
              value={form.customerName}
              onChange={(e) => setForm({ ...form, customerName: e.target.value })}
              maxLength={100}
              required
            />
          </label>
          <label>
            问题标题
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              maxLength={200}
              required
            />
          </label>
          <label>
            问题描述
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              maxLength={2000}
              required
            />
          </label>
          <label>
            严重程度
            <select
              value={form.severity}
              onChange={(e) =>
                setForm({ ...form, severity: e.target.value as CreateComplaintInput['severity'] })
              }
            >
              <option value="low">低</option>
              <option value="medium">中</option>
              <option value="high">高</option>
            </select>
          </label>
          <button type="submit">提交</button>
        </form>
      </section>

      <section className="complaint-journey-list">
        <h2>问题与整改列表</h2>
        {items.length === 0 && !loading ? <p>暂无数据</p> : null}
        <ul>
          {items.map((item) => (
            <li key={item.id} data-testid={`complaint-item-${item.id}`}>
              <div className="complaint-item-title">
                <strong>{item.title}</strong>
                <span className={`status status-${item.status}`}>{STATUS_LABEL[item.status]}</span>
                <span className={`severity severity-${item.severity}`}>{SEVERITY_LABEL[item.severity]}</span>
              </div>
              <div className="complaint-item-customer">客户：{item.customerName}</div>
              <div className="complaint-item-desc">{item.description}</div>
              {item.rectificationNote ? (
                <div className="complaint-item-rectify">整改说明：{item.rectificationNote}</div>
              ) : null}
              <div className="complaint-item-actions">
                <input
                  placeholder="填写整改说明"
                  value={rectifyDraft[item.id] ?? ''}
                  onChange={(e) => setRectifyDraft((prev) => ({ ...prev, [item.id]: e.target.value }))}
                  maxLength={2000}
                />
                <button type="button" onClick={() => void handleRectify(item)}>
                  提交整改
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default ComplaintJourneyPage;
