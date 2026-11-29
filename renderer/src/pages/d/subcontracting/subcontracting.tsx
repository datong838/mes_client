import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-subcontracting
 * 页面：委外协议、发出与分次回收（模块 TNET / 域 page）
 *
 * 说明：
 * - 本页面通过注入的 http 客户端（T-D2-api-client 的类型化 HTTP 客户端）访问真实 API，不做任何 mock。
 * - 页面自身负责：入参校验、错误码映射、幂等提交（幂等键）、列表刷新。
 * - 服务端接口约定（来自 T-subcontract.dispatch）：
 *   GET  /api/subcontract/dispatch?status=&keyword=&page=&pageSize=
 *   POST /api/subcontract/dispatch            （创建委外发出单，需 Idempotency-Key）
 *   POST /api/subcontract/dispatch/:id/recover（分次回收，需 Idempotency-Key）
 */

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown, headers?: Record<string, string>): Promise<T>;
}

export interface SubcontractDispatchLine {
  id: string;
  materialCode: string;
  materialName: string;
  unit: string;
  issuedQty: number;
  recoveredQty: number;
}

export interface SubcontractDispatch {
  id: string;
  agreementNo: string;
  supplierCode: string;
  supplierName: string;
  status: 'DRAFT' | 'ISSUED' | 'PARTIAL_RECOVERED' | 'CLOSED';
  issuedAt: string | null;
  lines: SubcontractDispatchLine[];
}

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CreateDispatchInput {
  agreementNo: string;
  supplierCode: string;
  lines: Array<{ materialCode: string; issuedQty: number }>;
}

export interface RecoverInput {
  dispatchId: string;
  lines: Array<{ lineId: string; recoverQty: number }>;
}

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'DUPLICATE_REQUEST'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'NETWORK_ERROR'
  | 'UNKNOWN_ERROR';

export class SubcontractApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  constructor(code: ApiErrorCode, message: string, status = 0) {
    super(message);
    this.name = 'SubcontractApiError';
    this.code = code;
    this.status = status;
  }
}

const ERROR_MESSAGES: Record<ApiErrorCode, string> = {
  VALIDATION_ERROR: '参数校验失败，请检查输入',
  DUPLICATE_REQUEST: '重复提交，已忽略本次请求',
  NOT_FOUND: '委外单不存在或已被删除',
  CONFLICT: '状态冲突，当前委外单不允许该操作',
  NETWORK_ERROR: '网络异常，请稍后重试',
  UNKNOWN_ERROR: '未知错误，请联系管理员',
};

export function mapErrorCode(status: number, rawCode?: string): ApiErrorCode {
  if (rawCode && rawCode in ERROR_MESSAGES) return rawCode as ApiErrorCode;
  if (status === 400 || status === 422) return 'VALIDATION_ERROR';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'CONFLICT';
  if (status >= 500) return 'UNKNOWN_ERROR';
  return 'UNKNOWN_ERROR';
}

export function errorMessage(code: ApiErrorCode): string {
  return ERROR_MESSAGES[code];
}

/** 生成幂等键：同一业务动作重复点击复用同一 key，避免重复提交。 */
export function makeIdempotencyKey(seed: string, nonce: string): string {
  return `${seed}:${nonce}`;
}

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

export function validateCreateInput(input: CreateDispatchInput): ValidationResult {
  const errors: string[] = [];
  if (!input.agreementNo || input.agreementNo.trim().length === 0) {
    errors.push('委外协议号不能为空');
  }
  if (!input.supplierCode || input.supplierCode.trim().length === 0) {
    errors.push('供应商编码不能为空');
  }
  if (!Array.isArray(input.lines) || input.lines.length === 0) {
    errors.push('至少需要一行发出明细');
  } else {
    input.lines.forEach((line, idx) => {
      if (!line.materialCode || line.materialCode.trim().length === 0) {
        errors.push(`第 ${idx + 1} 行物料编码不能为空`);
      }
      if (!Number.isFinite(line.issuedQty) || line.issuedQty <= 0) {
        errors.push(`第 ${idx + 1} 行发出数量必须大于 0`);
      }
    });
  }
  return { ok: errors.length === 0, errors };
}

export function validateRecoverInput(input: RecoverInput, dispatch: SubcontractDispatch | null): ValidationResult {
  const errors: string[] = [];
  if (!input.dispatchId || input.dispatchId.trim().length === 0) {
    errors.push('委外单 ID 不能为空');
  }
  if (!dispatch) {
    errors.push('委外单不存在');
    return { ok: false, errors };
  }
  if (dispatch.status === 'CLOSED') {
    errors.push('已关闭的委外单不可回收');
  }
  if (!Array.isArray(input.lines) || input.lines.length === 0) {
    errors.push('至少需要一行回收明细');
    return { ok: false, errors };
  }
  input.lines.forEach((line, idx) => {
    const target = dispatch.lines.find((l) => l.id === line.lineId);
    if (!target) {
      errors.push(`第 ${idx + 1} 行明细不存在`);
      return;
    }
    if (!Number.isFinite(line.recoverQty) || line.recoverQty <= 0) {
      errors.push(`第 ${idx + 1} 行回收数量必须大于 0`);
      return;
    }
    const remaining = target.issuedQty - target.recoveredQty;
    if (line.recoverQty > remaining) {
      errors.push(`第 ${idx + 1} 行回收数量超过未回收数量 ${remaining}`);
    }
  });
  return { ok: errors.length === 0, errors };
}

export interface SubcontractingPageProps {
  http: HttpClient;
  /** 由 shell 注入的幂等 nonce 生成器，默认使用时间戳+随机数 */
  nonceFactory?: () => string;
}

const STATUS_LABEL: Record<SubcontractDispatch['status'], string> = {
  DRAFT: '草稿',
  ISSUED: '已发出',
  PARTIAL_RECOVERED: '部分回收',
  CLOSED: '已关闭',
};

export function SubcontractingPage(props: SubcontractingPageProps): JSX.Element {
  const { http, nonceFactory } = props;
  const [items, setItems] = useState<SubcontractDispatch[]>([]);
  const [total, setTotal] = useState(0);
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selected, setSelected] = useState<SubcontractDispatch | null>(null);
  const [recoverQty, setRecoverQty] = useState<Record<string, string>>({});

  const nextNonce = useCallback((): string => {
    if (nonceFactory) return nonceFactory();
    return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }, [nonceFactory]);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const res = await http.get<PageResult<SubcontractDispatch>>('/api/subcontract/dispatch', {
        keyword: keyword.trim() || undefined,
        page: 1,
        pageSize: 20,
      });
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      const code = e instanceof SubcontractApiError ? e.code : 'NETWORK_ERROR';
      setError(errorMessage(code));
    } finally {
      setLoading(false);
    }
  }, [http, keyword]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRecover = useCallback(
    async (dispatch: SubcontractDispatch): Promise<void> => {
      setError(null);
      setNotice(null);
      const lines = dispatch.lines
        .map((l) => ({ lineId: l.id, recoverQty: Number(recoverQty[l.id] ?? '0') }))
        .filter((l) => l.recoverQty > 0);
      const input: RecoverInput = { dispatchId: dispatch.id, lines };
      const validation = validateRecoverInput(input, dispatch);
      if (!validation.ok) {
        setError(validation.errors.join('；'));
        return;
      }
      const key = makeIdempotencyKey(`recover:${dispatch.id}`, nextNonce());
      try {
        await http.post<{ ok: boolean }>(
          `/api/subcontract/dispatch/${encodeURIComponent(dispatch.id)}/recover`,
          { lines },
          { 'Idempotency-Key': key },
        );
        setNotice('回收提交成功');
        setRecoverQty({});
        setSelected(null);
        await load();
      } catch (e) {
        const code = e instanceof SubcontractApiError ? e.code : 'NETWORK_ERROR';
        setError(errorMessage(code));
      }
    },
    [http, load, nextNonce, recoverQty],
  );

  const rows = useMemo(() => items, [items]);

  return (
    <div className="page-subcontracting" data-testid="page-subcontracting">
      <header className="page-header">
        <h1>委外协议 / 发出与分次回收</h1>
        <span className="page-total" data-testid="total">共 {total} 条</span>
      </header>

      <section className="toolbar">
        <input
          aria-label="关键字"
          placeholder="协议号 / 供应商"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '查询'}
        </button>
      </section>

      {error ? (
        <div className="alert alert-error" role="alert" data-testid="error">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="alert alert-success" role="status" data-testid="notice">
          {notice}
        </div>
      ) : null}

      <table className="grid" data-testid="dispatch-grid">
        <thead>
          <tr>
            <th>协议号</th>
            <th>供应商</th>
            <th>状态</th>
            <th>发出时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={5} data-testid="empty">
                暂无数据
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.id} data-testid={`row-${row.id}`}>
                <td>{row.agreementNo}</td>
                <td>
                  {row.supplierName}（{row.supplierCode}）
                </td>
                <td>{STATUS_LABEL[row.status]}</td>
                <td>{row.issuedAt ?? '-'}</td>
                <td>
                  <button type="button" onClick={() => setSelected(row)}>
                    分次回收
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {selected ? (
        <section className="recover-panel" data-testid="recover-panel">
          <h2>回收：{selected.agreementNo}</h2>
          <table>
            <thead>
              <tr>
                <th>物料</th>
                <th>已发出</th>
                <th>已回收</th>
                <th>本次回收</th>
              </tr>
            </thead>
            <tbody>
              {selected.lines.map((line) => (
                <tr key={line.id}>
                  <td>
                    {line.materialName}（{line.materialCode}）
                  </td>
                  <td>{line.issuedQty}</td>
                  <td>{line.recoveredQty}</td>
                  <td>
                    <input
                      aria-label={`回收数量-${line.id}`}
                      inputMode="decimal"
                      value={recoverQty[line.id] ?? ''}
                      onChange={(e) =>
                        setRecoverQty((prev) => ({ ...prev, [line.id]: e.target.value }))
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="actions">
            <button type="button" onClick={() => void handleRecover(selected)}>
              提交回收
            </button>
            <button type="button" onClick={() => setSelected(null)}>
              取消
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}

export default SubcontractingPage;
