import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.planningJourney (TNET / page)
 * 生产需求与排程跟进 页面
 *
 * 依赖约定：
 *  - T-D2-api-client: 类型化 HTTP 客户端接真 API（通过注入的 apiClient 使用，不 mock）
 *  - T-D1-shell: desktop shell main/preload
 *  - T-F1-workbench-home: framework/workbench-home
 *  - T-schedule.change: 服务端排程变更接口
 */

// ---------------------------------------------------------------------------
// 类型定义（与上游接口约定对齐）
// ---------------------------------------------------------------------------

export interface PlanningJourneyRow {
  id: string;
  demandNo: string;
  productName: string;
  quantity: number;
  dueDate: string;
  scheduleStatus: 'pending' | 'scheduled' | 'in_progress' | 'done' | 'delayed';
  progress: number;
  owner: string;
  updatedAt: string;
}

export interface PlanningJourneyQuery {
  keyword?: string;
  status?: PlanningJourneyRow['scheduleStatus'] | 'all';
  page: number;
  pageSize: number;
}

export interface PlanningJourneyPage {
  rows: PlanningJourneyRow[];
  total: number;
  page: number;
  pageSize: number;
}

/** 类型化 HTTP 客户端最小契约（来自 T-D2-api-client） */
export interface ApiClient {
  get<T>(path: string, params?: Record<string, unknown>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export interface PlanningJourneyProps {
  apiClient: ApiClient;
  /** 可选：初始查询条件 */
  initialQuery?: Partial<PlanningJourneyQuery>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const PJ_ERROR = {
  INVALID_QUERY: 'PJ_INVALID_QUERY',
  FETCH_FAILED: 'PJ_FETCH_FAILED',
  INVALID_CHANGE: 'PJ_INVALID_CHANGE',
  CHANGE_FAILED: 'PJ_CHANGE_FAILED',
} as const;

export type PjErrorCode = (typeof PJ_ERROR)[keyof typeof PJ_ERROR];

export class PlanningJourneyError extends Error {
  readonly code: PjErrorCode;
  constructor(code: PjErrorCode, message: string) {
    super(message);
    this.name = 'PlanningJourneyError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 输入校验
// ---------------------------------------------------------------------------

const STATUS_VALUES: ReadonlyArray<PlanningJourneyRow['scheduleStatus']> = [
  'pending',
  'scheduled',
  'in_progress',
  'done',
  'delayed',
];

export function validateQuery(input: PlanningJourneyQuery): PlanningJourneyQuery {
  if (!Number.isInteger(input.page) || input.page < 1) {
    throw new PlanningJourneyError(PJ_ERROR.INVALID_QUERY, 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(input.pageSize) || input.pageSize < 1 || input.pageSize > 200) {
    throw new PlanningJourneyError(PJ_ERROR.INVALID_QUERY, 'pageSize 必须为 1..200 的整数');
  }
  if (input.status !== undefined && input.status !== 'all' && !STATUS_VALUES.includes(input.status)) {
    throw new PlanningJourneyError(PJ_ERROR.INVALID_QUERY, `非法 status: ${String(input.status)}`);
  }
  if (input.keyword !== undefined && input.keyword.length > 100) {
    throw new PlanningJourneyError(PJ_ERROR.INVALID_QUERY, 'keyword 长度不得超过 100');
  }
  return {
    keyword: input.keyword?.trim() ?? '',
    status: input.status ?? 'all',
    page: input.page,
    pageSize: input.pageSize,
  };
}

export function validateChangePayload(payload: {
  id: string;
  scheduleStatus: PlanningJourneyRow['scheduleStatus'];
}): void {
  if (!payload.id || typeof payload.id !== 'string') {
    throw new PlanningJourneyError(PJ_ERROR.INVALID_CHANGE, 'id 不能为空');
  }
  if (!STATUS_VALUES.includes(payload.scheduleStatus)) {
    throw new PlanningJourneyError(PJ_ERROR.INVALID_CHANGE, `非法 scheduleStatus: ${String(payload.scheduleStatus)}`);
  }
}

// ---------------------------------------------------------------------------
// service / repo（接真 API，不 mock）
// ---------------------------------------------------------------------------

/**
 * 2026-12-05：`POST /api/schedule/change` 实测 **501 NOT_IMPLEMENTED**
 * （契约在、handler 未实现），与银行账户「激活验证」同类。
 * 列表是真实数据、可用；写入口按第九节口径诚实降级，后端实现后改 true 即恢复。
 */
export const SCHEDULE_CHANGE_AVAILABLE = false;

export const PLANNING_JOURNEY_ENDPOINT = '/api/tnet/page/planningJourney';
export const SCHEDULE_CHANGE_ENDPOINT = '/api/schedule/change';

export async function fetchPlanningJourney(
  apiClient: ApiClient,
  query: PlanningJourneyQuery,
): Promise<PlanningJourneyPage> {
  const safe = validateQuery(query);
  try {
    // 2026-12-05：`status=all` 会被后端当成**字面值**去过滤（实测 rows 0 / total 0），
    // 而页面默认就是 'all' → 整页恒「暂无数据」（假 0）。选「全部状态」时**不传 status**。
    const params: Record<string, unknown> = {
      keyword: safe.keyword,
      page: safe.page,
      pageSize: safe.pageSize,
    };
    if (safe.status && safe.status !== 'all') {
      params.status = safe.status;
    }
    const res = await apiClient.get<PlanningJourneyPage>(PLANNING_JOURNEY_ENDPOINT, params);
    if (!res || !Array.isArray(res.rows)) {
      throw new PlanningJourneyError(PJ_ERROR.FETCH_FAILED, '响应格式非法');
    }
    return res;
  } catch (err) {
    if (err instanceof PlanningJourneyError) throw err;
    throw new PlanningJourneyError(
      PJ_ERROR.FETCH_FAILED,
      err instanceof Error ? err.message : '拉取排程跟进数据失败',
    );
  }
}

export async function submitScheduleChange(
  apiClient: ApiClient,
  payload: { id: string; scheduleStatus: PlanningJourneyRow['scheduleStatus'] },
): Promise<{ ok: boolean }> {
  validateChangePayload(payload);
  try {
    const res = await apiClient.post<{ ok: boolean }>(SCHEDULE_CHANGE_ENDPOINT, payload);
    if (!res || res.ok !== true) {
      throw new PlanningJourneyError(PJ_ERROR.CHANGE_FAILED, '排程变更未成功');
    }
    return res;
  } catch (err) {
    if (err instanceof PlanningJourneyError) throw err;
    throw new PlanningJourneyError(
      PJ_ERROR.CHANGE_FAILED,
      err instanceof Error ? err.message : '提交排程变更失败',
    );
  }
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

export const STATUS_LABEL: Record<PlanningJourneyRow['scheduleStatus'], string> = {
  pending: '待排程',
  scheduled: '已排程',
  in_progress: '进行中',
  done: '已完成',
  delayed: '已延期',
};

export function formatProgress(progress: number): string {
  // NaN/Infinity 无法表达进度：直接落到 0%，避免界面渲染出 "NaN%"。
  if (!Number.isFinite(progress)) return '0%';
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  return `${clamped}%`;
}

// ---------------------------------------------------------------------------
// 页面组件
// ---------------------------------------------------------------------------

export const PlanningJourney: React.FC<PlanningJourneyProps> = ({ apiClient, initialQuery }) => {
  const [query, setQuery] = useState<PlanningJourneyQuery>({
    keyword: initialQuery?.keyword ?? '',
    status: initialQuery?.status ?? 'all',
    page: initialQuery?.page ?? 1,
    pageSize: initialQuery?.pageSize ?? 20,
  });
  const [data, setData] = useState<PlanningJourneyPage | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const page = await fetchPlanningJourney(apiClient, query);
      setData(page);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [apiClient, query]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => {
    if (!data) return 1;
    return Math.max(1, Math.ceil(data.total / data.pageSize));
  }, [data]);

  const handleChangeStatus = useCallback(
    async (row: PlanningJourneyRow, next: PlanningJourneyRow['scheduleStatus']) => {
      if (submittingId) return;
      setSubmittingId(row.id);
      setError(null);
      try {
        await submitScheduleChange(apiClient, { id: row.id, scheduleStatus: next });
        await load();
      } catch (err) {
        setError(err instanceof Error ? err.message : '提交失败');
      } finally {
        setSubmittingId(null);
      }
    },
    [apiClient, load, submittingId],
  );

  return (
    <div className="planning-journey" data-testid="planning-journey-page">
      <ProtoPage
        eyebrow="PL-04 / 生产需求与排程跟进"
        title="生产需求与排程跟进"
        hint={
          <>
            每条需求从「未排程」到「已完成」走一条线：<strong>进度是按已完工重量的占比算的</strong>，
            不是人工填的百分比。交期为空说明需求本身没定交期，不是排程漏了。
          </>
        }
        tabs={[
          { label: '排程跟进（本步骤）', path: '/planning/journey', current: true },
          { label: '计划准备', path: '/page/planning-readiness' },
          { label: '批量排产', path: '/order/batch-planning' },
          { label: '订单追踪', path: '/trace/order' },
        ]}
        stepLabel={{ title: '计划链', note: '需求 → 排程 → 投产 → 完工 → 结算' }}
        steps={[
          { title: '需求汇总', owner: '计划', state: 'done' },
          { title: '排程', owner: '计划', state: 'current' },
          { title: '投产', owner: '车间' },
          { title: '完工', owner: '车间' },
          { title: '结算', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '需求', value: `${data?.total ?? 0} 条` },
              {
                label: '本页进行中',
                value: `${(data?.rows ?? []).filter((r) => r.scheduleStatus === 'in_progress').length} 条`,
                tone: 'amber',
              },
              {
                label: '本页已完工',
                value: `${(data?.rows ?? []).filter((r) => r.scheduleStatus === 'done').length} 条`,
              },
            ]}
          />
        }
      >
      <ProtoSection
        title="需求与排程清单"
        meta={`共 ${data?.total ?? 0} 条`}
        lead="按需求号或产品名搜。进度来自完工重量占比，交期与负责人现有数据多数为空——显示「来源缺失」而不是留白让人以为是 0。"
      >
      <section className="planning-journey__filters">
        <input
          aria-label="关键字"
          placeholder="需求号 / 产品名"
          value={query.keyword ?? ''}
          onChange={(e) => setQuery((q) => ({ ...q, keyword: e.target.value, page: 1 }))}
        />
        <select
          aria-label="排程状态"
          value={query.status ?? 'all'}
          onChange={(e) =>
            setQuery((q) => ({
              ...q,
              status: e.target.value as PlanningJourneyQuery['status'],
              page: 1,
            }))
          }
        >
          <option value="all">全部状态</option>
          {STATUS_VALUES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '查询'}
        </button>
      </section>

      {SCHEDULE_CHANGE_AVAILABLE ? null : (
        <div className="notice" data-testid="schedule-change-unavailable">
          <span>
            后端排程变更接口返回 501（契约在、未实现），「开始生产」按钮已置灰；
            本页只做跟进与核对，实际投产请在排产页操作。
          </span>
        </div>
      )}

      {error ? (
        <div className="notice" role="alert">
          <span>{error}</span>
        </div>
      ) : null}

      <div className="table-scroll">
      <table className="planning-journey__table data-table">
        <thead>
          <tr>
            <th>需求号</th>
            <th>产品</th>
            <th>数量</th>
            <th>交期（按工序无）</th>
            <th>排程状态</th>
            <th>进度</th>
            <th>负责人（现有数据没有）</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {data && data.rows.length > 0 ? (
            data.rows.map((row) => (
              <tr key={row.id} data-testid={`row-${row.id}`}>
                <td>{row.demandNo}</td>
                <td>{row.productName}</td>
                <td>{row.quantity}</td>
                <td>{row.dueDate || '来源缺失'}</td>
                <td>{STATUS_LABEL[row.scheduleStatus] ?? (row.scheduleStatus || '来源缺失')}</td>
                <td>{formatProgress(row.progress)}</td>
                <td>{row.owner || '来源缺失'}</td>
                <td>
                  <button
                    type="button"
                    disabled={
                      !SCHEDULE_CHANGE_AVAILABLE || submittingId === row.id || row.scheduleStatus === 'done'
                    }
                    onClick={() => void handleChangeStatus(row, 'in_progress')}
                  >
                    开始生产
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={8}>{loading ? '加载中…' : '暂无数据'}</td>
            </tr>
          )}
        </tbody>
      </table>
      </div>

      <footer className="planning-journey__pager">
        <button
          type="button"
          disabled={query.page <= 1 || loading}
          onClick={() => setQuery((q) => ({ ...q, page: q.page - 1 }))}
        >
          上一页
        </button>
        <span>
          第 {query.page} / {totalPages} 页
        </span>
        <button
          type="button"
          disabled={query.page >= totalPages || loading}
          onClick={() => setQuery((q) => ({ ...q, page: q.page + 1 }))}
        >
          下一页
        </button>
      </footer>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
};

export default PlanningJourney;
