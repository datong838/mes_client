import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-yieldException — 异常成品率页面（模块 TNET，域 page）
 *
 * 依赖约定：
 *  - T-D2-api-client: 类型化 HTTP 客户端接真 API（通过注入的 httpClient 使用，不 mock）
 *  - T-D1-shell: desktop shell（main/preload）
 *  - T-F1-workbench-home: workbench-home 框架
 *
 * 本文件同时包含 handler（入参校验 + 编排）、service（业务）、repo（数据访问）三层，
 * 每层职责清晰，错误码明确。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface YieldExceptionRecord {
  id: string;
  lineCode: string;
  productCode: string;
  batchNo: string;
  totalCount: number;
  defectCount: number;
  yieldRate: number; // 0..1
  exceptionReason: string;
  reportedAt: string; // ISO8601
}

export interface YieldExceptionQuery {
  lineCode?: string;
  productCode?: string;
  from?: string;
  to?: string;
  page: number;
  pageSize: number;
}

export interface YieldExceptionPage {
  items: YieldExceptionRecord[];
  total: number;
  page: number;
  pageSize: number;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现） */
export interface HttpClient {
  get<T>(url: string, params?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(url: string, body?: unknown): Promise<T>;
}

/** 统一错误码 */
export const YieldExceptionErrorCode = {
  INVALID_PARAM: 'YIELD_EXC_INVALID_PARAM',
  DUPLICATE_SUBMIT: 'YIELD_EXC_DUPLICATE_SUBMIT',
  UPSTREAM_FAILED: 'YIELD_EXC_UPSTREAM_FAILED',
} as const;

export type YieldExceptionErrorCodeType =
  (typeof YieldExceptionErrorCode)[keyof typeof YieldExceptionErrorCode];

export class YieldExceptionError extends Error {
  readonly code: YieldExceptionErrorCodeType;
  constructor(code: YieldExceptionErrorCodeType, message: string) {
    super(message);
    this.name = 'YieldExceptionError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// handler 层：入参校验 + 编排
// ---------------------------------------------------------------------------

const MAX_PAGE_SIZE = 200;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z)?$/;

export function validateQuery(input: Partial<YieldExceptionQuery>): YieldExceptionQuery {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? 20;

  if (!Number.isInteger(page) || page < 1) {
    throw new YieldExceptionError(
      YieldExceptionErrorCode.INVALID_PARAM,
      `page 必须为 >=1 的整数，收到: ${String(input.page)}`,
    );
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new YieldExceptionError(
      YieldExceptionErrorCode.INVALID_PARAM,
      `pageSize 必须为 1..${MAX_PAGE_SIZE} 的整数，收到: ${String(input.pageSize)}`,
    );
  }
  if (input.lineCode !== undefined && input.lineCode.trim() === '') {
    throw new YieldExceptionError(YieldExceptionErrorCode.INVALID_PARAM, 'lineCode 不能为空字符串');
  }
  if (input.productCode !== undefined && input.productCode.trim() === '') {
    throw new YieldExceptionError(YieldExceptionErrorCode.INVALID_PARAM, 'productCode 不能为空字符串');
  }
  if (input.from !== undefined && !ISO_DATE_RE.test(input.from)) {
    throw new YieldExceptionError(YieldExceptionErrorCode.INVALID_PARAM, `from 日期格式非法: ${input.from}`);
  }
  if (input.to !== undefined && !ISO_DATE_RE.test(input.to)) {
    throw new YieldExceptionError(YieldExceptionErrorCode.INVALID_PARAM, `to 日期格式非法: ${input.to}`);
  }
  if (input.from !== undefined && input.to !== undefined && input.from > input.to) {
    throw new YieldExceptionError(YieldExceptionErrorCode.INVALID_PARAM, 'from 不能晚于 to');
  }

  return {
    lineCode: input.lineCode?.trim(),
    productCode: input.productCode?.trim(),
    from: input.from,
    to: input.to,
    page,
    pageSize,
  };
}

// ---------------------------------------------------------------------------
// repo 层：数据访问（接真 API，不 mock）
// ---------------------------------------------------------------------------

export interface YieldExceptionRepo {
  fetchPage(query: YieldExceptionQuery): Promise<YieldExceptionPage>;
  submitException(record: Omit<YieldExceptionRecord, 'id' | 'yieldRate' | 'reportedAt'>): Promise<YieldExceptionRecord>;
}

export function createYieldExceptionRepo(http: HttpClient): YieldExceptionRepo {
  return {
    async fetchPage(query: YieldExceptionQuery): Promise<YieldExceptionPage> {
      try {
        return await http.get<YieldExceptionPage>('/api/tnet/yield-exception', {
          lineCode: query.lineCode,
          productCode: query.productCode,
          from: query.from,
          to: query.to,
          page: query.page,
          pageSize: query.pageSize,
        });
      } catch (err) {
        throw new YieldExceptionError(
          YieldExceptionErrorCode.UPSTREAM_FAILED,
          `拉取异常成品率失败: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    },
    async submitException(record): Promise<YieldExceptionRecord> {
      try {
        return await http.post<YieldExceptionRecord>('/api/tnet/yield-exception', record);
      } catch (err) {
        throw new YieldExceptionError(
          YieldExceptionErrorCode.UPSTREAM_FAILED,
          `提交异常成品率失败: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    },
  };
}

// ---------------------------------------------------------------------------
// service 层：业务逻辑（含幂等去重）
// ---------------------------------------------------------------------------

export interface YieldExceptionService {
  loadPage(input: Partial<YieldExceptionQuery>): Promise<YieldExceptionPage>;
  submit(
    record: Omit<YieldExceptionRecord, 'id' | 'yieldRate' | 'reportedAt'>,
    requestId: string,
  ): Promise<YieldExceptionRecord>;
}

export function createYieldExceptionService(repo: YieldExceptionRepo): YieldExceptionService {
  const submitted = new Map<string, Promise<YieldExceptionRecord>>();

  return {
    async loadPage(input) {
      const query = validateQuery(input);
      return repo.fetchPage(query);
    },
    async submit(record, requestId) {
      if (!requestId || requestId.trim() === '') {
        throw new YieldExceptionError(YieldExceptionErrorCode.INVALID_PARAM, 'requestId 不能为空');
      }
      if (!record.lineCode || !record.productCode || !record.batchNo) {
        throw new YieldExceptionError(
          YieldExceptionErrorCode.INVALID_PARAM,
          'lineCode/productCode/batchNo 均为必填',
        );
      }
      if (!Number.isInteger(record.totalCount) || record.totalCount <= 0) {
        throw new YieldExceptionError(YieldExceptionErrorCode.INVALID_PARAM, 'totalCount 必须为正整数');
      }
      if (!Number.isInteger(record.defectCount) || record.defectCount < 0) {
        throw new YieldExceptionError(YieldExceptionErrorCode.INVALID_PARAM, 'defectCount 必须为非负整数');
      }
      if (record.defectCount > record.totalCount) {
        throw new YieldExceptionError(YieldExceptionErrorCode.INVALID_PARAM, 'defectCount 不能大于 totalCount');
      }

      const existing = submitted.get(requestId);
      if (existing) {
        return existing;
      }
      const pending = repo.submitException(record);
      submitted.set(requestId, pending);
      try {
        return await pending;
      } catch (err) {
        submitted.delete(requestId);
        throw err;
      }
    },
  };
}

// ---------------------------------------------------------------------------
// 纯函数工具（便于测试）
// ---------------------------------------------------------------------------

export function computeYieldRate(totalCount: number, defectCount: number): number {
  if (totalCount <= 0) return 0;
  const rate = (totalCount - defectCount) / totalCount;
  return Math.max(0, Math.min(1, rate));
}

export function formatPercent(rate: number): string {
  return `${(rate * 100).toFixed(2)}%`;
}

export function isAbnormal(rate: number, threshold = 0.95): boolean {
  return rate < threshold;
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface YieldExceptionPageProps {
  httpClient: HttpClient;
  threshold?: number;
}

export function YieldExceptionPage(props: YieldExceptionPageProps): React.ReactElement {
  const { httpClient, threshold = 0.95 } = props;
  const service = useMemo(() => createYieldExceptionService(createYieldExceptionRepo(httpClient)), [httpClient]);

  const [lineCode, setLineCode] = useState('');
  const [productCode, setProductCode] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<YieldExceptionPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await service.loadPage({
        lineCode: lineCode || undefined,
        productCode: productCode || undefined,
        page,
        pageSize: 20,
      });
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [service, lineCode, productCode, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / (data?.pageSize ?? 20)));

  // 2026-12-22 前后承接链样式（全站 .doc-chain-links 范式；本页无独立 css，惰性注入）：
  // 成品率来自报工的投入产出（SHOP-02），异常先核报工事实，产出质量异常转检验（QLT-02）。
  useEffect(() => {
    const el = document.createElement('style');
    el.textContent =
      '.yield-exception-page .doc-chain-links{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 8px;font-size:11.5px}' +
      '.yield-exception-page .doc-chain-links a{color:#27489c;text-decoration:none;white-space:nowrap}' +
      '.yield-exception-page .doc-chain-links a:hover{text-decoration:underline}';
    document.head.append(el);
    return () => el.remove();
  }, []);

  return (
    <div className="yield-exception-page" data-testid="yield-exception-page">
      <div className="doc-chain-links">
        <a href="#/page/reporting">← 去报工核对投入产出</a>
        <a href="#/page/inspection">产出异常转检验复测 →</a>
      </div>
      <header className="yield-exception-page__header">
        <h1>异常成品率</h1>
        <span className="yield-exception-page__module">TNET / page</span>
      </header>

      <section className="yield-exception-page__filters">
        <label>
          产线
          <input
            aria-label="产线"
            value={lineCode}
            onChange={(e) => setLineCode(e.target.value)}
            placeholder="如 LINE-01"
          />
        </label>
        <label>
          产品
          <input
            aria-label="产品"
            value={productCode}
            onChange={(e) => setProductCode(e.target.value)}
            placeholder="如 PROD-001"
          />
        </label>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </section>

      {error ? (
        <div className="yield-exception-page__error" role="alert">
          {error}
        </div>
      ) : null}

      <table className="yield-exception-page__table">
        <thead>
          <tr>
            <th>产线</th>
            <th>产品</th>
            <th>批次</th>
            <th>总数</th>
            <th>不良数</th>
            <th>成品率</th>
            <th>异常原因</th>
            <th>上报时间</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={8}>{loading ? '加载中…' : '暂无数据'}</td>
            </tr>
          ) : (
            items.map((row) => (
              <tr
                key={row.id}
                className={isAbnormal(row.yieldRate, threshold) ? 'row--abnormal' : undefined}
              >
                <td>{row.lineCode}</td>
                <td>{row.productCode}</td>
                <td>{row.batchNo}</td>
                <td>{row.totalCount}</td>
                <td>{row.defectCount}</td>
                <td>{formatPercent(row.yieldRate)}</td>
                <td>{row.exceptionReason}</td>
                <td>{row.reportedAt}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <footer className="yield-exception-page__pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default YieldExceptionPage;
