import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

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

/** 派生风险行（source=derived）：由订单行逾期未发推导，不是人工建的草稿 */
export interface RiskRow extends DeliveryRiskDraft {
  delayDays: number;
  source: 'derived' | 'draft';
  orderedQty?: number;
  shippedQty?: number;
  remainQty?: number;
  lineCount?: number;
  productCount?: number;
}

export interface ListDraftsResponse {
  items: RiskRow[];
  total: number;
  page?: number;
  pageSize?: number;
  asOf?: string;
  byLevel?: { high: number; medium: number; low: number };
  dirtyDates?: number;
  note?: string;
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
  listDrafts(shipmentId?: string, page?: number, pageSize?: number): Promise<ListDraftsResponse>;
  createDraft(input: CreateDraftInput): Promise<DeliveryRiskDraft>;
}

export function createDeliveryRiskDraftService(http: HttpClient): DeliveryRiskDraftService {
  const BASE = '/api/tnet/delivery/risk-drafts';

  return {
    async listDrafts(shipmentId?: string, page = 1, pageSize = 20): Promise<ListDraftsResponse> {
      try {
        const res = await http.get<ListDraftsResponse>(BASE, { shipmentId, page, pageSize });
        return {
          items: res.items ?? [],
          total: res.total ?? (res.items?.length ?? 0),
          page: res.page ?? page,
          pageSize: res.pageSize ?? pageSize,
          asOf: res.asOf,
          byLevel: res.byLevel,
          dirtyDates: res.dirtyDates,
          note: res.note,
        };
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

/** 默认 HTTP：baseUrl 必须为空串（path 自带 /api/tnet，再拼一次会变 /api/api） */
export function createDefaultHttp(baseUrl = ''): HttpClient {
  const join = (path: string, query?: Record<string, string | number | undefined>): string => {
    const entries = query ? Object.entries(query).filter(([, v]) => v !== undefined && v !== '') : [];
    const qs = entries.length
      ? `?${entries.map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&')}`
      : '';
    return `${baseUrl.replace(/\/$/, '')}${path}${qs}`;
  };
  const toErr = (status: number): never => {
    throw new Error(`HTTP ${status}`);
  };
  return {
    async get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T> {
      const res = await fetch(join(path, query), { headers: { Accept: 'application/json' } });
      if (!res.ok) toErr(res.status);
      return (await res.json()) as T;
    },
    async post<T>(path: string, body: unknown): Promise<T> {
      const res = await fetch(join(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) toErr(res.status);
      return (await res.json()) as T;
    },
  };
}

export interface DeliveryRiskDraftPageProps {
  http?: HttpClient;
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

const PAGE_SIZE = 20;

/**
 * 交付风险池 + 人工补录草稿
 *
 * 页面位置：订单交付链的**风险视图**。上游是订单行（交期 jhsj、订货 dhsl、实发 sjfhsl），
 * 这页把「交期已过但没发完」的订单按逾期天数排出来，回答"该先催哪一单"。
 *
 * 口径（服务端算好，页面只展示，不改口径）：
 *   · 派生态 = 订单行 jhsj < asOf 且 sjfhsl < dhsl；等级由逾期天数推导（≥30 高 / 7-29 中 / <7 低）
 *   · 脏日期（<2000 或 >2030）剔除并单独计数，不让"逾期 0 条"看起来像好事
 *   · 人工补录的草稿（新 kind deliveryRiskDraft）排在派生段前面，当前库 0 条
 */
export function DeliveryRiskDraftPage(props: DeliveryRiskDraftPageProps): JSX.Element {
  const { initialShipmentId } = props;
  const http = useMemo<HttpClient>(() => props.http ?? createDefaultHttp(''), [props.http]);
  const service = useMemo(() => createDeliveryRiskDraftService(http), [http]);

  const [rows, setRows] = useState<RiskRow[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [byLevel, setByLevel] = useState<{ high: number; medium: number; low: number } | null>(null);
  const [asOf, setAsOf] = useState<string>('');
  const [dirtyDates, setDirtyDates] = useState<number>(0);
  const [note, setNote] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [queryNo, setQueryNo] = useState<string>(initialShipmentId ?? '');
  const [appliedNo, setAppliedNo] = useState<string>(initialShipmentId ?? '');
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

  const refresh = useCallback(
    async (targetPage: number, shipmentId: string): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const res = await service.listDrafts(shipmentId || undefined, targetPage, PAGE_SIZE);
        setRows(res.items);
        setTotal(res.total);
        setByLevel(res.byLevel ?? null);
        setAsOf(res.asOf ?? '');
        setDirtyDates(res.dirtyDates ?? 0);
        setNote(res.note ?? '');
      } catch (err) {
        setError(normalizeError(err));
        setRows([]);
        setTotal(0);
      } finally {
        setLoading(false);
      }
    },
    [service],
  );

  useEffect(() => {
    void refresh(page, appliedNo);
  }, [refresh, page, appliedNo]);

  const onSearch = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    setPage(1);
    setAppliedNo(queryNo.trim());
  };

  const onSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setError(null);
      const fp = draftFingerprint(form);
      if (fingerprints[fp]) return; // 幂等：同内容重复提交不再建
      setSubmitting(true);
      try {
        const created = await service.createDraft(form);
        setFingerprints((prev) => ({ ...prev, [fp]: created.id }));
        setForm((prev) => ({ ...prev, title: '', description: '' }));
        setPage(1);
        await refresh(1, appliedNo);
      } catch (err) {
        setError(normalizeError(err));
      } finally {
        setSubmitting(false);
      }
    },
    [form, fingerprints, service, refresh, appliedNo],
  );

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const remainTotal = rows.reduce((s, r) => s + (r.remainQty ?? 0), 0);

  return (
    <div data-testid="delivery-risk-draft-page">
      <ProtoPage
        eyebrow="SO-05 / 交付风险池"
        title="交付风险池"
        hint={
          <>
            交期已过但没发完的订单，按逾期天数排队。派生态由订单行（交期 / 订货 / 实发）直接算出，
            不需要人工登记{asOf ? `。数据基准日 ${asOf}` : ''}。
          </>
        }
        tabs={[
          { label: '交付风险（本步骤）', path: '/order/delivery-risk', current: true },
          { label: '订单交付结果', path: '/order/outcome' },
          { label: '订单旅程', path: '/more/order-journey' },
          { label: '发货台账', path: '/delivery/shipping' },
        ]}
        stepLabel={{ title: '订单链', note: '报价 → 订单 → 排产 → 生产 → 交付' }}
        steps={[
          { title: '报价确认', owner: '销售', state: 'done' },
          { title: '订单成立', owner: '销售 / 跟单', state: 'done' },
          { title: '分批排产', owner: '计划', state: 'done' },
          { title: '生产交付', owner: '车间 / 发运', state: 'current' },
          { title: '结算收尾', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '逾期未发完', value: `${total} 单`, tone: 'amber' },
              { label: '高（≥30 天）', value: byLevel?.high ?? 0, tone: 'amber' },
              { label: '中（7–29 天）', value: byLevel?.medium ?? 0 },
              { label: '低（<7 天）', value: byLevel?.low ?? 0, tone: 'green' },
              ...(dirtyDates > 0 ? [{ label: '脏日期剔除', value: `${dirtyDates} 行` }] : []),
            ]}
          />
        }
      >

      <form className="toolbar" onSubmit={onSearch}>
        <label htmlFor="risk-no">订单号</label>
        <input
          id="risk-no"
          value={queryNo}
          onChange={(e) => setQueryNo(e.target.value)}
          placeholder="留空看全部"
          autoComplete="off"
        />
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
        {appliedNo && (
          <button
            type="button"
            className="ghost"
            onClick={() => {
              setQueryNo('');
              setAppliedNo('');
              setPage(1);
            }}
          >
            清除筛选
          </button>
        )}
        <span className="subtle">本页未发合计 {remainTotal.toFixed(2)}</span>
      </form>

      {error && (
        <div className="notice" role="alert" data-testid="error-banner">
          [{error.code}] {error.message}
        </div>
      )}

      <ProtoSection
        title={`风险清单${appliedNo ? ` · 订单 ${appliedNo}` : ''}`}
        meta={`${total} 单`}
        lead="按逾期天数排队。未发量 = 订货量 − 已发量；高（≥30 天）先救，中低按顺序跟进。这是派生态，不是人工登记的风险。"
      >
        <div className="table-scroll">
        <table data-testid="draft-list">
          <thead>
            <tr>
              <th>订单号</th>
              <th>风险标题</th>
              <th>等级</th>
              <th className="number">逾期天数</th>
              <th>交期</th>
              <th className="number">订货量</th>
              <th className="number">已发量</th>
              <th className="number">未发量</th>
              <th>来源</th>
            </tr>
          </thead>
          <tbody>
            {rows.length > 0 ? (
              rows.map((r) => (
                <tr key={r.id} data-testid={`draft-row-${r.id}`}>
                  <td>{r.shipmentId}</td>
                  <td>{r.title}</td>
                  <td>
                    <span className={r.riskLevel === 'high' ? 'badge' : 'badge success'}>
                      <i className="dot" />
                      {RISK_LABEL[r.riskLevel] ?? r.riskLevel}
                    </span>
                  </td>
                  <td className="number">{r.delayDays}</td>
                  <td>{r.dueDate || '—'}</td>
                  <td className="number">{r.orderedQty === undefined ? '—' : r.orderedQty.toFixed(2)}</td>
                  <td className="number">{r.shippedQty === undefined ? '—' : r.shippedQty.toFixed(2)}</td>
                  <td className="number">{r.remainQty === undefined ? '—' : r.remainQty.toFixed(2)}</td>
                  <td>{r.source === 'draft' ? '人工补录' : '派生'}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={9} className="subtle">
                  {loading ? '正在读取…' : '没有逾期未发的订单'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        </div>

        <div className="pager" role="group" aria-label="风险分页">
          <button type="button" className="pager-step" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            上一页
          </button>
          <span className="pager-page">
            第 {page} / {totalPages} 页
          </span>
          <button
            type="button"
            className="pager-step"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            下一页
          </button>
          <span className="pager-meta">
            共 {total} 单 · 每页 {PAGE_SIZE} 单
          </span>
        </div>
        {note && <p className="subtle">{note}</p>}
      </ProtoSection>

      <ProtoSection
        title="人工补录风险"
        bleed={false}
        lead="派生逻辑覆盖不到的风险（例如客户口头投诉、运输异常）可以在这里登记一条跟进草稿，提交后进入上面的清单。补录是补充，不是替代派生——派生能算出来的，别手工登记。"
      >
        <form onSubmit={(e) => void onSubmit(e)} data-testid="draft-form">
          <div className="toolbar">
            <label htmlFor="d-shipment">订单号</label>
            <input
              id="d-shipment"
              name="shipmentId"
              value={form.shipmentId}
              onChange={(e) => setForm({ ...form, shipmentId: e.target.value })}
              required
            />
            <label htmlFor="d-title">标题</label>
            <input
              id="d-title"
              name="title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
            <label htmlFor="d-level">等级</label>
            <select
              id="d-level"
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
          </div>
          <div className="toolbar">
            <label htmlFor="d-owner">负责人</label>
            <input
              id="d-owner"
              name="owner"
              value={form.owner}
              onChange={(e) => setForm({ ...form, owner: e.target.value })}
              required
            />
            <label htmlFor="d-due">截止日期</label>
            <input
              id="d-due"
              name="dueDate"
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              required
            />
            <label htmlFor="d-desc">描述</label>
            <input
              id="d-desc"
              name="description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <button type="submit" disabled={submitting} data-testid="submit-draft">
              {submitting ? '提交中…' : '保存草稿'}
            </button>
          </div>
        </form>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default DeliveryRiskDraftPage;
