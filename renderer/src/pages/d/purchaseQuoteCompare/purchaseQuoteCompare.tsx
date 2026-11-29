import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface SupplierQuote {
  supplierId: string;
  supplierName: string;
  unitPrice: number;
  currency: string;
  leadTimeDays: number;
  moq: number;
  validUntil: string;
  remark?: string;
}

export interface PurchaseQuoteCompareItem {
  itemId: string;
  itemName: string;
  quantity: number;
  unit: string;
  quotes: SupplierQuote[];
}

export interface PurchaseQuoteCompareResponse {
  requestId: string;
  items: PurchaseQuoteCompareItem[];
}

export interface AdoptSupplierQuotationPayload {
  requestId: string;
  itemId: string;
  supplierId: string;
}

export interface AdoptSupplierQuotationResult {
  requestId: string;
  itemId: string;
  supplierId: string;
  adoptedAt: string;
}

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | boolean>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export type PageErrorCode =
  | 'INVALID_REQUEST_ID'
  | 'INVALID_ITEM_ID'
  | 'INVALID_SUPPLIER_ID'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export class PageError extends Error {
  readonly code: PageErrorCode;
  constructor(code: PageErrorCode, message: string) {
    super(message);
    this.name = 'PageError';
    this.code = code;
  }
}

export const PURCHASE_QUOTE_COMPARE_PATH = '/api/purchase/quote-compare';
export const ADOPT_SUPPLIER_QUOTATION_PATH = '/api/purchase/adopt-supplier-quotation';

function assertNonEmptyString(value: unknown, code: PageErrorCode, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new PageError(code, `${field} 不能为空`);
  }
  return value.trim();
}

export function validateRequestId(requestId: unknown): string {
  return assertNonEmptyString(requestId, 'INVALID_REQUEST_ID', 'requestId');
}

export function validateAdoptPayload(payload: AdoptSupplierQuotationPayload): AdoptSupplierQuotationPayload {
  if (payload === null || typeof payload !== 'object') {
    throw new PageError('INVALID_REQUEST_ID', 'payload 不能为空');
  }
  return {
    requestId: validateRequestId(payload.requestId),
    itemId: assertNonEmptyString(payload.itemId, 'INVALID_ITEM_ID', 'itemId'),
    supplierId: assertNonEmptyString(payload.supplierId, 'INVALID_SUPPLIER_ID', 'supplierId'),
  };
}

export async function fetchPurchaseQuoteCompare(
  client: HttpClient,
  requestId: string,
): Promise<PurchaseQuoteCompareResponse> {
  const safeRequestId = validateRequestId(requestId);
  try {
    const data = await client.get<PurchaseQuoteCompareResponse>(PURCHASE_QUOTE_COMPARE_PATH, {
      requestId: safeRequestId,
    });
    if (data === null || typeof data !== 'object' || !Array.isArray(data.items)) {
      throw new PageError('SERVER_ERROR', '服务端返回数据格式非法');
    }
    return data;
  } catch (err) {
    if (err instanceof PageError) {
      throw err;
    }
    throw new PageError('NETWORK_ERROR', err instanceof Error ? err.message : '网络请求失败');
  }
}

export async function adoptSupplierQuotation(
  client: HttpClient,
  payload: AdoptSupplierQuotationPayload,
): Promise<AdoptSupplierQuotationResult> {
  const safePayload = validateAdoptPayload(payload);
  try {
    const data = await client.post<AdoptSupplierQuotationResult>(ADOPT_SUPPLIER_QUOTATION_PATH, safePayload);
    if (data === null || typeof data !== 'object' || typeof data.adoptedAt !== 'string') {
      throw new PageError('SERVER_ERROR', '服务端返回数据格式非法');
    }
    return data;
  } catch (err) {
    if (err instanceof PageError) {
      throw err;
    }
    throw new PageError('NETWORK_ERROR', err instanceof Error ? err.message : '网络请求失败');
  }
}

export function findLowestQuote(quotes: SupplierQuote[]): SupplierQuote | null {
  if (!Array.isArray(quotes) || quotes.length === 0) {
    return null;
  }
  let lowest = quotes[0];
  for (const quote of quotes) {
    if (quote.unitPrice < lowest.unitPrice) {
      lowest = quote;
    }
  }
  return lowest;
}

export interface PurchaseQuoteComparePageProps {
  client: HttpClient;
  requestId: string;
  onAdopted?: (result: AdoptSupplierQuotationResult) => void;
}

export function PurchaseQuoteComparePage(props: PurchaseQuoteComparePageProps): JSX.Element {
  const { client, requestId, onAdopted } = props;
  const [data, setData] = useState<PurchaseQuoteCompareResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [adoptingKey, setAdoptingKey] = useState<string | null>(null);
  const [adoptedKeys, setAdoptedKeys] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchPurchaseQuoteCompare(client, requestId);
      setData(result);
    } catch (err) {
      setError(err instanceof PageError ? `${err.code}: ${err.message}` : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [client, requestId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAdopt = useCallback(
    async (itemId: string, supplierId: string) => {
      const key = `${itemId}::${supplierId}`;
      if (adoptingKey !== null || adoptedKeys[key]) {
        return;
      }
      setAdoptingKey(key);
      setError(null);
      try {
        const result = await adoptSupplierQuotation(client, { requestId, itemId, supplierId });
        setAdoptedKeys((prev) => ({ ...prev, [key]: true }));
        if (onAdopted) {
          onAdopted(result);
        }
      } catch (err) {
        setError(err instanceof PageError ? `${err.code}: ${err.message}` : '采纳失败');
      } finally {
        setAdoptingKey(null);
      }
    },
    [adoptingKey, adoptedKeys, client, requestId, onAdopted],
  );

  const items = useMemo<PurchaseQuoteCompareItem[]>(() => (data ? data.items : []), [data]);

  return (
    <div className="purchase-quote-compare-page" data-testid="purchase-quote-compare-page">
      <header className="purchase-quote-compare-header">
        <h1>采购报价对比</h1>
        <span className="request-id">询价单号：{requestId}</span>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </header>
      {error !== null ? (
        <div className="purchase-quote-compare-error" role="alert">
          {error}
        </div>
      ) : null}
      {items.length === 0 && !loading ? (
        <div className="purchase-quote-compare-empty">暂无报价数据</div>
      ) : null}
      <table className="purchase-quote-compare-table">
        <thead>
          <tr>
            <th>物料</th>
            <th>数量</th>
            <th>供应商</th>
            <th>单价</th>
            <th>币种</th>
            <th>交期(天)</th>
            <th>起订量</th>
            <th>有效期至</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const lowest = findLowestQuote(item.quotes);
            return item.quotes.map((quote, index) => {
              const key = `${item.itemId}::${quote.supplierId}`;
              const isLowest = lowest !== null && lowest.supplierId === quote.supplierId;
              const adopted = adoptedKeys[key] === true;
              return (
                <tr
                  key={key}
                  className={isLowest ? 'quote-row quote-row-lowest' : 'quote-row'}
                  data-testid={`quote-row-${item.itemId}-${quote.supplierId}`}
                >
                  {index === 0 ? (
                    <td rowSpan={item.quotes.length}>
                      {item.itemName}
                      <div className="item-id">{item.itemId}</div>
                    </td>
                  ) : null}
                  {index === 0 ? (
                    <td rowSpan={item.quotes.length}>
                      {item.quantity} {item.unit}
                    </td>
                  ) : null}
                  <td>{quote.supplierName}</td>
                  <td className={isLowest ? 'unit-price lowest' : 'unit-price'}>{quote.unitPrice}</td>
                  <td>{quote.currency}</td>
                  <td>{quote.leadTimeDays}</td>
                  <td>{quote.moq}</td>
                  <td>{quote.validUntil}</td>
                  <td>
                    <button
                      type="button"
                      disabled={adopted || adoptingKey !== null}
                      onClick={() => void handleAdopt(item.itemId, quote.supplierId)}
                    >
                      {adopted ? '已采纳' : adoptingKey === key ? '提交中…' : '采纳'}
                    </button>
                  </td>
                </tr>
              );
            });
          })}
        </tbody>
      </table>
    </div>
  );
}

export default PurchaseQuoteComparePage;
