import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-designForms
 * 模块 TNET / 域 page —— 报价明细查看与预览
 *
 * 依赖约定：
 *  - T-D2-api-client: 类型化 HTTP 客户端接真 API（通过注入的 apiClient 使用，不 mock）
 *  - T-D1-shell: 桌面壳（main/preload），本页不直接依赖
 *  - T-F1-workbench-home: 工作台首页框架
 */

export interface QuoteLineItem {
  id: string;
  sku: string;
  name: string;
  spec: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  remark?: string;
}

export interface QuoteDetail {
  quoteId: string;
  quoteNo: string;
  customerName: string;
  currency: string;
  status: 'draft' | 'submitted' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt: string;
  totalAmount: number;
  items: QuoteLineItem[];
}

export interface ApiResult<T> {
  code: number;
  message: string;
  data: T;
}

export interface TypedHttpClient {
  get<T>(path: string, params?: Record<string, string | number | boolean>): Promise<ApiResult<T>>;
}

export type DesignFormsErrorCode =
  | 'INVALID_QUOTE_ID'
  | 'NETWORK_ERROR'
  | 'API_ERROR'
  | 'EMPTY_RESULT';

export interface DesignFormsError {
  code: DesignFormsErrorCode;
  message: string;
}

export interface DesignFormsProps {
  apiClient: TypedHttpClient;
  quoteId: string;
  onBack?: () => void;
}

const QUOTE_DETAIL_PATH = '/api/tnet/page/quote/detail';

/** 入参校验：quoteId 必须为非空字符串且仅含安全字符 */
export function validateQuoteId(quoteId: unknown): DesignFormsError | null {
  if (typeof quoteId !== 'string' || quoteId.trim().length === 0) {
    return { code: 'INVALID_QUOTE_ID', message: '报价单号不能为空' };
  }
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(quoteId.trim())) {
    return { code: 'INVALID_QUOTE_ID', message: '报价单号格式非法' };
  }
  return null;
}

/** 金额格式化 */
export function formatMoney(value: number, currency: string): string {
  const safe = Number.isFinite(value) ? value : 0;
  const fixed = safe.toFixed(2);
  const [intPart, decPart] = fixed.split('.');
  const withSep = (intPart ?? '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${currency} ${withSep}.${decPart ?? '00'}`;
}

/** 汇总金额（以明细为准，避免后端 total 与明细不一致时展示错误） */
export function sumItems(items: readonly QuoteLineItem[]): number {
  return items.reduce((acc, it) => acc + (Number.isFinite(it.amount) ? it.amount : 0), 0);
}

/** 业务层：拉取报价明细（repo + service 合并，接真 API） */
export async function fetchQuoteDetail(
  apiClient: TypedHttpClient,
  quoteId: string,
): Promise<{ ok: true; data: QuoteDetail } | { ok: false; error: DesignFormsError }> {
  const invalid = validateQuoteId(quoteId);
  if (invalid) {
    return { ok: false, error: invalid };
  }
  try {
    const res = await apiClient.get<QuoteDetail>(QUOTE_DETAIL_PATH, { quoteId: quoteId.trim() });
    if (!res || typeof res !== 'object') {
      return { ok: false, error: { code: 'API_ERROR', message: '接口返回为空' } };
    }
    if (res.code !== 0) {
      return {
        ok: false,
        error: { code: 'API_ERROR', message: res.message || `接口错误码 ${res.code}` },
      };
    }
    if (!res.data || !Array.isArray(res.data.items)) {
      return { ok: false, error: { code: 'EMPTY_RESULT', message: '未查询到报价明细' } };
    }
    return { ok: true, data: res.data };
  } catch (err) {
    const message = err instanceof Error ? err.message : '网络异常';
    return { ok: false, error: { code: 'NETWORK_ERROR', message } };
  }
}

export const DesignFormsPage: React.FC<DesignFormsProps> = ({ apiClient, quoteId, onBack }) => {
  const [detail, setDetail] = useState<QuoteDetail | null>(null);
  const [error, setError] = useState<DesignFormsError | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [previewMode, setPreviewMode] = useState<boolean>(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await fetchQuoteDetail(apiClient, quoteId);
    if (result.ok) {
      setDetail(result.data);
    } else {
      setDetail(null);
      setError(result.error);
    }
    setLoading(false);
  }, [apiClient, quoteId]);

  useEffect(() => {
    void load();
  }, [load]);

  const total = useMemo(() => (detail ? sumItems(detail.items) : 0), [detail]);

  if (loading) {
    return (
      <div className="design-forms-page" data-testid="design-forms-loading">
        正在加载报价明细…
      </div>
    );
  }

  if (error) {
    return (
      <div className="design-forms-page" data-testid="design-forms-error">
        <p>{`[${error.code}] ${error.message}`}</p>
        <button type="button" onClick={() => void load()}>
          重试
        </button>
        {onBack ? (
          <button type="button" onClick={onBack}>
            返回
          </button>
        ) : null}
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="design-forms-page" data-testid="design-forms-empty">
        暂无报价明细
      </div>
    );
  }

  return (
    <div className="design-forms-page" data-testid="design-forms-page">
      <header className="design-forms-header">
        <h2>{`报价单 ${detail.quoteNo}`}</h2>
        <div className="design-forms-meta">
          <span>{`客户：${detail.customerName}`}</span>
          <span>{`状态：${detail.status}`}</span>
          <span>{`更新时间：${detail.updatedAt}`}</span>
        </div>
        <div className="design-forms-actions">
          <button type="button" onClick={() => setPreviewMode((v) => !v)}>
            {previewMode ? '退出预览' : '预览'}
          </button>
          {onBack ? (
            <button type="button" onClick={onBack}>
              返回
            </button>
          ) : null}
        </div>
      </header>

      <table className="design-forms-table" data-testid="design-forms-table">
        <thead>
          <tr>
            <th>序号</th>
            <th>SKU</th>
            <th>名称</th>
            <th>规格</th>
            <th>单位</th>
            <th>数量</th>
            <th>单价</th>
            <th>金额</th>
            <th>备注</th>
          </tr>
        </thead>
        <tbody>
          {detail.items.map((item, idx) => (
            <tr key={item.id} data-testid={`design-forms-row-${item.id}`}>
              <td>{idx + 1}</td>
              <td>{item.sku}</td>
              <td>{item.name}</td>
              <td>{item.spec}</td>
              <td>{item.unit}</td>
              <td>{item.quantity}</td>
              <td>{formatMoney(item.unitPrice, detail.currency)}</td>
              <td>{formatMoney(item.amount, detail.currency)}</td>
              <td>{item.remark ?? ''}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={7}>合计</td>
            <td data-testid="design-forms-total">{formatMoney(total, detail.currency)}</td>
            <td />
          </tr>
        </tfoot>
      </table>

      {previewMode ? (
        <section className="design-forms-preview" data-testid="design-forms-preview">
          <h3>预览</h3>
          <p>{`报价单号：${detail.quoteNo}`}</p>
          <p>{`客户：${detail.customerName}`}</p>
          <p>{`明细条数：${detail.items.length}`}</p>
          <p>{`合计金额：${formatMoney(total, detail.currency)}`}</p>
        </section>
      ) : null}
    </div>
  );
};

export default DesignFormsPage;
