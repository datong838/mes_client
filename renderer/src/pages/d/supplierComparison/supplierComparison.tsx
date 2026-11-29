import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface SupplierQuote {
  supplierId: string;
  supplierName: string;
  materialCode: string;
  materialName: string;
  unitPrice: number;
  currency: string;
  leadTimeDays: number;
  moq: number;
  validUntil: string;
}

export interface ComparisonRow {
  materialCode: string;
  materialName: string;
  quotes: SupplierQuote[];
  bestSupplierId: string | null;
  lowestPrice: number | null;
  highestPrice: number | null;
  spread: number | null;
}

export interface ApiError {
  code: string;
  message: string;
}

export interface HttpClientLike {
  get<T>(url: string, params?: Record<string, string | number>): Promise<T>;
}

export const ERROR_CODES = {
  INVALID_INPUT: 'INVALID_INPUT',
  EMPTY_MATERIAL_CODES: 'EMPTY_MATERIAL_CODES',
  EMPTY_SUPPLIER_IDS: 'EMPTY_SUPPLIER_IDS',
  INVALID_QUOTE: 'INVALID_QUOTE',
  API_FAILURE: 'API_FAILURE',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export interface ComparisonQuery {
  materialCodes: string[];
  supplierIds: string[];
}

function isApiError<T>(v: T | ApiError): v is ApiError {
  return (
    typeof v === 'object' &&
    v !== null &&
    typeof (v as { code?: unknown }).code === 'string' &&
    typeof (v as { message?: unknown }).message === 'string'
  );
}

function makeError(code: ErrorCode, message: string): ApiError {
  return { code, message };
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

function toStringArray(v: unknown): string[] | null {
  if (!Array.isArray(v)) {
    return null;
  }
  const out: string[] = [];
  for (const item of v) {
    if (!isNonEmptyString(item)) {
      return null;
    }
    out.push(item.trim());
  }
  return out;
}

export function validateQuery(input: unknown): ComparisonQuery {
  if (input == null || typeof input !== 'object') {
    throw makeError(ERROR_CODES.INVALID_INPUT, 'query must be an object');
  }
  const raw = input as { materialCodes?: unknown; supplierIds?: unknown };
  const materialCodes = toStringArray(raw.materialCodes);
  if (materialCodes === null) {
    throw makeError(ERROR_CODES.INVALID_INPUT, 'materialCodes must be a string array');
  }
  if (materialCodes.length === 0) {
    throw makeError(ERROR_CODES.EMPTY_MATERIAL_CODES, 'materialCodes must not be empty');
  }
  const supplierIds = toStringArray(raw.supplierIds);
  if (supplierIds === null) {
    throw makeError(ERROR_CODES.INVALID_INPUT, 'supplierIds must be a string array');
  }
  if (supplierIds.length === 0) {
    throw makeError(ERROR_CODES.EMPTY_SUPPLIER_IDS, 'supplierIds must not be empty');
  }
  return { materialCodes, supplierIds };
}

function isSupplierQuote(v: unknown): v is SupplierQuote {
  if (v == null || typeof v !== 'object') {
    return false;
  }
  const q = v as Record<string, unknown>;
  return (
    typeof q.supplierId === 'string' &&
    typeof q.supplierName === 'string' &&
    typeof q.materialCode === 'string' &&
    typeof q.materialName === 'string' &&
    typeof q.unitPrice === 'number' &&
    typeof q.currency === 'string' &&
    typeof q.leadTimeDays === 'number' &&
    typeof q.moq === 'number' &&
    typeof q.validUntil === 'string'
  );
}

export function buildComparisonRows(quotes: SupplierQuote[]): ComparisonRow[] {
  if (!Array.isArray(quotes)) {
    throw makeError(ERROR_CODES.INVALID_INPUT, 'quotes must be an array');
  }
  const groups = new Map<string, SupplierQuote[]>();
  for (const quote of quotes) {
    if (!isSupplierQuote(quote)) {
      throw makeError(ERROR_CODES.INVALID_QUOTE, 'invalid quote entry');
    }
    const list = groups.get(quote.materialCode);
    if (list) {
      list.push(quote);
    } else {
      groups.set(quote.materialCode, [quote]);
    }
  }
  const rows: ComparisonRow[] = [];
  for (const [materialCode, group] of groups) {
    const sorted = [...group].sort((a, b) => a.unitPrice - b.unitPrice);
    const prices = sorted.map((q) => q.unitPrice);
    const lowestPrice = prices.length > 0 ? prices[0] : null;
    const highestPrice = prices.length > 0 ? prices[prices.length - 1] : null;
    const spread =
      lowestPrice !== null && highestPrice !== null ? highestPrice - lowestPrice : null;
    const best = sorted.length > 0 ? sorted[0] : null;
    rows.push({
      materialCode,
      materialName: sorted.length > 0 ? sorted[0].materialName : materialCode,
      quotes: sorted,
      bestSupplierId: best ? best.supplierId : null,
      lowestPrice,
      highestPrice,
      spread,
    });
  }
  rows.sort((a, b) => a.materialCode.localeCompare(b.materialCode));
  return rows;
}

export interface SupplierComparisonService {
  compare(input: unknown): Promise<ComparisonRow[]>;
}

export function createSupplierComparisonService(http: HttpClientLike): SupplierComparisonService {
  return {
    async compare(input: unknown): Promise<ComparisonRow[]> {
      const query = validateQuery(input);
      let raw: unknown;
      try {
        raw = await http.get<unknown>('/api/tnet/supplier-comparison', {
          materialCodes: query.materialCodes.join(','),
          supplierIds: query.supplierIds.join(','),
        });
      } catch (err) {
        if (isApiError(err)) {
          throw err;
        }
        const message = err instanceof Error ? err.message : 'request failed';
        throw makeError(ERROR_CODES.API_FAILURE, message);
      }
      if (raw == null || typeof raw !== 'object') {
        throw makeError(ERROR_CODES.API_FAILURE, 'invalid response payload');
      }
      const payload = raw as { quotes?: unknown };
      if (!Array.isArray(payload.quotes)) {
        throw makeError(ERROR_CODES.API_FAILURE, 'response missing quotes array');
      }
      const quotes: SupplierQuote[] = [];
      for (const item of payload.quotes) {
        if (!isSupplierQuote(item)) {
          throw makeError(ERROR_CODES.INVALID_QUOTE, 'invalid quote in response');
        }
        quotes.push(item);
      }
      return buildComparisonRows(quotes);
    },
  };
}

export interface SupplierComparisonPageProps {
  service: SupplierComparisonService;
  initialMaterialCodes?: string[];
  initialSupplierIds?: string[];
}

function formatPrice(value: number | null, currency: string): string {
  if (value === null) {
    return '-';
  }
  return `${value.toFixed(2)} ${currency}`;
}

export function SupplierComparisonPage(props: SupplierComparisonPageProps): JSX.Element {
  const { service, initialMaterialCodes, initialSupplierIds } = props;
  const [materialCodesText, setMaterialCodesText] = useState<string>(
    (initialMaterialCodes ?? []).join(','),
  );
  const [supplierIdsText, setSupplierIdsText] = useState<string>(
    (initialSupplierIds ?? []).join(','),
  );
  const [rows, setRows] = useState<ComparisonRow[]>([]);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const parseList = useCallback((text: string): string[] => {
    return text
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
  }, []);

  const runCompare = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const result = await service.compare({
        materialCodes: parseList(materialCodesText),
        supplierIds: parseList(supplierIdsText),
      });
      setRows(result);
    } catch (err) {
      if (isApiError(err)) {
        setError(err);
      } else {
        const message = err instanceof Error ? err.message : 'unknown error';
        setError(makeError(ERROR_CODES.API_FAILURE, message));
      }
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [service, materialCodesText, supplierIdsText, parseList]);

  useEffect(() => {
    if ((initialMaterialCodes ?? []).length > 0 && (initialSupplierIds ?? []).length > 0) {
      void runCompare();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const summary = useMemo(() => {
    return { rowCount: rows.length };
  }, [rows]);

  return (
    <div className="supplier-comparison-page" data-testid="supplier-comparison-page">
      <h1>供应商报价比较</h1>
      <div className="supplier-comparison-form">
        <label>
          物料编码（逗号分隔）
          <input
            type="text"
            value={materialCodesText}
            onChange={(e) => setMaterialCodesText(e.target.value)}
            data-testid="material-codes-input"
          />
        </label>
        <label>
          供应商 ID（逗号分隔）
          <input
            type="text"
            value={supplierIdsText}
            onChange={(e) => setSupplierIdsText(e.target.value)}
            data-testid="supplier-ids-input"
          />
        </label>
        <button type="button" onClick={() => void runCompare()} disabled={loading}>
          {loading ? '比较中…' : '开始比较'}
        </button>
      </div>
      {error ? (
        <div className="supplier-comparison-error" role="alert" data-testid="error-banner">
          [{error.code}] {error.message}
        </div>
      ) : null}
      <div className="supplier-comparison-summary">共 {summary.rowCount} 个物料</div>
      <table className="supplier-comparison-table">
        <thead>
          <tr>
            <th>物料编码</th>
            <th>物料名称</th>
            <th>供应商</th>
            <th>单价</th>
            <th>交期(天)</th>
            <th>MOQ</th>
            <th>有效期</th>
            <th>最优</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={8}>暂无数据</td>
            </tr>
          ) : (
            rows.flatMap((row) =>
              row.quotes.map((quote, idx) => (
                <tr key={`${row.materialCode}-${quote.supplierId}`}>
                  {idx === 0 ? (
                    <>
                      <td rowSpan={row.quotes.length}>{row.materialCode}</td>
                      <td rowSpan={row.quotes.length}>{row.materialName}</td>
                    </>
                  ) : null}
                  <td>{quote.supplierName}</td>
                  <td>{formatPrice(quote.unitPrice, quote.currency)}</td>
                  <td>{quote.leadTimeDays}</td>
                  <td>{quote.moq}</td>
                  <td>{quote.validUntil}</td>
                  <td>{row.bestSupplierId === quote.supplierId ? '★' : ''}</td>
                </tr>
              )),
            )
          )}
        </tbody>
      </table>
    </div>
  );
}

export default SupplierComparisonPage;
