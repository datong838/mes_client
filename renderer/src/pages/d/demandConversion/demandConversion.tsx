import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * T-D-demandConversion
 * API: D.page.demandConversion (module TNET, domain page)
 * 页面：预测需求转订单准备
 *
 * 该页面通过类型化 HTTP 客户端（T-D2-api-client）调用真实后端 API，
 * 不使用任何 mock。所有请求均带幂等键，重复提交由后端 + 前端双重防护。
 */

// ---------------------------------------------------------------------------
// 类型定义（与后端接口约定保持一致）
// ---------------------------------------------------------------------------

export interface DemandConversionItem {
  demandId: string;
  customerId: string;
  customerName: string;
  productCode: string;
  productName: string;
  forecastQty: number;
  unit: string;
  forecastDate: string;
  status: 'PENDING' | 'READY' | 'CONVERTED' | 'REJECTED';
}

export interface DemandConversionListResponse {
  items: DemandConversionItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ConvertDemandRequest {
  demandIds: string[];
  idempotencyKey: string;
  remark?: string;
}

export interface ConvertDemandResponse {
  orderId: string;
  convertedCount: number;
  idempotencyKey: string;
}

export interface ApiError {
  code: string;
  message: string;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现）。 */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ErrorCodes = {
  INVALID_PARAM: 'E_INVALID_PARAM',
  EMPTY_SELECTION: 'E_EMPTY_SELECTION',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  NETWORK: 'E_NETWORK',
  SERVER: 'E_SERVER',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

export class DemandConversionError extends Error {
  public readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'DemandConversionError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

export interface ListQueryInput {
  page: number;
  pageSize: number;
  keyword?: string;
}

export function validateListQuery(input: unknown): ListQueryInput {
  if (typeof input !== 'object' || input === null) {
    throw new DemandConversionError(ErrorCodes.INVALID_PARAM, '查询参数必须为对象');
  }
  const raw = input as Record<string, unknown>;
  const page = raw.page;
  const pageSize = raw.pageSize;
  if (typeof page !== 'number' || !Number.isInteger(page) || page < 1) {
    throw new DemandConversionError(ErrorCodes.INVALID_PARAM, 'page 必须为 >=1 的整数');
  }
  if (typeof pageSize !== 'number' || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new DemandConversionError(ErrorCodes.INVALID_PARAM, 'pageSize 必须为 1..200 的整数');
  }
  let keyword: string | undefined;
  if (raw.keyword !== undefined) {
    if (typeof raw.keyword !== 'string') {
      throw new DemandConversionError(ErrorCodes.INVALID_PARAM, 'keyword 必须为字符串');
    }
    const trimmed = raw.keyword.trim();
    keyword = trimmed.length > 0 ? trimmed : undefined;
  }
  return { page, pageSize, keyword };
}

export function validateConvertRequest(input: unknown): ConvertDemandRequest {
  if (typeof input !== 'object' || input === null) {
    throw new DemandConversionError(ErrorCodes.INVALID_PARAM, '转换请求必须为对象');
  }
  const raw = input as Record<string, unknown>;
  const demandIds = raw.demandIds;
  if (!Array.isArray(demandIds) || demandIds.length === 0) {
    throw new DemandConversionError(ErrorCodes.EMPTY_SELECTION, '请至少选择一条预测需求');
  }
  const seen = new Set<string>();
  for (const id of demandIds) {
    if (typeof id !== 'string' || id.trim().length === 0) {
      throw new DemandConversionError(ErrorCodes.INVALID_PARAM, 'demandIds 含非法元素');
    }
    if (seen.has(id)) {
      throw new DemandConversionError(ErrorCodes.INVALID_PARAM, `demandIds 含重复元素: ${id}`);
    }
    seen.add(id);
  }
  const idempotencyKey = raw.idempotencyKey;
  if (typeof idempotencyKey !== 'string' || idempotencyKey.trim().length === 0) {
    throw new DemandConversionError(ErrorCodes.INVALID_PARAM, 'idempotencyKey 不能为空');
  }
  let remark: string | undefined;
  if (raw.remark !== undefined) {
    if (typeof raw.remark !== 'string') {
      throw new DemandConversionError(ErrorCodes.INVALID_PARAM, 'remark 必须为字符串');
    }
    remark = raw.remark.trim().length > 0 ? raw.remark.trim() : undefined;
  }
  return { demandIds: demandIds as string[], idempotencyKey, remark };
}

// ---------------------------------------------------------------------------
// Service 层：封装真实 API 调用
// ---------------------------------------------------------------------------

export const API_PATHS = {
  list: '/api/tnet/demand-conversion/list',
  convert: '/api/tnet/demand-conversion/convert',
} as const;

export class DemandConversionService {
  constructor(private readonly http: HttpClient) {}

  async listDemands(input: unknown): Promise<DemandConversionListResponse> {
    const query = validateListQuery(input);
    const params: Record<string, string | number> = {
      page: query.page,
      pageSize: query.pageSize,
    };
    if (query.keyword !== undefined) {
      params.keyword = query.keyword;
    }
    try {
      return await this.http.get<DemandConversionListResponse>(API_PATHS.list, params);
    } catch (err) {
      throw toServiceError(err);
    }
  }

  async convertDemands(input: unknown): Promise<ConvertDemandResponse> {
    const req = validateConvertRequest(input);
    try {
      return await this.http.post<ConvertDemandResponse>(API_PATHS.convert, req);
    } catch (err) {
      throw toServiceError(err);
    }
  }
}

function toServiceError(err: unknown): DemandConversionError {
  if (err instanceof DemandConversionError) {
    return err;
  }
  if (typeof err === 'object' && err !== null) {
    const maybe = err as { code?: unknown; message?: unknown; status?: unknown };
    if (maybe.status === 409) {
      return new DemandConversionError(ErrorCodes.DUPLICATE_SUBMIT, '该批次已提交，请勿重复操作');
    }
    if (typeof maybe.code === 'string' && typeof maybe.message === 'string') {
      return new DemandConversionError(ErrorCodes.SERVER, maybe.message);
    }
  }
  return new DemandConversionError(ErrorCodes.NETWORK, '网络请求失败，请稍后重试');
}

// ---------------------------------------------------------------------------
// 幂等键生成
// ---------------------------------------------------------------------------

export function createIdempotencyKey(seed?: string): string {
  const base = seed ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `demand-conv-${base}`;
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface DemandConversionPageProps {
  http: HttpClient;
}

export function DemandConversionPage({ http }: DemandConversionPageProps): React.ReactElement {
  const service = useMemo(() => new DemandConversionService(http), [http]);

  const [items, setItems] = useState<DemandConversionItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(20);
  const [keyword, setKeyword] = useState<string>('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => createIdempotencyKey());

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await service.listDemands({ page, pageSize, keyword });
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof DemandConversionError ? err.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [service, page, pageSize, keyword]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleSelect = useCallback((demandId: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(demandId)) {
        next.delete(demandId);
      } else {
        next.add(demandId);
      }
      return next;
    });
  }, []);

  const handleConvert = useCallback(async () => {
    if (submitting) {
      return;
    }
    setError(null);
    setSuccessMessage(null);
    setSubmitting(true);
    try {
      const res = await service.convertDemands({
        demandIds: Array.from(selected),
        idempotencyKey,
      });
      setSuccessMessage(`已生成订单 ${res.orderId}，共转换 ${res.convertedCount} 条需求`);
      setSelected(new Set());
      setIdempotencyKey(createIdempotencyKey());
      await load();
    } catch (err) {
      if (err instanceof DemandConversionError) {
        setError(err.message);
      } else {
        setError('转换失败');
      }
    } finally {
      setSubmitting(false);
    }
  }, [service, selected, idempotencyKey, submitting, load]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div data-testid="demand-conversion-page">
      <ProtoPage
        eyebrow="SO-02 / 预测需求转订单"
        title="预测需求转订单准备"
        hint={
          <>
            选择待转换的预测需求，一键生成销售订单。只有 READY 状态的需求能勾选——
            预测是「可能会买」，订单才是「承诺要买」，这一步就是把它钉成承诺。
          </>
        }
        tabs={[
          { label: '需求转订单（本步骤）', path: '/page/demand-conversion', current: true },
          { label: '报价单台账', path: '/quotation/ledger' },
          { label: '订单交付结果', path: '/order/outcome' },
          { label: '交付风险', path: '/order/delivery-risk' },
        ]}
        stepLabel={{ title: '订单链', note: '预测需求 → 转订单准备 → 订单成立 → 排产 → 交付' }}
        steps={[
          { title: '预测录入', owner: '销售', state: 'done' },
          { title: '转订单准备', owner: '销售 / 跟单', state: 'current' },
          { title: '订单成立', owner: '跟单' },
          { title: '分批排产', owner: '计划' },
          { title: '交付结算', owner: '发运 / 财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '待转换需求', value: `${total} 条` },
              { label: '已选', value: `${selected.size} 条`, tone: selected.size > 0 ? 'blue' : 'plain' },
              {
                label: '可转（READY）',
                value: `${items.filter((i) => i.status === 'READY').length} 条`,
                tone: 'green',
              },
            ]}
          />
        }
      >
      <ProtoSection
        title="待转换需求"
        meta={`共 ${total} 条`}
        lead="只有 READY 才能勾选转单；其它状态说明还没到可承诺的程度。勾选多条一次性转，生成的订单按需求逐条对应，不合并。"
      >
      <section className="toolbar">
        <input
          type="text"
          placeholder="按客户/产品搜索"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
          data-testid="keyword-input"
        />
        <button type="button" onClick={() => void load()} disabled={loading} data-testid="refresh-btn">
          刷新
        </button>
        <button
          type="button"
          onClick={() => void handleConvert()}
          disabled={submitting || selected.size === 0}
          data-testid="convert-btn"
        >
          {submitting ? '提交中…' : `转订单（已选 ${selected.size}）`}
        </button>
      </section>

      {error !== null && (
        <div className="notice" role="alert" data-testid="error-alert">
          <span>{error}</span>
        </div>
      )}
      {successMessage !== null && (
        <div className="notice positive" role="status" data-testid="success-alert">
          <span>{successMessage}</span>
        </div>
      )}

      <div className="table-scroll">
      <table className="demand-table" data-testid="demand-table">
        <thead>
          <tr>
            <th>选择</th>
            <th>需求编号</th>
            <th>客户</th>
            <th>产品</th>
            <th>预测数量</th>
            <th>单位</th>
            <th>预测日期</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && !loading && (
            <tr>
              <td colSpan={8} className="empty-row">
                暂无数据
              </td>
            </tr>
          )}
          {items.map((item) => (
            <tr key={item.demandId} data-testid={`row-${item.demandId}`}>
              <td>
                <input
                  type="checkbox"
                  checked={selected.has(item.demandId)}
                  disabled={item.status !== 'READY'}
                  onChange={() => toggleSelect(item.demandId)}
                  aria-label={`选择 ${item.demandId}`}
                />
              </td>
              <td>{item.demandId}</td>
              <td>{item.customerName}</td>
              <td>{item.productName}</td>
              <td>{item.forecastQty}</td>
              <td>{item.unit}</td>
              <td>{item.forecastDate}</td>
              <td>{statusLabel(item.status)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>

      <footer className="pagination">
        <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span data-testid="page-indicator">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          下一页
        </button>
      </footer>
      </ProtoSection>

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <p>
          <strong>预测不是承诺。</strong> 预测只说明「客户可能会买」；只有转成订单才产生承诺量。未履约量、交期都从承诺算起，不从预测算。
        </p>
        <p>
          <strong>READY 才可转。</strong> 需求没到 READY 说明还差条件（数量、价格、客户确认）。硬转出来的订单，后面不是改单就是违约。
        </p>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default DemandConversionPage;
