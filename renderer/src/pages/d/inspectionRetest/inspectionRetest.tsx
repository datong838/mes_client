import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.inspectionRetest
 * 页面：查看初测与复测（同一原型域）。
 *
 * 数据来源：真实 HTTP API（不 mock）。
 *  - 初测/复测结果列表：GET  /api/inspection/results?planId=...&phase=initial|retest
 *  - 提交复测结果：      POST /api/inspection/submitResult
 *
 * 分层（同文件内）：
 *  - repo:    httpGet / httpPost（类型化 HTTP 客户端，接真 API）
 *  - service: fetchResults / submitRetestResult（业务编排 + 幂等键）
 *  - handler: 入参校验 + 错误码（validateXxx / 错误码常量）
 */

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------
export const InspectionRetestErrorCode = {
  INVALID_PLAN_ID: 'INVALID_PLAN_ID',
  INVALID_PHASE: 'INVALID_PHASE',
  INVALID_RESULT: 'INVALID_RESULT',
  DUPLICATE_SUBMIT: 'DUPLICATE_SUBMIT',
  NETWORK_ERROR: 'NETWORK_ERROR',
  SERVER_ERROR: 'SERVER_ERROR',
} as const;

export type InspectionRetestErrorCodeType =
  (typeof InspectionRetestErrorCode)[keyof typeof InspectionRetestErrorCode];

export class InspectionRetestError extends Error {
  public readonly code: InspectionRetestErrorCodeType;
  public readonly status?: number;

  constructor(code: InspectionRetestErrorCodeType, message: string, status?: number) {
    super(message);
    this.name = 'InspectionRetestError';
    this.code = code;
    this.status = status;
  }
}

// ---------------------------------------------------------------------------
// 领域类型
// ---------------------------------------------------------------------------
export type InspectionPhase = 'initial' | 'retest';

export interface InspectionResultItem {
  id: string;
  planId: string;
  phase: InspectionPhase;
  itemName: string;
  value: string;
  passed: boolean;
  inspector: string;
  inspectedAt: string;
}

export interface SubmitRetestResultInput {
  planId: string;
  itemId: string;
  value: string;
  passed: boolean;
  idempotencyKey: string;
}

export interface SubmitRetestResultResponse {
  id: string;
  planId: string;
  itemId: string;
  phase: InspectionPhase;
  accepted: boolean;
  submittedAt: string;
}

// ---------------------------------------------------------------------------
// repo：类型化 HTTP 客户端（接真 API）
// ---------------------------------------------------------------------------
export interface HttpClient {
  get<T>(url: string): Promise<T>;
  post<T>(url: string, body: unknown, headers?: Record<string, string>): Promise<T>;
}

const API_BASE = '/api';

export const defaultHttpClient: HttpClient = {
  async get<T>(url: string): Promise<T> {
    let res: Response;
    try {
      res = await fetch(`${API_BASE}${url}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
    } catch (err) {
      throw new InspectionRetestError(
        InspectionRetestErrorCode.NETWORK_ERROR,
        `网络请求失败: ${(err as Error).message}`,
      );
    }
    if (!res.ok) {
      throw new InspectionRetestError(
        InspectionRetestErrorCode.SERVER_ERROR,
        `服务端返回错误: ${res.status}`,
        res.status,
      );
    }
    return (await res.json()) as T;
  },

  async post<T>(url: string, body: unknown, headers?: Record<string, string>): Promise<T> {
    let res: Response;
    try {
      res = await fetch(`${API_BASE}${url}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...headers },
        body: JSON.stringify(body),
      });
    } catch (err) {
      throw new InspectionRetestError(
        InspectionRetestErrorCode.NETWORK_ERROR,
        `网络请求失败: ${(err as Error).message}`,
      );
    }
    if (res.status === 409) {
      throw new InspectionRetestError(
        InspectionRetestErrorCode.DUPLICATE_SUBMIT,
        '重复提交：该复测结果已存在',
        409,
      );
    }
    if (!res.ok) {
      throw new InspectionRetestError(
        InspectionRetestErrorCode.SERVER_ERROR,
        `服务端返回错误: ${res.status}`,
        res.status,
      );
    }
    return (await res.json()) as T;
  },
};

// ---------------------------------------------------------------------------
// handler：入参校验
// ---------------------------------------------------------------------------
export function validatePlanId(planId: unknown): string {
  if (typeof planId !== 'string' || planId.trim().length === 0) {
    throw new InspectionRetestError(
      InspectionRetestErrorCode.INVALID_PLAN_ID,
      'planId 不能为空',
    );
  }
  return planId.trim();
}

export function validatePhase(phase: unknown): InspectionPhase {
  if (phase !== 'initial' && phase !== 'retest') {
    throw new InspectionRetestError(
      InspectionRetestErrorCode.INVALID_PHASE,
      `phase 非法: ${String(phase)}`,
    );
  }
  return phase;
}

export function validateSubmitInput(input: SubmitRetestResultInput): SubmitRetestResultInput {
  const planId = validatePlanId(input.planId);
  if (typeof input.itemId !== 'string' || input.itemId.trim().length === 0) {
    throw new InspectionRetestError(
      InspectionRetestErrorCode.INVALID_RESULT,
      'itemId 不能为空',
    );
  }
  if (typeof input.value !== 'string' || input.value.trim().length === 0) {
    throw new InspectionRetestError(
      InspectionRetestErrorCode.INVALID_RESULT,
      'value 不能为空',
    );
  }
  if (typeof input.passed !== 'boolean') {
    throw new InspectionRetestError(
      InspectionRetestErrorCode.INVALID_RESULT,
      'passed 必须为布尔值',
    );
  }
  if (typeof input.idempotencyKey !== 'string' || input.idempotencyKey.trim().length === 0) {
    throw new InspectionRetestError(
      InspectionRetestErrorCode.INVALID_RESULT,
      'idempotencyKey 不能为空',
    );
  }
  return {
    planId,
    itemId: input.itemId.trim(),
    value: input.value.trim(),
    passed: input.passed,
    idempotencyKey: input.idempotencyKey.trim(),
  };
}

// ---------------------------------------------------------------------------
// service：业务编排
// ---------------------------------------------------------------------------
export async function fetchResults(
  client: HttpClient,
  planId: string,
  phase: InspectionPhase,
): Promise<InspectionResultItem[]> {
  const validPlanId = validatePlanId(planId);
  const validPhase = validatePhase(phase);
  const query = `?planId=${encodeURIComponent(validPlanId)}&phase=${validPhase}`;
  const data = await client.get<{ items: InspectionResultItem[] }>(
    `/inspection/results${query}`,
  );
  return Array.isArray(data.items) ? data.items : [];
}

export async function submitRetestResult(
  client: HttpClient,
  input: SubmitRetestResultInput,
): Promise<SubmitRetestResultResponse> {
  const valid = validateSubmitInput(input);
  return client.post<SubmitRetestResultResponse>(
    '/inspection/submitResult',
    {
      planId: valid.planId,
      itemId: valid.itemId,
      phase: 'retest' as InspectionPhase,
      value: valid.value,
      passed: valid.passed,
    },
    { 'Idempotency-Key': valid.idempotencyKey },
  );
}

// ---------------------------------------------------------------------------
// UI
// ---------------------------------------------------------------------------
export interface InspectionRetestPageProps {
  planId: string;
  client?: HttpClient;
}

type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string; code: string }
  | { status: 'ready'; initial: InspectionResultItem[]; retest: InspectionResultItem[] };

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return iso;
  }
  return d.toLocaleString();
}

function ResultTable(props: {
  title: string;
  phase: InspectionPhase;
  items: InspectionResultItem[];
}): React.ReactElement {
  const { title, phase, items } = props;
  return (
    <section data-testid={`result-section-${phase}`} style={{ flex: 1, minWidth: 0 }}>
      <h3>{title}</h3>
      {items.length === 0 ? (
        <p data-testid={`empty-${phase}`}>暂无数据</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left' }}>检验项</th>
              <th style={{ textAlign: 'left' }}>结果值</th>
              <th style={{ textAlign: 'left' }}>判定</th>
              <th style={{ textAlign: 'left' }}>检验员</th>
              <th style={{ textAlign: 'left' }}>时间</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.id} data-testid={`row-${phase}-${it.id}`}>
                <td>{it.itemName}</td>
                <td>{it.value}</td>
                <td>{it.passed ? '合格' : '不合格'}</td>
                <td>{it.inspector}</td>
                <td>{formatTime(it.inspectedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export function InspectionRetestPage(props: InspectionRetestPageProps): React.ReactElement {
  const client = props.client ?? defaultHttpClient;
  const [state, setState] = useState<LoadState>({ status: 'idle' });
  const [itemId, setItemId] = useState('');
  const [value, setValue] = useState('');
  const [passed, setPassed] = useState(true);
  const [submitMsg, setSubmitMsg] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const [initial, retest] = await Promise.all([
        fetchResults(client, props.planId, 'initial'),
        fetchResults(client, props.planId, 'retest'),
      ]);
      setState({ status: 'ready', initial, retest });
    } catch (err) {
      const e = err as InspectionRetestError;
      setState({
        status: 'error',
        message: e.message ?? '加载失败',
        code: e.code ?? InspectionRetestErrorCode.SERVER_ERROR,
      });
    }
  }, [client, props.planId]);

  useEffect(() => {
    void load();
  }, [load]);

  const onSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setSubmitMsg('');
      setSubmitting(true);
      try {
        const idempotencyKey = `${props.planId}:${itemId}:${value}`;
        const res = await submitRetestResult(client, {
          planId: props.planId,
          itemId,
          value,
          passed,
          idempotencyKey,
        });
        setSubmitMsg(res.accepted ? `提交成功：${res.id}` : '提交未被接受');
        await load();
      } catch (err) {
        const e = err as InspectionRetestError;
        setSubmitMsg(`提交失败[${e.code ?? 'UNKNOWN'}]：${e.message}`);
      } finally {
        setSubmitting(false);
      }
    },
    [client, props.planId, itemId, value, passed, load],
  );

  const header = useMemo(
    () => (
      <header>
        <h2>初测与复测</h2>
        <p data-testid="plan-id">检验计划：{props.planId}</p>
      </header>
    ),
    [props.planId],
  );

  return (
    <div data-testid="inspection-retest-page" style={{ padding: 16 }}>
      {header}
      {state.status === 'loading' && <p data-testid="loading">加载中…</p>}
      {state.status === 'error' && (
        <p data-testid="error" style={{ color: 'crimson' }}>
          加载失败[{state.code}]：{state.message}
        </p>
      )}
      {state.status === 'ready' && (
        <div style={{ display: 'flex', gap: 24 }}>
          <ResultTable title="初测结果" phase="initial" items={state.initial} />
          <ResultTable title="复测结果" phase="retest" items={state.retest} />
        </div>
      )}

      <form onSubmit={onSubmit} style={{ marginTop: 24 }} data-testid="retest-form">
        <h3>录入复测结果</h3>
        <div>
          <label>
            检验项 ID：
            <input
              data-testid="input-item-id"
              value={itemId}
              onChange={(e) => setItemId(e.target.value)}
            />
          </label>
        </div>
        <div>
          <label>
            结果值：
            <input
              data-testid="input-value"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </label>
        </div>
        <div>
          <label>
            判定：
            <select
              data-testid="select-passed"
              value={passed ? 'true' : 'false'}
              onChange={(e) => setPassed(e.target.value === 'true')}
            >
              <option value="true">合格</option>
              <option value="false">不合格</option>
            </select>
          </label>
        </div>
        <button type="submit" disabled={submitting} data-testid="btn-submit">
          {submitting ? '提交中…' : '提交复测'}
        </button>
        {submitMsg !== '' && <p data-testid="submit-msg">{submitMsg}</p>}
      </form>
    </div>
  );
}

export default InspectionRetestPage;
