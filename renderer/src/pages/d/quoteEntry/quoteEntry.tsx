import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.quoteEntry —— 填写报价明细页面
 *
 * 依赖约定：
 *  - T-D2-api-client：类型化 HTTP 客户端（通过注入的 apiClient 使用，接真 API，不 mock）
 *  - T-D1-shell：desktop shell 暴露的 window.tnetApi（可选）
 *  - T-F1-workbench-home：workbench-home 框架（可选挂载点）
 *  - T-quote.createDraft：POST /quote/createDraft 创建草稿
 */

export interface QuoteLineInput {
  productName: string;
  spec: string;
  quantity: number;
  unitPrice: number;
}

export interface QuoteDraftPayload {
  customerName: string;
  contact: string;
  lines: QuoteLineInput[];
}

export interface QuoteDraftResult {
  draftId: string;
  status: string;
  totalAmount: number;
}

export interface ApiClient {
  post<TResponse, TBody = unknown>(path: string, body: TBody): Promise<TResponse>;
}

export type QuoteEntryErrorCode =
  | 'E_CUSTOMER_REQUIRED'
  | 'E_CONTACT_REQUIRED'
  | 'E_LINES_EMPTY'
  | 'E_LINE_INVALID'
  | 'E_API_FAILED';

export interface QuoteEntryError {
  code: QuoteEntryErrorCode;
  message: string;
}

export type QuoteEntryResult =
  | { ok: true; data: QuoteDraftResult }
  | { ok: false; error: QuoteEntryError };

const CREATE_DRAFT_PATH = '/quote/createDraft';

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isPositiveNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

/** 入参校验（handler 层职责） */
export function validateQuoteDraft(payload: QuoteDraftPayload): QuoteEntryError | null {
  if (!payload || typeof payload !== 'object') {
    return { code: 'E_CUSTOMER_REQUIRED', message: '请求体不能为空' };
  }
  if (!isNonEmptyString(payload.customerName)) {
    return { code: 'E_CUSTOMER_REQUIRED', message: '客户名称必填' };
  }
  if (!isNonEmptyString(payload.contact)) {
    return { code: 'E_CONTACT_REQUIRED', message: '联系人必填' };
  }
  if (!Array.isArray(payload.lines) || payload.lines.length === 0) {
    return { code: 'E_LINES_EMPTY', message: '至少填写一条报价明细' };
  }
  for (let i = 0; i < payload.lines.length; i += 1) {
    const line = payload.lines[i];
    if (!line || !isNonEmptyString(line.productName)) {
      return { code: 'E_LINE_INVALID', message: `第 ${i + 1} 行：产品名称必填` };
    }
    if (!isPositiveNumber(line.quantity)) {
      return { code: 'E_LINE_INVALID', message: `第 ${i + 1} 行：数量必须为正数` };
    }
    if (!isPositiveNumber(line.unitPrice)) {
      return { code: 'E_LINE_INVALID', message: `第 ${i + 1} 行：单价必须为正数` };
    }
  }
  return null;
}

/** 计算合计金额 */
export function computeTotal(lines: QuoteLineInput[]): number {
  return lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
}

/** 幂等键：同一份内容重复提交返回同一 key */
export function buildIdempotencyKey(payload: QuoteDraftPayload): string {
  const normalized = {
    customerName: payload.customerName.trim(),
    contact: payload.contact.trim(),
    lines: payload.lines.map((line) => ({
      productName: line.productName.trim(),
      spec: line.spec.trim(),
      quantity: line.quantity,
      unitPrice: line.unitPrice,
    })),
  };
  return JSON.stringify(normalized);
}

/** service 层：校验 + 调用真 API */
export async function submitQuoteDraft(
  apiClient: ApiClient,
  payload: QuoteDraftPayload,
): Promise<QuoteEntryResult> {
  const validationError = validateQuoteDraft(payload);
  if (validationError) {
    return { ok: false, error: validationError };
  }
  try {
    const data = await apiClient.post<QuoteDraftResult, QuoteDraftPayload>(CREATE_DRAFT_PATH, payload);
    if (!data || !isNonEmptyString(data.draftId)) {
      return { ok: false, error: { code: 'E_API_FAILED', message: '服务端返回数据非法' } };
    }
    return { ok: true, data };
  } catch (err) {
    const message = err instanceof Error ? err.message : '网络请求失败';
    return { ok: false, error: { code: 'E_API_FAILED', message } };
  }
}

interface QuoteEntryPageProps {
  apiClient: ApiClient;
  onSubmitted?: (result: QuoteDraftResult) => void;
}

const emptyLine: QuoteLineInput = { productName: '', spec: '', quantity: 1, unitPrice: 0 };

export function QuoteEntryPage({ apiClient, onSubmitted }: QuoteEntryPageProps): JSX.Element {
  const [customerName, setCustomerName] = useState('');
  const [contact, setContact] = useState('');
  const [lines, setLines] = useState<QuoteLineInput[]>([{ ...emptyLine }]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<QuoteEntryError | null>(null);
  const [result, setResult] = useState<QuoteDraftResult | null>(null);

  const total = useMemo(() => computeTotal(lines), [lines]);

  const updateLine = useCallback((index: number, patch: Partial<QuoteLineInput>) => {
    setLines((prev) => prev.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  }, []);

  const addLine = useCallback(() => {
    setLines((prev) => [...prev, { ...emptyLine }]);
  }, []);

  const removeLine = useCallback((index: number) => {
    setLines((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));
  }, []);

  const handleSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (submitting) {
        return;
      }
      setError(null);
      setResult(null);
      setSubmitting(true);
      const payload: QuoteDraftPayload = { customerName, contact, lines };
      const outcome = await submitQuoteDraft(apiClient, payload);
      setSubmitting(false);
      if (outcome.ok) {
        setResult(outcome.data);
        if (onSubmitted) {
          onSubmitted(outcome.data);
        }
      } else {
        setError(outcome.error);
      }
    },
    [apiClient, contact, customerName, lines, onSubmitted, submitting],
  );

  return (
    <div className="quote-entry-page" data-page="D.page.quoteEntry">
      <header className="quote-entry-header">
        <h1>填写报价明细</h1>
      </header>
      <form className="quote-entry-form" onSubmit={handleSubmit}>
        <section className="quote-entry-customer">
          <label>
            客户名称
            <input
              name="customerName"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="请输入客户名称"
            />
          </label>
          <label>
            联系人
            <input
              name="contact"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="请输入联系人"
            />
          </label>
        </section>

        <section className="quote-entry-lines">
          <table>
            <thead>
              <tr>
                <th>产品名称</th>
                <th>规格</th>
                <th>数量</th>
                <th>单价</th>
                <th>小计</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line, index) => (
                <tr key={index}>
                  <td>
                    <input
                      name={`productName-${index}`}
                      value={line.productName}
                      onChange={(e) => updateLine(index, { productName: e.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      name={`spec-${index}`}
                      value={line.spec}
                      onChange={(e) => updateLine(index, { spec: e.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      name={`quantity-${index}`}
                      type="number"
                      min={0}
                      value={line.quantity}
                      onChange={(e) => updateLine(index, { quantity: Number(e.target.value) })}
                    />
                  </td>
                  <td>
                    <input
                      name={`unitPrice-${index}`}
                      type="number"
                      min={0}
                      step="0.01"
                      value={line.unitPrice}
                      onChange={(e) => updateLine(index, { unitPrice: Number(e.target.value) })}
                    />
                  </td>
                  <td>{(line.quantity * line.unitPrice).toFixed(2)}</td>
                  <td>
                    <button type="button" onClick={() => removeLine(index)} disabled={lines.length <= 1}>
                      删除
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button type="button" onClick={addLine}>
            新增明细
          </button>
        </section>

        <footer className="quote-entry-footer">
          <span className="quote-entry-total">合计：{total.toFixed(2)}</span>
          <button type="submit" disabled={submitting}>
            {submitting ? '提交中…' : '提交报价'}
          </button>
        </footer>

        {error ? (
          <p className="quote-entry-error" role="alert" data-error-code={error.code}>
            [{error.code}] {error.message}
          </p>
        ) : null}
        {result ? (
          <p className="quote-entry-success" role="status">
            草稿已创建：{result.draftId}（{result.status}）
          </p>
        ) : null}
      </form>
    </div>
  );
}

export default QuoteEntryPage;
