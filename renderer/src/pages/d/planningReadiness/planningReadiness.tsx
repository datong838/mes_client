import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * T-D-planningReadiness
 * API: D.page.planningReadiness (module TNET, domain page)
 *
 * 生产准备看板：展示各产线/工单的生产准备状态（物料、工装、人员、工艺、质检）。
 * 数据来源：T-D2-api-client 提供的类型化 HTTP 客户端（接真 API，不 mock）。
 */

// 2026-12-04：后端真实返回还含 unknown（看不清/未采集）与 no_data（没有数据源）两种，
// 前端原白名单只认 ready/partial/blocked，于是一条 unknown 就让整页「加载失败」。
// 按「看不清的记未知，别猜」口径，这两种是合法状态，照实显示。
export type ReadinessStatus = 'ready' | 'partial' | 'blocked' | 'unknown' | 'no_data';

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
  /** 后端逐项判定的原因（产线/工单这两项判不清时要照实说为什么） */
  readonly lineReason?: string;
  readonly workOrderReason?: string;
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

const STATUS_VALUES: ReadonlyArray<ReadinessStatus> = ['ready', 'partial', 'blocked', 'unknown', 'no_data'];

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
  return {
    items,
    generatedAt: obj.generatedAt,
    lineReason: reasonOf(obj.readiness, 'line'),
    workOrderReason: reasonOf(obj.readiness, 'workOrder'),
  };
}

/** 从 readiness.<key>.reason 取原因串；形状不对就当没有，不猜。 */
function reasonOf(readiness: unknown, key: string): string | undefined {
  if (typeof readiness !== 'object' || readiness === null) return undefined;
  const entry = (readiness as Record<string, unknown>)[key];
  if (typeof entry !== 'object' || entry === null) return undefined;
  const reason = (entry as Record<string, unknown>).reason;
  return typeof reason === 'string' && reason.trim().length > 0 ? reason.trim() : undefined;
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

/**
 * 产线 / 工单两列后端给的是「判定结果」而不是编号：
 *   line      —— 订单行没有产线字段，恒为 unknown（产线只在完工明细 bmdm 上）
 *   workOrder —— 按 produceFinishDetails.pmno 判是否已投产，值域 in_progress / pending
 * 照实翻成中文，不再把 'unknown' / 'in_progress' 这种码直接摆给用户看。
 */
const LINE_UNKNOWN_LABEL = '未知（订单行无产线字段）';
const WORK_ORDER_LABEL: Record<string, string> = {
  in_progress: '已投产',
  pending: '未投产',
};

const STATUS_LABEL: Record<ReadinessStatus, string> = {  ready: '就绪',
  partial: '部分',
  blocked: '阻塞',
  unknown: '未知',
  no_data: '无数据',
};

const STATUS_COLOR: Record<ReadinessStatus, string> = {
  ready: '#1f9d55',
  partial: '#d97706',
  blocked: '#dc2626',
  unknown: '#64748b',
  no_data: '#94a3b8',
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
    <div data-testid="planning-readiness-page">
      <ProtoPage
        eyebrow="PROD-01 / 生产准备看板"
        title="生产准备看板"
        hint={
          <>
            按产线看工单的六项准备（物料/工装/人员/工艺/质检…）是否就绪。
            六项齐才冻结——拿一个料都没到的单去冻结，等于把机台空占一天。
          </>
        }
        tabs={[
          { label: '准备看板（本步骤）', path: '/page/planning-readiness', current: true },
          { label: '方案比较', path: '/page/planning-comparison' },
          { label: '排程候选方案', path: '/page/schedule-review' },
          { label: '设备日程与负荷', path: '/page/resource-load' },
        ]}
        stepLabel={{ title: '计划链', note: '排程 → 准备齐套 → 冻结 → 发布 → 执行' }}
        steps={[
          { title: '排程', owner: '计划', state: 'done' },
          { title: '准备齐套', owner: '计划 / 仓库 / 质量', state: 'current' },
          { title: '冻结', owner: '计划' },
          { title: '发布', owner: '主管' },
          { title: '执行', owner: '车间' },
        ]}
        status={
          summary !== null ? (
            <ProtoStatus
              items={[
                { label: '总计', value: summary.total },
                { label: '就绪', value: summary.ready, tone: 'green' },
                { label: '部分', value: summary.partial, tone: 'amber' },
                { label: '阻塞', value: summary.blocked, tone: 'amber' },
              ]}
            />
          ) : null
        }
      >
      <div className="toolbar">
        <label htmlFor="pr-line">产线</label>
        <input
          id="pr-line"
          data-testid="line-filter"
          placeholder="按产线过滤"
          value={line}
          onChange={(e) => setLine(e.target.value)}
        />
        <button data-testid="refresh" type="button" onClick={() => void refresh()}>
          刷新
        </button>
        {summary !== null ? <span className="subtle">生成于 {state.kind === 'ready' ? state.data.generatedAt : '—'}</span> : null}
      </div>

      {state.kind === 'loading' && <div data-testid="loading">加载中…</div>}

      {state.kind === 'error' && (
        <div className="notice" role="alert" data-testid="error">
          <span>
            加载失败 [{state.code}]：{state.message}
          </span>
        </div>
      )}

      {state.kind === 'ready' && summary !== null && (
        <>
          <ProtoSection
            title="准备齐套明细"
            meta={`${state.data.items.length} 条`}
            lead={
              <>
                六项准备逐项判定：就绪 / 部分 / 阻塞。阻塞项要能指到缺什么——只写「未就绪」，车间不知道去催谁。
                <br />
                注意「产线」「工单」两列是<strong>判定结果不是编号</strong>：
                {state.data.lineReason ? `产线——${state.data.lineReason}` : '产线判不清（订单行无产线字段）'}；
                {state.data.workOrderReason ? `工单——${state.data.workOrderReason}` : '工单按完工明细判是否已投产'}。
              </>
            }
          >
          <div className="table-scroll">
          <table data-testid="readiness-table">
            <thead>
              <tr>
                <th>订单号</th>
                <th>产线</th>
                <th>工单（投产）</th>
                <th>物料</th>
                <th>工装</th>
                <th>人员</th>
                <th>工艺</th>
                <th>质检</th>
                <th>更新时间</th>
              </tr>
            </thead>
            <tbody>
              {state.data.items.map((it) => (
                <tr key={it.id} data-testid={`row-${it.id}`}>
                  <td>{it.id}</td>
                  <td>{it.line === 'unknown' ? LINE_UNKNOWN_LABEL : it.line}</td>
                  <td>{WORK_ORDER_LABEL[it.workOrder] ?? it.workOrder}</td>
                  <td><StatusBadge status={it.material} /></td>
                  <td><StatusBadge status={it.tooling} /></td>
                  <td><StatusBadge status={it.staffing} /></td>
                  <td><StatusBadge status={it.process} /></td>
                  <td><StatusBadge status={it.quality} /></td>
                  <td>{it.updatedAt}</td>
                </tr>
              ))}
              {state.data.items.length === 0 && (
                <tr>
                  <td colSpan={9} data-testid="empty">
                    暂无生产准备数据
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          </div>
          </ProtoSection>

          <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
            <p>
              <strong>六项没齐不冻结。</strong> 准备看板是冻结的前置：料、模、人、机、图、检六项齐了才能冻结占资源。缺项去冻结，等于空占机台。
            </p>
            <p>
              <strong>阻塞要说清缺什么。</strong> 「阻塞」必须能指到具体缺项（缺哪张料、哪套模），否则车间不知道该催谁，看板就只是个红点。
            </p>
          </ProtoSection>
        </>
      )}
      </ProtoPage>
    </div>
  );
}

export default PlanningReadinessPage;
