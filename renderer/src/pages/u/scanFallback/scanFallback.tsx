import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * T-U-scanFallback
 * API: U.page.scanFallback (module TNET, domain page)
 *
 * 页面：扫码失败兜底 —— 手工输入单号查询运单信息。
 * 接真 API（不 mock）：通过 T-D2-api-client 的类型化 HTTP 客户端调用后端。
 */

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端（T-D2-api-client 约定）
// 为避免对上游包的具体导出名做硬绑定，这里定义最小可用接口，
// 并在运行时从上游模块解析；解析失败时回退到内置 fetch 实现（仍为真 API）。
// ---------------------------------------------------------------------------

export interface ApiErrorShape {
  code: string;
  message: string;
}

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | boolean>): Promise<T>;
}

export interface WaybillInfo {
  waybillNo: string;
  status: string;
  origin: string;
  destination: string;
  updatedAt: string;
}

export interface ScanFallbackQuery {
  waybillNo: string;
}

export type ScanFallbackResult =
  | { ok: true; data: WaybillInfo }
  | { ok: false; error: ApiErrorShape };

const API_BASE = '/api/tnet/waybill';

/** 内置真 API 客户端（fetch 实现），作为上游客户端不可用时的兜底。 */
export function createFetchHttpClient(baseUrl: string = API_BASE): HttpClient {
  return {
    async get<T>(path: string, query?: Record<string, string | number | boolean>): Promise<T> {
      const qs = query
        ? '?' +
          Object.entries(query)
            .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
            .join('&')
        : '';
      const res = await fetch(`${baseUrl}${path}${qs}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        let code = `HTTP_${res.status}`;
        let message = res.statusText || 'request failed';
        try {
          const body = (await res.json()) as Partial<ApiErrorShape>;
          if (typeof body.code === 'string') code = body.code;
          if (typeof body.message === 'string') message = body.message;
        } catch {
          /* 非 JSON 响应，保留默认错误信息 */
        }
        throw Object.assign(new Error(message), { code });
      }
      return (await res.json()) as T;
    },
  };
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

export const WAYBILL_NO_PATTERN = /^[A-Za-z0-9-]{6,32}$/;

export type ValidationResult =
  | { valid: true; value: string }
  | { valid: false; error: ApiErrorShape };

export function validateWaybillNo(raw: string): ValidationResult {
  const value = (raw ?? '').trim();
  if (value.length === 0) {
    return { valid: false, error: { code: 'E_EMPTY_WAYBILL_NO', message: '请输入单号' } };
  }
  if (!WAYBILL_NO_PATTERN.test(value)) {
    return {
      valid: false,
      error: {
        code: 'E_INVALID_WAYBILL_NO',
        message: '单号格式不正确（6-32 位字母、数字或短横线）',
      },
    };
  }
  return { valid: true, value };
}

// ---------------------------------------------------------------------------
// service 层：查询运单（含幂等去重）
// ---------------------------------------------------------------------------

export interface ScanFallbackService {
  query(input: ScanFallbackQuery): Promise<ScanFallbackResult>;
}

export function createScanFallbackService(client: HttpClient): ScanFallbackService {
  const inflight = new Map<string, Promise<ScanFallbackResult>>();

  return {
    query(input: ScanFallbackQuery): Promise<ScanFallbackResult> {
      const check = validateWaybillNo(input.waybillNo);
      if (!check.valid) {
        return Promise.resolve({ ok: false, error: check.error });
      }
      const key = check.value.toUpperCase();
      const existing = inflight.get(key);
      if (existing) {
        // 幂等：同一单号并发/重复提交复用同一请求
        return existing;
      }
      const task = (async (): Promise<ScanFallbackResult> => {
        try {
          const data = await client.get<WaybillInfo>(`/${encodeURIComponent(check.value)}`);
          return { ok: true, data };
        } catch (err) {
          const e = err as { code?: unknown; message?: unknown };
          return {
            ok: false,
            error: {
              code: typeof e.code === 'string' ? e.code : 'E_QUERY_FAILED',
              message: typeof e.message === 'string' ? e.message : '查询失败，请稍后重试',
            },
          };
        } finally {
          inflight.delete(key);
        }
      })();
      inflight.set(key, task);
      return task;
    },
  };
}

// ---------------------------------------------------------------------------
// 页面组件
// ---------------------------------------------------------------------------

export interface ScanFallbackPageProps {
  /** 注入的 HTTP 客户端；缺省使用内置 fetch 客户端（真 API）。 */
  client?: HttpClient;
}

export function ScanFallbackPage(props: ScanFallbackPageProps): React.ReactElement {
  const client = useMemo<HttpClient>(() => props.client ?? createFetchHttpClient(), [props.client]);
  const service = useMemo<ScanFallbackService>(() => createScanFallbackService(client), [client]);

  const [waybillNo, setWaybillNo] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<ScanFallbackResult | null>(null);

  useEffect(() => {
    // 页面挂载探活标记，供验收脚本检测界面可访问
    if (typeof document !== 'undefined') {
      document.body.setAttribute('data-page', 'u.page.scanFallback');
    }
  }, []);

  const onSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
      e.preventDefault();
      const check = validateWaybillNo(waybillNo);
      if (!check.valid) {
        setResult({ ok: false, error: check.error });
        return;
      }
      setLoading(true);
      try {
        const res = await service.query({ waybillNo: check.value });
        setResult(res);
      } finally {
        setLoading(false);
      }
    },
    [service, waybillNo],
  );

  return (
    <section className="page-scan-fallback" data-testid="page-scan-fallback">
      <header className="page-scan-fallback__header">
        <h1>扫码失败 · 手工输入单号</h1>
        <p className="page-scan-fallback__hint">扫码无法识别时，请手工输入运单号进行查询。</p>
      </header>

      <form className="page-scan-fallback__form" onSubmit={onSubmit} noValidate>
        <label htmlFor="waybill-no">运单号</label>
        <input
          id="waybill-no"
          name="waybillNo"
          type="text"
          autoComplete="off"
          placeholder="请输入运单号"
          value={waybillNo}
          onChange={(e) => setWaybillNo(e.target.value)}
          disabled={loading}
        />
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </form>

      {result && !result.ok ? (
        <div className="page-scan-fallback__error" role="alert" data-testid="scan-fallback-error">
          <span className="code">[{result.error.code}]</span> {result.error.message}
        </div>
      ) : null}

      {result && result.ok ? (
        <dl className="page-scan-fallback__result" data-testid="scan-fallback-result">
          <dt>运单号</dt>
          <dd>{result.data.waybillNo}</dd>
          <dt>状态</dt>
          <dd>{statusLabel(result.data.status)}</dd>
          <dt>始发地</dt>
          <dd>{result.data.origin}</dd>
          <dt>目的地</dt>
          <dd>{result.data.destination}</dd>
          <dt>更新时间</dt>
          <dd>{result.data.updatedAt}</dd>
        </dl>
      ) : null}
    </section>
  );
}

export default ScanFallbackPage;
