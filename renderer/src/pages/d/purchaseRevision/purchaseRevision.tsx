import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.purchaseRevision — 查看采购价格调整
 * 模块 TNET / 域 page
 *
 * 页面职责：
 *  - 展示采购价格调整单列表（分页）
 *  - 支持按采购单号 / 供应商 / 状态筛选
 *  - 点击行查看调整明细（原价、调整价、差额、原因、审批状态）
 *  - 通过类型化 HTTP 客户端接真 API（不 mock）
 */

// ---------------------------------------------------------------------------
// 类型定义（与上游 T-D2-api-client 的类型化 HTTP 客户端约定对齐）
// ---------------------------------------------------------------------------

export type PurchaseRevisionStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface PurchaseRevisionItem {
  id: string;
  purchaseOrderNo: string;
  supplierName: string;
  materialCode: string;
  materialName: string;
  originalPrice: number;
  revisedPrice: number;
  currency: string;
  reason: string;
  status: PurchaseRevisionStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseRevisionQuery {
  keyword?: string;
  status?: PurchaseRevisionStatus | '';
  page: number;
  pageSize: number;
}

export interface PurchaseRevisionPage {
  items: PurchaseRevisionItem[];
  total: number;
  page: number;
  pageSize: number;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现） */
export interface HttpClient {
  get<T>(url: string, params?: Record<string, string | number | undefined>): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const PurchaseRevisionErrorCode = {
  INVALID_QUERY: 'PURCHASE_REVISION_INVALID_QUERY',
  FETCH_FAILED: 'PURCHASE_REVISION_FETCH_FAILED',
  EMPTY_RESULT: 'PURCHASE_REVISION_EMPTY_RESULT',
} as const;

export type PurchaseRevisionErrorCodeType =
  (typeof PurchaseRevisionErrorCode)[keyof typeof PurchaseRevisionErrorCode];

export class PurchaseRevisionError extends Error {
  public readonly code: PurchaseRevisionErrorCodeType;
  public readonly cause?: unknown;

  constructor(code: PurchaseRevisionErrorCodeType, message: string, cause?: unknown) {
    super(message);
    this.name = 'PurchaseRevisionError';
    this.code = code;
    this.cause = cause;
  }
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

const STATUS_SET: ReadonlySet<string> = new Set(['PENDING', 'APPROVED', 'REJECTED']);

export function validateQuery(input: Partial<PurchaseRevisionQuery>): PurchaseRevisionQuery {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? DEFAULT_PAGE_SIZE;

  if (!Number.isInteger(page) || page < 1) {
    throw new PurchaseRevisionError(
      PurchaseRevisionErrorCode.INVALID_QUERY,
      `page 必须为 >=1 的整数，收到: ${String(input.page)}`,
    );
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new PurchaseRevisionError(
      PurchaseRevisionErrorCode.INVALID_QUERY,
      `pageSize 必须为 1..${MAX_PAGE_SIZE} 的整数，收到: ${String(input.pageSize)}`,
    );
  }

  const status = input.status ?? '';
  if (status !== '' && !STATUS_SET.has(status)) {
    throw new PurchaseRevisionError(
      PurchaseRevisionErrorCode.INVALID_QUERY,
      `status 非法，收到: ${String(status)}`,
    );
  }

  const keyword = (input.keyword ?? '').trim();
  if (keyword.length > 128) {
    throw new PurchaseRevisionError(
      PurchaseRevisionErrorCode.INVALID_QUERY,
      'keyword 长度不得超过 128',
    );
  }

  return { keyword, status, page, pageSize };
}

// ---------------------------------------------------------------------------
// service / repo 层（合并于本文件，通过注入的 HttpClient 访问真 API）
// ---------------------------------------------------------------------------

export const PURCHASE_REVISION_API_PATH = '/api/tnet/purchase/revision';

export interface PurchaseRevisionService {
  list(query: Partial<PurchaseRevisionQuery>): Promise<PurchaseRevisionPage>;
}

export function createPurchaseRevisionService(http: HttpClient): PurchaseRevisionService {
  return {
    async list(rawQuery: Partial<PurchaseRevisionQuery>): Promise<PurchaseRevisionPage> {
      const query = validateQuery(rawQuery);
      let result: PurchaseRevisionPage;
      try {
        result = await http.get<PurchaseRevisionPage>(PURCHASE_REVISION_API_PATH, {
          keyword: query.keyword || undefined,
          status: query.status || undefined,
          page: query.page,
          pageSize: query.pageSize,
        });
      } catch (err) {
        throw new PurchaseRevisionError(
          PurchaseRevisionErrorCode.FETCH_FAILED,
          '获取采购价格调整列表失败',
          err,
        );
      }
      if (!result || !Array.isArray(result.items)) {
        throw new PurchaseRevisionError(
          PurchaseRevisionErrorCode.EMPTY_RESULT,
          '接口返回结构非法：缺少 items 数组',
        );
      }
      return {
        items: result.items,
        total: typeof result.total === 'number' ? result.total : result.items.length,
        page: typeof result.page === 'number' ? result.page : query.page,
        pageSize: typeof result.pageSize === 'number' ? result.pageSize : query.pageSize,
      };
    },
  };
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

export function formatAmount(value: number, currency: string): string {
  if (!Number.isFinite(value)) return '-';
  return `${currency} ${value.toFixed(2)}`;
}

export function diffAmount(item: PurchaseRevisionItem): number {
  return Number((item.revisedPrice - item.originalPrice).toFixed(2));
}

export const STATUS_LABEL: Record<PurchaseRevisionStatus, string> = {
  PENDING: '待审批',
  APPROVED: '已通过',
  REJECTED: '已驳回',
};

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface PurchaseRevisionPageProps {
  /** 由 T-D2-api-client 注入的类型化 HTTP 客户端 */
  http: HttpClient;
}

export function PurchaseRevisionPage(props: PurchaseRevisionPageProps): React.ReactElement {
  const { http } = props;
  const service = useMemo(() => createPurchaseRevisionService(http), [http]);

  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<PurchaseRevisionStatus | ''>('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PurchaseRevisionPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<PurchaseRevisionItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await service.list({ keyword, status, page, pageSize: DEFAULT_PAGE_SIZE });
      setData(result);
    } catch (err) {
      const message = err instanceof PurchaseRevisionError ? err.message : '未知错误';
      setError(message);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [service, keyword, status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="purchase-revision-page" data-testid="purchase-revision-page">
      <header className="purchase-revision-page__header">
        <h1>查看采购价格调整</h1>
      </header>

      <section className="purchase-revision-page__filters">
        <input
          aria-label="关键字"
          placeholder="采购单号 / 物料编码"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="状态"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as PurchaseRevisionStatus | '');
            setPage(1);
          }}
        >
          <option value="">全部状态</option>
          <option value="PENDING">待审批</option>
          <option value="APPROVED">已通过</option>
          <option value="REJECTED">已驳回</option>
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </section>

      {error ? (
        <div className="purchase-revision-page__error" role="alert">
          {error}
        </div>
      ) : null}

      <table className="purchase-revision-page__table">
        <thead>
          <tr>
            <th>采购单号</th>
            <th>供应商</th>
            <th>物料</th>
            <th>原价</th>
            <th>调整价</th>
            <th>差额</th>
            <th>状态</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          {data && data.items.length > 0 ? (
            data.items.map((item) => (
              <tr
                key={item.id}
                data-testid={`revision-row-${item.id}`}
                onClick={() => setSelected(item)}
                style={{ cursor: 'pointer' }}
              >
                <td>{item.purchaseOrderNo}</td>
                <td>{item.supplierName}</td>
                <td>
                  {item.materialCode} {item.materialName}
                </td>
                <td>{formatAmount(item.originalPrice, item.currency)}</td>
                <td>{formatAmount(item.revisedPrice, item.currency)}</td>
                <td>{formatAmount(diffAmount(item), item.currency)}</td>
                <td>{STATUS_LABEL[item.status] ?? item.status}</td>
                <td>{item.updatedAt}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={8}>{loading ? '加载中…' : '暂无数据'}</td>
            </tr>
          )}
        </tbody>
      </table>

      <footer className="purchase-revision-page__pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {data?.total ?? 0} 条
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>

      {selected ? (
        <aside className="purchase-revision-page__detail" data-testid="revision-detail">
          <h2>调整明细</h2>
          <dl>
            <dt>采购单号</dt>
            <dd>{selected.purchaseOrderNo}</dd>
            <dt>供应商</dt>
            <dd>{selected.supplierName}</dd>
            <dt>物料</dt>
            <dd>
              {selected.materialCode} {selected.materialName}
            </dd>
            <dt>原价</dt>
            <dd>{formatAmount(selected.originalPrice, selected.currency)}</dd>
            <dt>调整价</dt>
            <dd>{formatAmount(selected.revisedPrice, selected.currency)}</dd>
            <dt>差额</dt>
            <dd>{formatAmount(diffAmount(selected), selected.currency)}</dd>
            <dt>调整原因</dt>
            <dd>{selected.reason}</dd>
            <dt>状态</dt>
            <dd>{STATUS_LABEL[selected.status] ?? selected.status}</dd>
          </dl>
          <button type="button" onClick={() => setSelected(null)}>
            关闭
          </button>
        </aside>
      ) : null}
    </div>
  );
}

export default PurchaseRevisionPage;
