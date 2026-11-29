import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-qualityExemption
 * API: D.page.qualityExemption (module TNET, domain page)
 *
 * 页面：查看免检范围（Quality Exemption Scope）
 * 数据来源：真实 HTTP 客户端（T-D2-api-client），不 mock。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface QualityExemptionScopeItem {
  id: string;
  materialCode: string;
  materialName: string;
  supplierCode: string;
  supplierName: string;
  exemptionType: 'FULL' | 'PARTIAL' | 'CONDITIONAL';
  scopeDescription: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
  approvedBy: string;
  updatedAt: string;
}

export interface QualityExemptionPageResult {
  items: QualityExemptionScopeItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface QualityExemptionQuery {
  keyword?: string;
  status?: 'ACTIVE' | 'EXPIRED' | 'REVOKED' | '';
  page: number;
  pageSize: number;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现）。 */
export interface TypedHttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const QualityExemptionErrorCode = {
  INVALID_QUERY: 'QUALITY_EXEMPTION_INVALID_QUERY',
  FETCH_FAILED: 'QUALITY_EXEMPTION_FETCH_FAILED',
  EMPTY_RESPONSE: 'QUALITY_EXEMPTION_EMPTY_RESPONSE',
} as const;

export type QualityExemptionErrorCodeType =
  (typeof QualityExemptionErrorCode)[keyof typeof QualityExemptionErrorCode];

export class QualityExemptionError extends Error {
  public readonly code: QualityExemptionErrorCodeType;
  constructor(code: QualityExemptionErrorCodeType, message: string) {
    super(message);
    this.name = 'QualityExemptionError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export function validateQuery(input: Partial<QualityExemptionQuery>): QualityExemptionQuery {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? DEFAULT_PAGE_SIZE;

  if (!Number.isInteger(page) || page < 1) {
    throw new QualityExemptionError(
      QualityExemptionErrorCode.INVALID_QUERY,
      'page 必须为 >= 1 的整数',
    );
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new QualityExemptionError(
      QualityExemptionErrorCode.INVALID_QUERY,
      `pageSize 必须为 1..${MAX_PAGE_SIZE} 的整数`,
    );
  }
  const status = input.status ?? '';
  if (status !== '' && status !== 'ACTIVE' && status !== 'EXPIRED' && status !== 'REVOKED') {
    throw new QualityExemptionError(
      QualityExemptionErrorCode.INVALID_QUERY,
      'status 非法',
    );
  }
  const keyword = (input.keyword ?? '').trim();
  if (keyword.length > 100) {
    throw new QualityExemptionError(
      QualityExemptionErrorCode.INVALID_QUERY,
      'keyword 长度不得超过 100',
    );
  }
  return { keyword, status, page, pageSize };
}

// ---------------------------------------------------------------------------
// Service 层：调用真 API
// ---------------------------------------------------------------------------

export const QUALITY_EXEMPTION_ENDPOINT = '/api/tnet/quality/exemption/scope';

export async function fetchQualityExemptionScope(
  client: TypedHttpClient,
  rawQuery: Partial<QualityExemptionQuery>,
): Promise<QualityExemptionPageResult> {
  const query = validateQuery(rawQuery);
  const params: Record<string, string | number | undefined> = {
    page: query.page,
    pageSize: query.pageSize,
  };
  if (query.keyword) params.keyword = query.keyword;
  if (query.status) params.status = query.status;

  let result: QualityExemptionPageResult;
  try {
    result = await client.get<QualityExemptionPageResult>(QUALITY_EXEMPTION_ENDPOINT, params);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new QualityExemptionError(
      QualityExemptionErrorCode.FETCH_FAILED,
      `获取免检范围失败: ${message}`,
    );
  }

  if (!result || !Array.isArray(result.items)) {
    throw new QualityExemptionError(
      QualityExemptionErrorCode.EMPTY_RESPONSE,
      '免检范围响应格式非法',
    );
  }
  return result;
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

export function formatDate(value: string | null): string {
  if (!value) return '长期有效';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function exemptionTypeLabel(t: QualityExemptionScopeItem['exemptionType']): string {
  switch (t) {
    case 'FULL':
      return '全免检';
    case 'PARTIAL':
      return '部分免检';
    case 'CONDITIONAL':
      return '条件免检';
    default:
      return t;
  }
}

export function statusLabel(s: QualityExemptionScopeItem['status']): string {
  switch (s) {
    case 'ACTIVE':
      return '生效中';
    case 'EXPIRED':
      return '已过期';
    case 'REVOKED':
      return '已撤销';
    default:
      return s;
  }
}

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

export interface QualityExemptionPageProps {
  client: TypedHttpClient;
}

export function QualityExemptionPage({ client }: QualityExemptionPageProps): JSX.Element {
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<QualityExemptionQuery['status']>('');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(DEFAULT_PAGE_SIZE);
  const [data, setData] = useState<QualityExemptionPageResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchQualityExemptionScope(client, {
        keyword,
        status,
        page,
        pageSize,
      });
      setData(result);
    } catch (err) {
      if (err instanceof QualityExemptionError) {
        setError({ code: err.code, message: err.message });
      } else {
        setError({
          code: QualityExemptionErrorCode.FETCH_FAILED,
          message: err instanceof Error ? err.message : String(err),
        });
      }
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [client, keyword, status, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => {
    if (!data || data.pageSize <= 0) return 1;
    return Math.max(1, Math.ceil(data.total / data.pageSize));
  }, [data]);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    setPage(1);
    void load();
  };

  return (
    <div className="quality-exemption-page" data-testid="quality-exemption-page">
      <header className="quality-exemption-page__header">
        <h1>查看免检范围</h1>
        <p className="quality-exemption-page__subtitle">
          按物料 / 供应商查询当前生效的免检范围与有效期。
        </p>
      </header>

      <form className="quality-exemption-page__filters" onSubmit={onSubmit}>
        <label>
          关键字
          <input
            type="text"
            value={keyword}
            placeholder="物料编码 / 名称 / 供应商"
            onChange={(e) => setKeyword(e.target.value)}
          />
        </label>
        <label>
          状态
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as QualityExemptionQuery['status'])}
          >
            <option value="">全部</option>
            <option value="ACTIVE">生效中</option>
            <option value="EXPIRED">已过期</option>
            <option value="REVOKED">已撤销</option>
          </select>
        </label>
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </form>

      {error ? (
        <div className="quality-exemption-page__error" role="alert" data-testid="qe-error">
          [{error.code}] {error.message}
        </div>
      ) : null}

      <table className="quality-exemption-page__table">
        <thead>
          <tr>
            <th>物料编码</th>
            <th>物料名称</th>
            <th>供应商</th>
            <th>免检类型</th>
            <th>范围说明</th>
            <th>生效日期</th>
            <th>失效日期</th>
            <th>状态</th>
            <th>审批人</th>
          </tr>
        </thead>
        <tbody>
          {data && data.items.length > 0 ? (
            data.items.map((item) => (
              <tr key={item.id} data-testid={`qe-row-${item.id}`}>
                <td>{item.materialCode}</td>
                <td>{item.materialName}</td>
                <td>
                  {item.supplierCode} / {item.supplierName}
                </td>
                <td>{exemptionTypeLabel(item.exemptionType)}</td>
                <td>{item.scopeDescription}</td>
                <td>{formatDate(item.effectiveFrom)}</td>
                <td>{formatDate(item.effectiveTo)}</td>
                <td>{statusLabel(item.status)}</td>
                <td>{item.approvedBy}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={9} className="quality-exemption-page__empty">
                {loading ? '加载中…' : '暂无免检范围数据'}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <footer className="quality-exemption-page__pager">
        <button type="button" disabled={loading || page <= 1} onClick={() => setPage((p) => p - 1)}>
          上一页
        </button>
        <span data-testid="qe-page-indicator">
          第 {page} / {totalPages} 页，共 {data?.total ?? 0} 条
        </span>
        <button
          type="button"
          disabled={loading || page >= totalPages}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default QualityExemptionPage;
