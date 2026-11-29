import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-taxComparison
 * 页面：报价价税构成核对（模块 TNET / 域 page）
 *
 * 依赖约定：
 *  - T-D2-api-client：类型化 HTTP 客户端接真 API（不 mock）
 *  - T-D1-shell：desktop shell main/preload
 *  - T-F1-workbench-home：workbench-home 框架入口
 *
 * 本文件同时承载 handler（入参校验 + 编排）、service（业务计算）、repo（数据访问）三层，
 * 每层职责以注释与函数边界区分，错误以错误码形式返回。
 */

/* ------------------------------------------------------------------ */
/* 类型定义                                                            */
/* ------------------------------------------------------------------ */

export interface TaxLine {
  /** 行号 */
  lineNo: number;
  /** 物料/服务名称 */
  itemName: string;
  /** 数量 */
  quantity: number;
  /** 不含税单价 */
  unitPriceExclTax: number;
  /** 税率，例如 0.13 */
  taxRate: number;
  /** 不含税金额（由服务端返回，用于核对） */
  amountExclTax: number;
  /** 税额（由服务端返回，用于核对） */
  taxAmount: number;
  /** 含税金额（由服务端返回，用于核对） */
  amountInclTax: number;
}

export interface TaxComparisonPayload {
  /** 报价单号 */
  quotationNo: string;
  /** 币种 */
  currency: string;
  /** 明细行 */
  lines: TaxLine[];
}

export interface TaxComparisonResult {
  quotationNo: string;
  currency: string;
  lines: TaxLine[];
  totals: {
    amountExclTax: number;
    taxAmount: number;
    amountInclTax: number;
  };
  /** 核对结论：全部行一致为 true */
  consistent: boolean;
  /** 不一致的行号列表 */
  mismatchedLines: number[];
}

export type TaxComparisonErrorCode =
  | 'INVALID_QUOTATION_NO'
  | 'EMPTY_LINES'
  | 'INVALID_LINE'
  | 'NETWORK_ERROR'
  | 'HTTP_ERROR'
  | 'INVALID_RESPONSE';

export interface TaxComparisonError {
  code: TaxComparisonErrorCode;
  message: string;
}

export type TaxComparisonOutcome =
  | { ok: true; data: TaxComparisonResult }
  | { ok: false; error: TaxComparisonError };

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现） */
export interface ApiClient {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
}

/* ------------------------------------------------------------------ */
/* 常量与工具                                                          */
/* ------------------------------------------------------------------ */

const EPSILON = 0.005;
const QUOTATION_NO_PATTERN = /^[A-Za-z0-9_-]{3,32}$/;

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function nearlyEqual(a: number, b: number): boolean {
  return Math.abs(a - b) <= EPSILON;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/* ------------------------------------------------------------------ */
/* repo 层：数据访问（接真 API，不 mock）                              */
/* ------------------------------------------------------------------ */

export interface TaxComparisonRepo {
  fetchQuotation(quotationNo: string): Promise<TaxComparisonPayload>;
}

export function createTaxComparisonRepo(client: ApiClient): TaxComparisonRepo {
  return {
    async fetchQuotation(quotationNo: string): Promise<TaxComparisonPayload> {
      return client.get<TaxComparisonPayload>('/api/tnet/quotation/tax-comparison', {
        quotationNo,
      });
    },
  };
}

/* ------------------------------------------------------------------ */
/* service 层：业务计算与核对                                          */
/* ------------------------------------------------------------------ */

export interface TaxComparisonService {
  compare(payload: TaxComparisonPayload): TaxComparisonResult;
}

export function createTaxComparisonService(): TaxComparisonService {
  return {
    compare(payload: TaxComparisonPayload): TaxComparisonResult {
      const mismatchedLines: number[] = [];
      let totalExcl = 0;
      let totalTax = 0;
      let totalIncl = 0;

      for (const line of payload.lines) {
        const expectedExcl = round2(line.quantity * line.unitPriceExclTax);
        const expectedTax = round2(expectedExcl * line.taxRate);
        const expectedIncl = round2(expectedExcl + expectedTax);

        const lineOk =
          nearlyEqual(expectedExcl, line.amountExclTax) &&
          nearlyEqual(expectedTax, line.taxAmount) &&
          nearlyEqual(expectedIncl, line.amountInclTax);

        if (!lineOk) {
          mismatchedLines.push(line.lineNo);
        }

        totalExcl += line.amountExclTax;
        totalTax += line.taxAmount;
        totalIncl += line.amountInclTax;
      }

      return {
        quotationNo: payload.quotationNo,
        currency: payload.currency,
        lines: payload.lines,
        totals: {
          amountExclTax: round2(totalExcl),
          taxAmount: round2(totalTax),
          amountInclTax: round2(totalIncl),
        },
        consistent: mismatchedLines.length === 0,
        mismatchedLines,
      };
    },
  };
}

/* ------------------------------------------------------------------ */
/* handler 层：入参校验 + 编排                                         */
/* ------------------------------------------------------------------ */

export interface TaxComparisonHandlerDeps {
  repo: TaxComparisonRepo;
  service: TaxComparisonService;
}

export interface TaxComparisonHandler {
  handle(quotationNo: string): Promise<TaxComparisonOutcome>;
}

function validatePayload(payload: unknown): TaxComparisonError | null {
  if (typeof payload !== 'object' || payload === null) {
    return { code: 'INVALID_RESPONSE', message: '响应体不是对象' };
  }
  const p = payload as Partial<TaxComparisonPayload>;
  if (typeof p.quotationNo !== 'string' || p.quotationNo.length === 0) {
    return { code: 'INVALID_RESPONSE', message: '响应缺少 quotationNo' };
  }
  if (typeof p.currency !== 'string' || p.currency.length === 0) {
    return { code: 'INVALID_RESPONSE', message: '响应缺少 currency' };
  }
  if (!Array.isArray(p.lines)) {
    return { code: 'INVALID_RESPONSE', message: '响应缺少 lines 数组' };
  }
  for (const line of p.lines) {
    if (
      typeof line !== 'object' ||
      line === null ||
      !isFiniteNumber(line.lineNo) ||
      typeof line.itemName !== 'string' ||
      !isFiniteNumber(line.quantity) ||
      !isFiniteNumber(line.unitPriceExclTax) ||
      !isFiniteNumber(line.taxRate) ||
      !isFiniteNumber(line.amountExclTax) ||
      !isFiniteNumber(line.taxAmount) ||
      !isFiniteNumber(line.amountInclTax)
    ) {
      return { code: 'INVALID_RESPONSE', message: '响应明细行字段非法' };
    }
  }
  return null;
}

export function createTaxComparisonHandler(deps: TaxComparisonHandlerDeps): TaxComparisonHandler {
  return {
    async handle(quotationNo: string): Promise<TaxComparisonOutcome> {
      // 入参校验
      if (typeof quotationNo !== 'string' || !QUOTATION_NO_PATTERN.test(quotationNo)) {
        return {
          ok: false,
          error: { code: 'INVALID_QUOTATION_NO', message: '报价单号格式非法' },
        };
      }

      let payload: unknown;
      try {
        payload = await deps.repo.fetchQuotation(quotationNo);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return { ok: false, error: { code: 'NETWORK_ERROR', message } };
      }

      const invalid = validatePayload(payload);
      if (invalid) {
        return { ok: false, error: invalid };
      }

      const typed = payload as TaxComparisonPayload;
      if (typed.lines.length === 0) {
        return { ok: false, error: { code: 'EMPTY_LINES', message: '报价单无明细行' } };
      }

      const result = deps.service.compare(typed);
      return { ok: true, data: result };
    },
  };
}

/* ------------------------------------------------------------------ */
/* 默认 API 客户端（基于 fetch，接真 API）                             */
/* ------------------------------------------------------------------ */

export function createFetchApiClient(baseUrl = ''): ApiClient {
  return {
    async get<T>(path: string, query?: Record<string, string>): Promise<T> {
      const qs = query
        ? '?' +
          Object.entries(query)
            .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
            .join('&')
        : '';
      const response = await fetch(`${baseUrl}${path}${qs}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return (await response.json()) as T;
    },
  };
}

/* ------------------------------------------------------------------ */
/* React 页面组件                                                      */
/* ------------------------------------------------------------------ */

export interface TaxComparisonPageProps {
  /** 注入的 handler，便于测试与复用；默认使用 fetch 客户端 */
  handler?: TaxComparisonHandler;
  /** 初始报价单号 */
  initialQuotationNo?: string;
}

function formatMoney(value: number, currency: string): string {
  return `${currency} ${value.toFixed(2)}`;
}

export const TaxComparisonPage: React.FC<TaxComparisonPageProps> = ({
  handler,
  initialQuotationNo = '',
}) => {
  const [quotationNo, setQuotationNo] = useState<string>(initialQuotationNo);
  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<TaxComparisonResult | null>(null);
  const [error, setError] = useState<TaxComparisonError | null>(null);

  const activeHandler = useMemo<TaxComparisonHandler>(() => {
    if (handler) {
      return handler;
    }
    const client = createFetchApiClient();
    return createTaxComparisonHandler({
      repo: createTaxComparisonRepo(client),
      service: createTaxComparisonService(),
    });
  }, [handler]);

  const runQuery = useCallback(
    async (no: string) => {
      setLoading(true);
      setError(null);
      const outcome = await activeHandler.handle(no);
      if (outcome.ok) {
        setResult(outcome.data);
      } else {
        setResult(null);
        setError(outcome.error);
      }
      setLoading(false);
    },
    [activeHandler],
  );

  useEffect(() => {
    if (initialQuotationNo) {
      void runQuery(initialQuotationNo);
    }
  }, [initialQuotationNo, runQuery]);

  const onSubmit = useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      void runQuery(quotationNo.trim());
    },
    [quotationNo, runQuery],
  );

  return (
    <div className="tax-comparison-page" data-testid="tax-comparison-page">
      <header className="tax-comparison-page__header">
        <h1>报价价税构成核对</h1>
        <p className="tax-comparison-page__subtitle">
          核对报价明细的不含税金额、税额与含税金额是否与税率一致。
        </p>
      </header>

      <form className="tax-comparison-page__form" onSubmit={onSubmit}>
        <label htmlFor="quotation-no">报价单号</label>
        <input
          id="quotation-no"
          name="quotationNo"
          value={quotationNo}
          onChange={(e) => setQuotationNo(e.target.value)}
          placeholder="例如 Q2024001"
          autoComplete="off"
        />
        <button type="submit" disabled={loading}>
          {loading ? '核对中…' : '开始核对'}
        </button>
      </form>

      {error && (
        <div className="tax-comparison-page__error" role="alert" data-testid="error">
          <strong>[{error.code}]</strong> {error.message}
        </div>
      )}

      {result && (
        <section className="tax-comparison-page__result" data-testid="result">
          <div className="tax-comparison-page__summary">
            <span>报价单：{result.quotationNo}</span>
            <span>币种：{result.currency}</span>
            <span data-testid="consistency">
              {result.consistent ? '核对一致' : `存在不一致行：${result.mismatchedLines.join(', ')}`}
            </span>
          </div>

          <table className="tax-comparison-page__table">
            <thead>
              <tr>
                <th>行号</th>
                <th>名称</th>
                <th>数量</th>
                <th>不含税单价</th>
                <th>税率</th>
                <th>不含税金额</th>
                <th>税额</th>
                <th>含税金额</th>
                <th>状态</th>
              </tr>
            </thead>
            <tbody>
              {result.lines.map((line) => {
                const bad = result.mismatchedLines.includes(line.lineNo);
                return (
                  <tr key={line.lineNo} className={bad ? 'is-mismatched' : ''}>
                    <td>{line.lineNo}</td>
                    <td>{line.itemName}</td>
                    <td>{line.quantity}</td>
                    <td>{formatMoney(line.unitPriceExclTax, result.currency)}</td>
                    <td>{(line.taxRate * 100).toFixed(2)}%</td>
                    <td>{formatMoney(line.amountExclTax, result.currency)}</td>
                    <td>{formatMoney(line.taxAmount, result.currency)}</td>
                    <td>{formatMoney(line.amountInclTax, result.currency)}</td>
                    <td>{bad ? '不一致' : '一致'}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={5}>合计</td>
                <td>{formatMoney(result.totals.amountExclTax, result.currency)}</td>
                <td>{formatMoney(result.totals.taxAmount, result.currency)}</td>
                <td>{formatMoney(result.totals.amountInclTax, result.currency)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </section>
      )}
    </div>
  );
};

export default TaxComparisonPage;
