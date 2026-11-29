import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-subcontractDifference
 * 委外回收数量差异页面（模块 TNET / 域 page）
 *
 * 数据来源：真实 API（T-D2-api-client 提供的类型化 HTTP 客户端约定）
 * 端点：GET /api/tnet/subcontract/difference?page=&pageSize=&keyword=
 *
 * 页面职责：
 *  - 展示委外发出数量、回收数量、差异数量、差异率
 *  - 支持关键字过滤、分页、刷新
 *  - 明确的加载态 / 错误态 / 空态
 */

// ---------------------------------------------------------------------------
// 类型定义（与上游 subcontract.dispatch 接口约定对齐）
// ---------------------------------------------------------------------------

export interface SubcontractDifferenceRow {
  /** 委外单号 */
  dispatchNo: string;
  /** 委外供应商 */
  supplierName: string;
  /** 物料编码 */
  materialCode: string;
  /** 物料名称 */
  materialName: string;
  /** 委外发出数量 */
  issuedQty: number;
  /** 已回收数量 */
  receivedQty: number;
  /** 差异数量 = issuedQty - receivedQty */
  differenceQty: number;
  /** 差异率（百分比，保留两位小数） */
  differenceRate: number;
  /** 单位 */
  unit: string;
  /** 更新时间（ISO 字符串） */
  updatedAt: string;
}

export interface SubcontractDifferenceQuery {
  page: number;
  pageSize: number;
  keyword?: string;
}

export interface SubcontractDifferencePage {
  rows: SubcontractDifferenceRow[];
  total: number;
  page: number;
  pageSize: number;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 注入） */
export interface ApiClient {
  get<T>(url: string, params?: Record<string, string | number | undefined>): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const DIFF_ERROR = {
  INVALID_QUERY: 'E_INVALID_QUERY',
  FETCH_FAILED: 'E_FETCH_FAILED',
  INVALID_RESPONSE: 'E_INVALID_RESPONSE',
} as const;

export type DiffErrorCode = (typeof DIFF_ERROR)[keyof typeof DIFF_ERROR];

export class SubcontractDifferenceError extends Error {
  public readonly code: DiffErrorCode;
  constructor(code: DiffErrorCode, message: string) {
    super(message);
    this.name = 'SubcontractDifferenceError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 校验 + 数据访问（repo 层，合并于本文件）
// ---------------------------------------------------------------------------

export const DIFFERENCE_ENDPOINT = '/api/tnet/subcontract/difference';

export function validateQuery(query: SubcontractDifferenceQuery): SubcontractDifferenceQuery {
  if (!Number.isInteger(query.page) || query.page < 1) {
    throw new SubcontractDifferenceError(DIFF_ERROR.INVALID_QUERY, 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200) {
    throw new SubcontractDifferenceError(DIFF_ERROR.INVALID_QUERY, 'pageSize 必须为 1..200 的整数');
  }
  const keyword = query.keyword?.trim();
  return {
    page: query.page,
    pageSize: query.pageSize,
    keyword: keyword && keyword.length > 0 ? keyword : undefined,
  };
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function normalizeRow(raw: unknown): SubcontractDifferenceRow {
  if (typeof raw !== 'object' || raw === null) {
    throw new SubcontractDifferenceError(DIFF_ERROR.INVALID_RESPONSE, '行数据不是对象');
  }
  const r = raw as Record<string, unknown>;
  const issuedQty = isFiniteNumber(r.issuedQty) ? r.issuedQty : Number(r.issuedQty);
  const receivedQty = isFiniteNumber(r.receivedQty) ? r.receivedQty : Number(r.receivedQty);
  if (!Number.isFinite(issuedQty) || !Number.isFinite(receivedQty)) {
    throw new SubcontractDifferenceError(DIFF_ERROR.INVALID_RESPONSE, '数量字段非法');
  }
  const differenceQty = issuedQty - receivedQty;
  const differenceRate = issuedQty === 0 ? 0 : Number(((differenceQty / issuedQty) * 100).toFixed(2));
  return {
    dispatchNo: String(r.dispatchNo ?? ''),
    supplierName: String(r.supplierName ?? ''),
    materialCode: String(r.materialCode ?? ''),
    materialName: String(r.materialName ?? ''),
    issuedQty,
    receivedQty,
    differenceQty,
    differenceRate,
    unit: String(r.unit ?? ''),
    updatedAt: String(r.updatedAt ?? ''),
  };
}

export async function fetchSubcontractDifference(
  client: ApiClient,
  query: SubcontractDifferenceQuery,
): Promise<SubcontractDifferencePage> {
  const safe = validateQuery(query);
  let raw: unknown;
  try {
    raw = await client.get<unknown>(DIFFERENCE_ENDPOINT, {
      page: safe.page,
      pageSize: safe.pageSize,
      keyword: safe.keyword,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new SubcontractDifferenceError(DIFF_ERROR.FETCH_FAILED, `请求失败: ${msg}`);
  }
  if (typeof raw !== 'object' || raw === null) {
    throw new SubcontractDifferenceError(DIFF_ERROR.INVALID_RESPONSE, '响应不是对象');
  }
  const body = raw as Record<string, unknown>;
  const rowsRaw = Array.isArray(body.rows) ? body.rows : [];
  const rows = rowsRaw.map(normalizeRow);
  const total = isFiniteNumber(body.total) ? body.total : Number(body.total ?? rows.length);
  return {
    rows,
    total: Number.isFinite(total) ? total : rows.length,
    page: isFiniteNumber(body.page) ? body.page : safe.page,
    pageSize: isFiniteNumber(body.pageSize) ? body.pageSize : safe.pageSize,
  };
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

export function formatQty(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}

export function formatRate(n: number): string {
  return `${n.toFixed(2)}%`;
}

export function rowStatusClass(row: SubcontractDifferenceRow): string {
  if (row.differenceQty === 0) return 'diff-ok';
  if (row.differenceQty > 0) return 'diff-short';
  return 'diff-over';
}

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

export interface SubcontractDifferencePageProps {
  client: ApiClient;
  initialPageSize?: number;
}

export function SubcontractDifferencePage(props: SubcontractDifferencePageProps): React.ReactElement {
  const { client, initialPageSize = 20 } = props;
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(initialPageSize);
  const [keyword, setKeyword] = useState<string>('');
  const [appliedKeyword, setAppliedKeyword] = useState<string>('');
  const [rows, setRows] = useState<SubcontractDifferenceRow[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchSubcontractDifference(client, {
        page,
        pageSize,
        keyword: appliedKeyword,
      });
      setRows(result.rows);
      setTotal(result.total);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [client, page, pageSize, appliedKeyword]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  const onSearch = useCallback(() => {
    setPage(1);
    setAppliedKeyword(keyword.trim());
  }, [keyword]);

  const onPrev = useCallback(() => {
    setPage((p) => Math.max(1, p - 1));
  }, []);

  const onNext = useCallback(() => {
    setPage((p) => Math.min(totalPages, p + 1));
  }, [totalPages]);

  return (
    <div className="page-subcontract-difference" data-testid="subcontract-difference-page">
      <header className="page-header">
        <h1>委外回收数量差异</h1>
        <div className="toolbar">
          <input
            type="text"
            placeholder="委外单号 / 物料编码 / 供应商"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            data-testid="keyword-input"
          />
          <button type="button" onClick={onSearch} data-testid="search-btn">
            查询
          </button>
          <button type="button" onClick={() => void load()} disabled={loading} data-testid="refresh-btn">
            刷新
          </button>
        </div>
      </header>

      {error !== null ? (
        <div className="error-banner" role="alert" data-testid="error-banner">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="loading" data-testid="loading">加载中…</div>
      ) : rows.length === 0 ? (
        <div className="empty" data-testid="empty">暂无委外回收差异数据</div>
      ) : (
        <table className="diff-table" data-testid="diff-table">
          <thead>
            <tr>
              <th>委外单号</th>
              <th>供应商</th>
              <th>物料编码</th>
              <th>物料名称</th>
              <th>发出数量</th>
              <th>回收数量</th>
              <th>差异数量</th>
              <th>差异率</th>
              <th>单位</th>
              <th>更新时间</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.dispatchNo}-${row.materialCode}`} className={rowStatusClass(row)}>
                <td>{row.dispatchNo}</td>
                <td>{row.supplierName}</td>
                <td>{row.materialCode}</td>
                <td>{row.materialName}</td>
                <td>{formatQty(row.issuedQty)}</td>
                <td>{formatQty(row.receivedQty)}</td>
                <td>{formatQty(row.differenceQty)}</td>
                <td>{formatRate(row.differenceRate)}</td>
                <td>{row.unit}</td>
                <td>{row.updatedAt}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <footer className="pager" data-testid="pager">
        <button type="button" onClick={onPrev} disabled={page <= 1 || loading} data-testid="prev-btn">
          上一页
        </button>
        <span data-testid="page-info">
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button type="button" onClick={onNext} disabled={page >= totalPages || loading} data-testid="next-btn">
          下一页
        </button>
      </footer>
    </div>
  );
}

export default SubcontractDifferencePage;
