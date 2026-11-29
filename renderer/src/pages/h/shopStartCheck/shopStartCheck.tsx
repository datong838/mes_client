import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-H-shopStartCheck
 * API: H.page.shopStartCheck (module TNET, domain page)
 *
 * 生产开工前核对页面。
 * 通过类型化 HTTP 客户端（T-D2-api-client）调用真实 API，不做 mock。
 */

export interface ShopStartCheckItem {
  id: string;
  name: string;
  required: boolean;
  checked: boolean;
  remark?: string;
}

export interface ShopStartCheckPayload {
  shopId: string;
  workOrderNo: string;
  operator: string;
  items: ShopStartCheckItem[];
}

export interface ShopStartCheckResult {
  checkId: string;
  passed: boolean;
  submittedAt: string;
  failedItems: string[];
}

export type ApiErrorCode =
  | 'INVALID_PARAM'
  | 'DUPLICATE_SUBMIT'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export interface ApiError {
  code: ApiErrorCode;
  message: string;
}

export interface HttpClient {
  post<TReq, TRes>(path: string, body: TReq): Promise<TRes>;
}

export const SHOP_START_CHECK_API = '/api/tnet/page/shopStartCheck';

export const DEFAULT_CHECK_ITEMS: ShopStartCheckItem[] = [
  { id: 'material', name: '物料齐套', required: true, checked: false },
  { id: 'equipment', name: '设备点检', required: true, checked: false },
  { id: 'safety', name: '安全防护', required: true, checked: false },
  { id: 'document', name: '工艺文件', required: true, checked: false },
  { id: 'environment', name: '现场环境', required: false, checked: false },
];

/** 输入校验：返回错误码或 null。 */
export function validatePayload(payload: ShopStartCheckPayload): ApiError | null {
  if (!payload || typeof payload !== 'object') {
    return { code: 'INVALID_PARAM', message: '请求体不能为空' };
  }
  if (!payload.shopId || payload.shopId.trim().length === 0) {
    return { code: 'INVALID_PARAM', message: 'shopId 不能为空' };
  }
  if (!payload.workOrderNo || payload.workOrderNo.trim().length === 0) {
    return { code: 'INVALID_PARAM', message: 'workOrderNo 不能为空' };
  }
  if (!payload.operator || payload.operator.trim().length === 0) {
    return { code: 'INVALID_PARAM', message: 'operator 不能为空' };
  }
  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    return { code: 'INVALID_PARAM', message: '核对项不能为空' };
  }
  const missingRequired = payload.items.filter((it) => it.required && !it.checked);
  if (missingRequired.length > 0) {
    return {
      code: 'INVALID_PARAM',
      message: `必检项未完成: ${missingRequired.map((it) => it.name).join(', ')}`,
    };
  }
  return null;
}

/** 幂等键：同一工单+门店+操作人视为同一次提交。 */
export function buildIdempotencyKey(payload: ShopStartCheckPayload): string {
  return `${payload.shopId}::${payload.workOrderNo}::${payload.operator}`;
}

export interface SubmitDeps {
  http: HttpClient;
  submittedKeys: Set<string>;
}

/** 业务编排：校验 -> 幂等 -> 调用真实 API。 */
export async function submitShopStartCheck(
  payload: ShopStartCheckPayload,
  deps: SubmitDeps,
): Promise<{ ok: true; data: ShopStartCheckResult } | { ok: false; error: ApiError }> {
  const invalid = validatePayload(payload);
  if (invalid) {
    return { ok: false, error: invalid };
  }
  const key = buildIdempotencyKey(payload);
  if (deps.submittedKeys.has(key)) {
    return {
      ok: false,
      error: { code: 'DUPLICATE_SUBMIT', message: '该工单已提交过开工核对，请勿重复提交' },
    };
  }
  try {
    const data = await deps.http.post<ShopStartCheckPayload, ShopStartCheckResult>(
      SHOP_START_CHECK_API,
      payload,
    );
    deps.submittedKeys.add(key);
    return { ok: true, data };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: { code: 'NETWORK_ERROR', message } };
  }
}

export interface ShopStartCheckPageProps {
  http: HttpClient;
  shopId: string;
  workOrderNo: string;
  operator: string;
  initialItems?: ShopStartCheckItem[];
}

export function ShopStartCheckPage(props: ShopStartCheckPageProps): React.ReactElement {
  const { http, shopId, workOrderNo, operator } = props;
  const [items, setItems] = useState<ShopStartCheckItem[]>(
    props.initialItems ?? DEFAULT_CHECK_ITEMS,
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [result, setResult] = useState<ShopStartCheckResult | null>(null);
  const submittedKeys = useMemo(() => new Set<string>(), []);

  const toggle = useCallback((id: string) => {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, checked: !it.checked } : it)),
    );
  }, []);

  const onSubmit = useCallback(async () => {
    setSubmitting(true);
    setError(null);
    const payload: ShopStartCheckPayload = { shopId, workOrderNo, operator, items };
    const res = await submitShopStartCheck(payload, { http, submittedKeys });
    if (res.ok) {
      setResult(res.data);
    } else {
      setError(res.error);
    }
    setSubmitting(false);
  }, [http, items, operator, shopId, submittedKeys, workOrderNo]);

  useEffect(() => {
    setItems(props.initialItems ?? DEFAULT_CHECK_ITEMS);
  }, [props.initialItems]);

  const allRequiredDone = items.filter((it) => it.required).every((it) => it.checked);

  return (
    <div className="shop-start-check-page" data-testid="shop-start-check-page">
      <header className="shop-start-check-header">
        <h1>生产开工前核对</h1>
        <div className="meta">
          <span>门店: {shopId}</span>
          <span>工单: {workOrderNo}</span>
          <span>操作人: {operator}</span>
        </div>
      </header>

      <ul className="check-list">
        {items.map((it) => (
          <li key={it.id} className={it.checked ? 'checked' : 'unchecked'}>
            <label>
              <input
                type="checkbox"
                checked={it.checked}
                onChange={() => toggle(it.id)}
                aria-label={it.name}
              />
              <span>{it.name}</span>
              {it.required ? <em className="required">*</em> : null}
            </label>
          </li>
        ))}
      </ul>

      {error ? (
        <div className="error" role="alert" data-testid="check-error">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {result ? (
        <div className="result" data-testid="check-result">
          核对完成：{result.passed ? '通过' : '未通过'}（单号 {result.checkId}）
        </div>
      ) : null}

      <footer className="actions">
        <button
          type="button"
          disabled={submitting || !allRequiredDone}
          onClick={onSubmit}
          data-testid="submit-btn"
        >
          {submitting ? '提交中…' : '提交核对'}
        </button>
      </footer>
    </div>
  );
}

export default ShopStartCheckPage;
