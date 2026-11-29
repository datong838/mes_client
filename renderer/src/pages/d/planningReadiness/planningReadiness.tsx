import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-planningReadiness
 * API: D.page.planningReadiness (module TNET, domain page)
 *
 * 生产准备看板：展示各产线/工单的生产准备状态（物料、工装、人员、工艺、质检）。
 * 数据来源：T-D2-api-client 提供的类型化 HTTP 客户端（接真 API，不 mock）。
 */

export type ReadinessStatus = 'ready' | 'partial' | 'blocked';

export interface ReadinessItem {
  readonly id: string;
  readonly line: string;
  readonly workOrder: string;
  readonly material: ReadinessStatus;
  readonly tooling: ReadinessStatus;
  readonly staffing: ReadinessStatus;
  readonly process: ReadinessStatus;
  readonly quality: ReadinessStatus;
  readonly updatedAt: string;
}

export interface PlanningReadinessResponse {
  readonly items: ReadonlyArray<ReadinessItem>;
  readonly generatedAt: string;
}

export interface ApiClientLike {
  get<T>(path: string, init?: { query?: Record<string, string | number | boolean> }): Promise<T>;
}

export const PLANNING_READINESS_PATH = '/api/tnet/page/planning-readiness';

export type LoadState =
  | { readonly kind: 'idle' }
  | { readonly kind: 'loading' }
  | { readonly kind: 'error'; readonly code: string; readonly message: string }
  | { readonly kind: 'ready'; readonly data: PlanningReadinessResponse };

export class PlanningReadinessValidationError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'PlanningReadinessValidationError';
    this.code = code;
  }
}

const STATUS_VALUES: ReadonlyArray<ReadinessStatus> = ['ready', 'partial', 'blocked'];

function isReadinessStatus(v: unknown): v is ReadinessStatus {
  return typeof v === 'string' && (STATUS_VALUES as ReadonlyArray<string>).includes(v);
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

/** 入参校验：line 过滤参数（可选，非空字符串）。 */
export function validateQuery(input: { line?: unknown }): { line?: string } {
  if (input.line === undefined || input.line === null) {
    return {};
  }
  if (!isNonEmptyString(input.line)) {
    throw new PlanningReadinessValidationError('E_INVALID_LINE', 'line 必须为非空字符串');
  }
  return { line: input.line.trim() };
}

/** 响应校验：确保服务端返回结构符合契约。 */
export function validateResponse(raw: unknown): PlanningReadinessResponse {
  if (typeof raw !== 'object' || raw === null) {
    throw new PlanningReadinessValidationError('E_INVALID_RESPONSE', '响应不是对象');
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.items)) {
    throw new PlanningReadinessValidationError('E_INVALID_RESPONSE', 'items 必须为数组');
  }
  if (!isNonEmptyString(obj.generatedAt)) {
    throw new PlanningReadinessValidationError('E_INVALID_RESPONSE', 'generatedAt 缺失');
  }
  const items: ReadinessItem[] = obj.items.map((it, idx) => {
    if (typeof it !== 'object' || it === null) {
      throw new PlanningReadinessValidationError('E_INVALID_RESPONSE', `items[${idx}] 不是对象`);
    }
    const r = it as Record<string, unknown>;
    const fields = ['material', 'tooling', 'staffing', 'process', 'quality'] as const;
    for (const f of fields) {
      if (!isReadinessStatus(r[f])) {
        throw new PlanningReadinessValidationError('E_INVALID_RESPONSE', `items[${idx}].${f} 非法`);
      }
    }
    if (!isNonEmptyString(r.id) || !isNonEmptyString(r.line) || !isNonEmptyString(r.workOrder) || !isNonEmptyString(r.updatedAt)) {
      throw new PlanningReadinessValidationError('E_INVALID_RESPONSE', `items[${idx}] 基础字段缺失`);
    }
    return {
      id: r.id,
      line: r.line,
      workOrder: r.workOrder,
      material: r.material as ReadinessStatus,
      tooling: r.tooling as ReadinessStatus,
      staffing: r.staffing as ReadinessStatus,
      process: r.process as ReadinessStatus,
      quality: r.quality as ReadinessStatus,
      updatedAt: r.updatedAt,
    };
  });
  return { items, generatedAt: obj.generatedAt };
}

/** 业务：加载生产准备看板数据（接真 API）。 */
export async function loadPlanningReadiness(
  client: ApiClientLike,
  query: { line?: unknown },
): Promise<PlanningReadinessResponse> {
  const q = validateQuery(query);
  const raw = await client.get<unknown>(PLANNING_READINESS_PATH, {
    query: q.line !== undefined ? { line: q.line } : undefined,
  });
  return validateResponse(raw);
}

/** 业务：汇总整体准备度。 */
export function summarize(items: ReadonlyArray<ReadinessItem>): {
  total: number;
  ready: number;
  partial: number;
  blocked: number;
} {
  let ready = 0;
  let partial = 0;
  let blocked = 0;
  for (const it of items) {
    const statuses: ReadinessStatus[] = [it.material, it.tooling, it.staffing, it.process, it.quality];
    if (statuses.every((s) => s === 'ready')) {
      ready += 1;
    } else if (statuses.some((s) => s === 'blocked')) {
      blocked += 1;
    } else {
      partial += 1;
    }
  }
  return { total: items.length, ready, partial, blocked };
}

const STATUS_LABEL: Record<ReadinessStatus, string> = {
  ready: '就绪',
  partial: '部分',
  blocked: '阻塞',
};

const STATUS_COLOR: Record<ReadinessStatus, string> = {
  ready: '#1f9d55',
  partial: '#d97706',
  blocked: '#dc2626',
};

function StatusBadge({ status }: { status: ReadinessStatus }): JSX.Element {
  return (
    <span
      data-testid={`status-${status}`}
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: 10,
        fontSize: 12,
        color: '#fff',
        background: STATUS_COLOR[status],
      }}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}

export interface PlanningReadinessPageProps {
  readonly client: ApiClientLike;
  readonly initialLine?: string;
}

export function PlanningReadinessPage({ client, initialLine }: PlanningReadinessPageProps): JSX.Element {
  const [line, setLine] = useState<string>(initialLine ?? '');
  const [state, setState] = useState<LoadState>({ kind: 'idle' });

  const refresh = useCallback(async () => {
    setState({ kind: 'loading' });
    try {
      const data = await loadPlanningReadiness(client, { line: line.trim() === '' ? undefined : line });
      setState({ kind: 'ready', data });
    } catch (err) {
      if (err instanceof PlanningReadinessValidationError) {
        setState({ kind: 'error', code: err.code, message: err.message });
      } else {
        const message = err instanceof Error ? err.message : String(err);
        setState({ kind: 'error', code: 'E_NETWORK', message });
      }
    }
  }, [client, line]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const summary = useMemo(() => {
    if (state.kind !== 'ready') {
      return null;
    }
    return summarize(state.data.items);
  }, [state]);

  return (
    <div data-testid="planning-readiness-page" style={{ padding: 16, fontFamily: 'system-ui, sans-serif' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <h1 style={{ fontSize: 20, margin: 0 }}>生产准备看板</h1>
        <input
          data-testid="line-filter"
          aria-label="产线过滤"
          placeholder="按产线过滤"
          value={line}
          onChange={(e) => setLine(e.target.value)}
          style={{ padding: '4px 8px', border: '1px solid #cbd5e1', borderRadius: 6 }}
        />
        <button data-testid="refresh" type="button" onClick={() => void refresh()} style={{ padding: '4px 12px' }}>
          刷新
        </button>
      </header>

      {state.kind === 'loading' && <div data-testid="loading">加载中…</div>}

      {state.kind === 'error' && (
        <div data-testid="error" role="alert" style={{ color: '#dc2626' }}>
          加载失败 [{state.code}]：{state.message}
        </div>
      )}

      {state.kind === 'ready' && summary !== null && (
        <>
          <section data-testid="summary" style={{ display: 'flex', gap: 16, marginBottom: 12 }}>
            <span>总计 {summary.total}</span>
            <span style={{ color: STATUS_COLOR.ready }}>就绪 {summary.ready}</span>
            <span style={{ color: STATUS_COLOR.partial }}>部分 {summary.partial}</span>
            <span style={{ color: STATUS_COLOR.blocked }}>阻塞 {summary.blocked}</span>
            <span style={{ color: '#64748b' }}>生成于 {state.data.generatedAt}</span>
          </section>

          <table data-testid="readiness-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f1f5f9', textAlign: 'left' }}>
                <th style={{ padding: 8 }}>产线</th>
                <th style={{ padding: 8 }}>工单</th>
                <th style={{ padding: 8 }}>物料</th>
                <th style={{ padding: 8 }}>工装</th>
                <th style={{ padding: 8 }}>人员</th>
                <th style={{ padding: 8 }}>工艺</th>
                <th style={{ padding: 8 }}>质检</th>
                <th style={{ padding: 8 }}>更新时间</th>
              </tr>
            </thead>
            <tbody>
              {state.data.items.map((it) => (
                <tr key={it.id} data-testid={`row-${it.id}`} style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td style={{ padding: 8 }}>{it.line}</td>
                  <td style={{ padding: 8 }}>{it.workOrder}</td>
                  <td style={{ padding: 8 }}><StatusBadge status={it.material} /></td>
                  <td style={{ padding: 8 }}><StatusBadge status={it.tooling} /></td>
                  <td style={{ padding: 8 }}><StatusBadge status={it.staffing} /></td>
                  <td style={{ padding: 8 }}><StatusBadge status={it.process} /></td>
                  <td style={{ padding: 8 }}><StatusBadge status={it.quality} /></td>
                  <td style={{ padding: 8 }}>{it.updatedAt}</td>
                </tr>
              ))}
              {state.data.items.length === 0 && (
                <tr>
                  <td colSpan={8} data-testid="empty" style={{ padding: 16, textAlign: 'center', color: '#64748b' }}>
                    暂无生产准备数据
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}

export default PlanningReadinessPage;
