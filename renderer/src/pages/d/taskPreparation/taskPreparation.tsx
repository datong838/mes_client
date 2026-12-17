import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

/**
 * D.page.taskPreparation —— 备产（待开工订单）
 *
 * 业务位置：排产与车间之间的交接面。老库的「备产」就是「有订货量但完工为 0 的订单」——
 * 也就是明天/下周要开干的单子，需要提前备料、备工装、排人。这页按交期升序列出它们。
 *
 * 数据契约（服务端 review-shop.page.ts 已核实）：
 *   GET /api/tnet/page/task-preparation?page&pageSize
 *   → items: { id, orderNo, plannedQty, finishedQty(=0), dueOn, ready(=false) }
 *     total 为「完工为 0 且有订货量」的订单去重数（实测 11,097）
 *   口径：khddnr 按 wfddbh 聚合，finishsl 汇总为 0 且 dhsl > 0
 *
 * 说明：老库没有「按物料/工装/文档/人员分类的备产任务」表（设计稿的 category/owner/完成率无来源），
 * 页面不造这层；要判断某单料是否齐，走「生产备料缺口」页。
 */

export interface PreparationOrder {
  /** 作业令号（老库 wfddbh，也是聚合键） */
  id: string;
  orderNo: string;
  /** 订货量合计 */
  plannedQty: number;
  /** 已完工量（备产口径下恒为 0） */
  finishedQty: number;
  /** 计划交期 YYYY-MM-DD；空串表示老库未填（1900 占位已归零） */
  dueOn: string;
  /** 交期已过（历史遗留未完工单） */
  overdue: boolean;
}

export interface PreparationSummary {
  all: number;
  upcoming: number;
  overdue: number;
  /** 交期为 1900 占位等异常值的单数 */
  badDate: number;
}

export type PreparationScope = 'upcoming' | 'overdue' | 'all';

export interface PreparationPage {
  items: PreparationOrder[];
  total: number;
  page: number;
  pageSize: number;
  summary?: PreparationSummary;
  scope?: PreparationScope;
  note?: string;
}

export interface ApiError {
  code: string;
  message: string;
}

export class TaskPreparationError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'TaskPreparationError';
    this.code = code;
  }
}

export const ERROR_CODES = {
  badPayload: 'E_API_BAD_PAYLOAD',
  httpStatus: 'E_API_HTTP_STATUS',
  network: 'E_API_NETWORK',
} as const;

function num(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

function text(v: unknown): string {
  return v === undefined || v === null ? '' : String(v);
}

export function parsePreparationItem(raw: unknown, index: number): PreparationOrder {
  if (typeof raw !== 'object' || raw === null) {
    throw new TaskPreparationError(ERROR_CODES.badPayload, `items[${index}] 不是对象`);
  }
  const r = raw as Record<string, unknown>;
  const id = text(r['id']) || text(r['orderNo']);
  if (!id) {
    throw new TaskPreparationError(ERROR_CODES.badPayload, `items[${index}] 缺少订单号`);
  }
  return {
    id,
    orderNo: text(r['orderNo']) || id,
    plannedQty: num(r['plannedQty']),
    finishedQty: num(r['finishedQty']),
    dueOn: text(r['dueOn']),
    overdue: r['overdue'] === true,
  };
}

export function parseTaskPreparationResult(raw: unknown): PreparationPage {
  const o = (raw ?? {}) as Record<string, unknown>;
  if (!Array.isArray(o['items'])) {
    throw new TaskPreparationError(ERROR_CODES.badPayload, '响应缺少 items 数组');
  }
  const items = o['items'].map((it, i) => parsePreparationItem(it, i));
  return {
    items,
    total: num(o['total']) || items.length,
    page: num(o['page']) || 1,
    pageSize: num(o['pageSize']) || items.length,
    summary:
      o['summary'] !== null && typeof o['summary'] === 'object'
        ? {
            all: num((o['summary'] as Record<string, unknown>)['all']),
            upcoming: num((o['summary'] as Record<string, unknown>)['upcoming']),
            overdue: num((o['summary'] as Record<string, unknown>)['overdue']),
            badDate: num((o['summary'] as Record<string, unknown>)['badDate']),
          }
        : undefined,
    scope:
      o['scope'] === 'overdue' || o['scope'] === 'all' || o['scope'] === 'upcoming'
        ? o['scope']
        : undefined,
    note: typeof o['note'] === 'string' ? o['note'] : undefined,
  };
}

export interface TaskPreparationClient {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
}

export const TASK_PREPARATION_ENDPOINT = '/api/tnet/page/task-preparation';

export interface TaskPreparationPageProps {
  client?: TaskPreparationClient;
  baseUrl?: string;
}

const PAGE_SIZE = 20;

export function TaskPreparationPage(props: TaskPreparationPageProps): JSX.Element {
  const client = useMemo<TaskPreparationClient>(() => {
    if (props.client) return props.client;
    const base = props.baseUrl ?? '';
    return {
      get: async <T,>(path: string, query?: Record<string, string>): Promise<T> => {
        const params = new URLSearchParams(query ?? {});
        const qs = params.toString();
        const res = await fetch(`${base}${path}${qs ? `?${qs}` : ''}`, {
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) {
          throw new TaskPreparationError(ERROR_CODES.httpStatus, `HTTP ${res.status}`);
        }
        return (await res.json()) as T;
      },
    };
  }, [props.client, props.baseUrl]);

  const [page, setPage] = useState(1);
  const [scope, setScope] = useState<PreparationScope>('upcoming');
  const [data, setData] = useState<PreparationPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const raw = await client.get<unknown>(TASK_PREPARATION_ENDPOINT, {
        page: String(page),
        pageSize: String(PAGE_SIZE),
        scope,
      });
      setData(parseTaskPreparationResult(raw));
    } catch (e) {
      const err = e as { code?: string; message?: string };
      setError({ code: err.code ?? ERROR_CODES.network, message: err.message ?? '加载失败' });
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [client, page, scope]);

  useEffect(() => {
    void load();
  }, [load]);

  const rows = data?.items ?? [];
  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / (data?.pageSize || PAGE_SIZE)));
  const totalPlanned = useMemo(() => rows.reduce((s, r) => s + r.plannedQty, 0), [rows]);

  return (
    <div className="task-prep-page" data-testid="task-preparation-page">
      <ProtoPage
        eyebrow="PROD-02 / 备产与排程"
        title="备产（待开工订单）"
        hint={
          <>
            有订货量但完工为 0 的订单，按交期升序排列——也就是接下来要开干的单子。
            现有数据没有按「物料 / 工装 / 文档 / 人员」分类的备产任务表，本页只按订单给真实口径；某单料是否齐，看「生产备料缺口」。
          </>
        }
        tabs={[
          { label: '开工前基线核对', path: '/production/start-check' },
          { label: '备产（待开工订单）（本步骤）', path: '/production/task-preparation', current: true },
          { label: '生产需求派工', path: '/production/demand-allocation' },
          { label: '生产备料缺口', path: '/production/shortage-review' },
        ]}
        stepLabel={{ title: '生产链', note: '基线 → 备产 → 派工 → 开工登记 → 产出' }}
        steps={[
          { title: '开工基线', owner: '设备 / 模具 / 物料', state: 'done' },
          { title: '备产与排程', owner: '计划', state: 'current' },
          { title: '需求派工', owner: '计划 / 车间' },
          { title: '开工登记', owner: '车间' },
          { title: '产出与报工', owner: '车间' },
        ]}
      >
        <ProtoSection title="备产工具栏" bleed={false} meta="按交期升序">
        <div className="toolbar">
          <button type="button" onClick={() => void load()} disabled={loading} data-testid="refresh">
            {loading ? '加载中…' : '刷新'}
          </button>
        </div>
        </ProtoSection>

      {error ? (
        <div className="error-banner" role="alert" data-testid="error-banner">
          [{error.code}] {error.message}
        </div>
      ) : null}

      <ProtoSection title="备产汇总" bleed={false}>
      <section className="summary" data-testid="summary">
        <span>本页订货量合计 {totalPlanned.toLocaleString('en-US')}</span>
        {data?.summary ? (
          <span style={{ color: '#7a8aa3' }}>
            全库完工为 0 的订单 {data.summary.all}：待开工 {data.summary.upcoming} · 历史逾期{' '}
            {data.summary.overdue}
            {data.summary.badDate > 0 ? ` · 交期未填 ${data.summary.badDate}` : ''}
          </span>
        ) : null}
        <span style={{ marginLeft: 'auto', display: 'inline-flex', gap: 6 }}>
          {(
            [
              ['upcoming', '待开工'],
              ['overdue', '历史逾期'],
              ['all', '全部'],
            ] as ReadonlyArray<[PreparationScope, string]>
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              data-testid={`scope-${value}`}
              onClick={() => {
                setScope(value);
                setPage(1);
              }}
              style={{
                width: 'auto',
                fontWeight: scope === value ? 600 : 400,
                textDecoration: scope === value ? 'underline' : 'none',
              }}
            >
              {label}
            </button>
          ))}
        </span>
      </section>
      </ProtoSection>

      <ProtoSection
        title="待开工订单"
        meta={`共 ${data?.total ?? 0} 单`}
        lead={<>这是按交期排的待办队列，不是齐套判定。冻结前要核六项准备（料 / 模 / 人 / 机 / 图 / 检），冻结不等于批准。</>}
        aside={
          <>
            <small>下一步</small>
            <strong>核工单级备料</strong>
            <p>全库基线不等于某单可开工；某单料齐不齐，到生产备料缺口按单核对。</p>
            <a className="button" href="#/production/shortage-review">看备料缺口</a>
          </>
        }
      >
      <div className="table-scroll">
      <table className="task-prep-table" data-testid="task-preparation-table">
        <thead>
          <tr>
            <th>作业令号</th>
            <th className="number">订货量</th>
            <th className="number">已完工</th>
            <th>计划交期</th>
            <th>备产状态</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={5} data-testid="empty-row">
                {loading ? '加载中…' : '暂无待开工订单'}
              </td>
            </tr>
          ) : (
            rows.map((r) => (
              <tr key={r.id} data-testid={`row-${r.id}`}>
                <td>{r.orderNo}</td>
                <td className="number">{r.plannedQty.toLocaleString('en-US')}</td>
                <td className="number">{r.finishedQty}</td>
                <td>{r.dueOn || '未填'}</td>
                <td>{r.overdue ? '逾期未完工' : '待开工'}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>

      <footer className="pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {data?.total ?? 0} 个订单
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>

      {data?.note ? (
        <p className="page-note" data-testid="note">
          口径：{data.note}
        </p>
      ) : null}
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default TaskPreparationPage;
