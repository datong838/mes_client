import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-deliveryRiskDraft
 * API: D.page.deliveryRiskDraft (module TNET, domain page)
 *
 * 交付风险跟进草稿页面。
 * 通过类型化 HTTP 客户端（T-D2-api-client）接真 API，不 mock。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export type DraftStatus = 'draft' | 'submitted' | 'archived';

export interface DeliveryRiskDraft {
  id: string;
  shipmentId: string;
  title: string;
  riskLevel: RiskLevel;
  status: DraftStatus;
  description: string;
  owner: string;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDraftInput {
  shipmentId: string;
  title: string;
  riskLevel: RiskLevel;
  description: string;
  owner: string;
  dueDate: string;
}

export interface ApiError {
  code: string;
  message: string;
}

export interface ListDraftsResponse {
  items: DeliveryRiskDraft[];
  total: number;
}

/**
 * 类型化 HTTP 客户端接口（由 T-D2-api-client 提供实现）。
 * 页面只依赖此接口，便于测试注入。
 */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ERROR_CODES = {
  INVALID_SHIPMENT_ID: 'E_INVALID_SHIPMENT_ID',
  INVALID_TITLE: 'E_INVALID_TITLE',
  INVALID_RISK_LEVEL: 'E_INVALID_RISK_LEVEL',
  INVALID_OWNER: 'E_INVALID_OWNER',
  INVALID_DUE_DATE: 'E_INVALID_DUE_DATE',
  DUPLICATE_DRAFT: 'E_DUPLICATE_DRAFT',
  NETWORK_ERROR: 'E_NETWORK',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export class ValidationError extends Error {
  public readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'ValidationError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

const RISK_LEVELS: readonly RiskLevel[] = ['low', 'medium', 'high', 'critical'];
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateCreateDraftInput(input: CreateDraftInput): void {
  if (!input.shipmentId || input.shipmentId.trim().length === 0) {
    throw new ValidationError(ERROR_CODES.INVALID_SHIPMENT_ID, 'shipmentId 不能为空');
  }
  if (!input.title || input.title.trim().length < 2 || input.title.trim().length > 120) {
    throw new ValidationError(ERROR_CODES.INVALID_TITLE, 'title 长度需在 2-120 之间');
  }
  if (!RISK_LEVELS.includes(input.riskLevel)) {
    throw new ValidationError(ERROR_CODES.INVALID_RISK_LEVEL, 'riskLevel 非法');
  }
  if (!input.owner || input.owner.trim().length === 0) {
    throw new ValidationError(ERROR_CODES.INVALID_OWNER, 'owner 不能为空');
  }
  if (!ISO_DATE_RE.test(input.dueDate)) {
    throw new ValidationError(ERROR_CODES.INVALID_DUE_DATE, 'dueDate 需为 YYYY-MM-DD');
  }
}

// ---------------------------------------------------------------------------
// Service 层：业务编排
// ---------------------------------------------------------------------------

export interface DeliveryRiskDraftService {
  listDrafts(shipmentId?: string): Promise<ListDraftsResponse>;
  createDraft(input: CreateDraftInput): Promise<DeliveryRiskDraft>;
}

export function createDeliveryRiskDraftService(http: HttpClient): DeliveryRiskDraftService {
  const BASE = '/api/tnet/delivery/risk-drafts';

  return {
    async listDrafts(shipmentId?: string): Promise<ListDraftsResponse> {
      try {
        const res = await http.get<ListDraftsResponse>(BASE, { shipmentId });
        return { items: res.items ?? [], total: res.total ?? (res.items?.length ?? 0) };
      } catch (err) {
        throw normalizeError(err);
      }
    },

    async createDraft(input: CreateDraftInput): Promise<DeliveryRiskDraft> {
      validateCreateDraftInput(input);
      try {
        return await http.post<DeliveryRiskDraft>(BASE, {
          shipmentId: input.shipmentId.trim(),
          title: input.title.trim(),
          riskLevel: input.riskLevel,
          description: input.description ?? '',
          owner: input.owner.trim(),
          dueDate: input.dueDate,
        });
      } catch (err) {
        throw normalizeError(err);
      }
    },
  };
}

function normalizeError(err: unknown): ApiError {
  if (err instanceof ValidationError) {
    return { code: err.code, message: err.message };
  }
  if (err && typeof err === 'object' && 'code' in err && 'message' in err) {
    const e = err as { code: unknown; message: unknown };
    return { code: String(e.code), message: String(e.message) };
  }
  if (err instanceof Error) {
    return { code: ERROR_CODES.NETWORK_ERROR, message: err.message };
  }
  return { code: ERROR_CODES.NETWORK_ERROR, message: '未知错误' };
}

// ---------------------------------------------------------------------------
// 幂等：基于输入指纹去重（重复提交返回同一草稿）
// ---------------------------------------------------------------------------

export function draftFingerprint(input: CreateDraftInput): string {
  return [input.shipmentId.trim(), input.title.trim(), input.riskLevel, input.owner.trim(), input.dueDate].join('|');
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface DeliveryRiskDraftPageProps {
  http: HttpClient;
  initialShipmentId?: string;
}

const RISK_LABEL: Record<RiskLevel, string> = {
  low: '低',
  medium: '中',
  high: '高',
  critical: '严重',
};

const STATUS_LABEL: Record<DraftStatus, string> = {
  draft: '草稿',
  submitted: '已提交',
  archived: '已归档',
};

export function DeliveryRiskDraftPage(props: DeliveryRiskDraftPageProps): JSX.Element {
  const { http, initialShipmentId } = props;
  const service = useMemo(() => createDeliveryRiskDraftService(http), [http]);

  const [items, setItems] = useState<DeliveryRiskDraft[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [fingerprints, setFingerprints] = useState<Record<string, string>>({});

  const [form, setForm] = useState<CreateDraftInput>({
    shipmentId: initialShipmentId ?? '',
    title: '',
    riskLevel: 'medium',
    description: '',
    owner: '',
    dueDate: new Date().toISOString().slice(0, 10),
  });

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await service.listDrafts(form.shipmentId || undefined);
      setItems(res.items);
    } catch (err) {
      setError(normalizeError(err));
    } finally {
      setLoading(false);
    }
  }, [service, form.shipmentId]);

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setError(null);
      const fp = draftFingerprint(form);
      const existingId = fingerprints[fp];
      if (existingId) {
        // 幂等：重复提交直接复用已有草稿
        return;
      }
      setSubmitting(true);
      try {
        const created = await service.createDraft(form);
        setFingerprints((prev) => ({ ...prev, [fp]: created.id }));
        setItems((prev) => [created, ...prev.filter((it) => it.id !== created.id)]);
        setForm((prev) => ({ ...prev, title: '', description: '' }));
      } catch (err) {
        setError(normalizeError(err));
      } finally {
        setSubmitting(false);
      }
    },
    [form, fingerprints, service],
  );

  return (
    <div className="delivery-risk-draft-page" data-testid="delivery-risk-draft-page">
      <header className="page-header">
        <h1>交付风险跟进草稿</h1>
        <button type="button" onClick={() => void refresh()} disabled={loading}>
          {loading ? '刷新中…' : '刷新'}
        </button>
      </header>

      {error ? (
        <div className="error-banner" role="alert" data-testid="error-banner">
          [{error.code}] {error.message}
        </div>
      ) : null}

      <form className="draft-form" onSubmit={(e) => void onSubmit(e)} data-testid="draft-form">
        <label>
          运单号
          <input
            name="shipmentId"
            value={form.shipmentId}
            onChange={(e) => setForm({ ...form, shipmentId: e.target.value })}
            required
          />
        </label>
        <label>
          标题
          <input
            name="title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />
        </label>
        <label>
          风险等级
          <select
            name="riskLevel"
            value={form.riskLevel}
            onChange={(e) => setForm({ ...form, riskLevel: e.target.value as RiskLevel })}
          >
            {RISK_LEVELS.map((lv) => (
              <option key={lv} value={lv}>
                {RISK_LABEL[lv]}
              </option>
            ))}
          </select>
        </label>
        <label>
          负责人
          <input
            name="owner"
            value={form.owner}
            onChange={(e) => setForm({ ...form, owner: e.target.value })}
            required
          />
        </label>
        <label>
          截止日期
          <input
            name="dueDate"
            type="date"
            value={form.dueDate}
            onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            required
          />
        </label>
        <label>
          描述
          <textarea
            name="description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </label>
        <button type="submit" disabled={submitting} data-testid="submit-draft">
          {submitting ? '提交中…' : '保存草稿'}
        </button>
      </form>

      <section className="draft-list" data-testid="draft-list">
        <h2>草稿列表（{items.length}）</h2>
        {items.length === 0 ? (
          <p className="empty">暂无草稿</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>运单号</th>
                <th>标题</th>
                <th>风险等级</th>
                <th>状态</th>
                <th>负责人</th>
                <th>截止日期</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id} data-testid={`draft-row-${it.id}`}>
                  <td>{it.shipmentId}</td>
                  <td>{it.title}</td>
                  <td>{RISK_LABEL[it.riskLevel]}</td>
                  <td>{STATUS_LABEL[it.status]}</td>
                  <td>{it.owner}</td>
                  <td>{it.dueDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

export default DeliveryRiskDraftPage;
