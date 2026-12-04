import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * H.page.shiftTaskProgress —— 班组产出与工时（按工作日）
 *
 * 业务位置：车间工时与完工量的日汇总，是工资草算（按工时/计件）、产能分析与
 * 班次交接的共同底数。
 *
 * 老库事实（服务端 review-shop.page.ts 已核实）：
 *   produceWorkers 只有 startTime（日期粒度），**没有班次号、没有任务明细、没有班组**，
 *   所以这里按「工作日」聚合：完工凭证数（distinct flowVouId）+ 工时合计（workHour）。
 *   历史数据都是已完工的，progress 恒 100，不用它表达「进行中」。
 *   服务端固定取最近 14 个工作日，所以页面不做分页、不做状态筛选。
 */

export interface ShiftDaySummary {
  /** 工作日 YYYY-MM-DD（老库 startTime 前 10 位） */
  workDate: string;
  /** 当日完工凭证数（去重 flowVouId） */
  voucherCount: number;
  /** 当日工时合计（小时） */
  totalHours: number;
  /** 完成度，历史数据恒 100 */
  progress: number;
}

export interface ShiftTaskProgressResponse {
  items: ShiftDaySummary[];
  total: number;
  page: number;
  pageSize: number;
  note?: string;
}

export const ShiftTaskProgressErrorCode = {
  INVALID_QUERY: 'SHIFT_TASK_PROGRESS_INVALID_QUERY',
  INVALID_RESPONSE: 'SHIFT_TASK_PROGRESS_INVALID_RESPONSE',
  FETCH_FAILED: 'SHIFT_TASK_PROGRESS_FETCH_FAILED',
} as const;

export type ShiftTaskProgressErrorCodeType =
  (typeof ShiftTaskProgressErrorCode)[keyof typeof ShiftTaskProgressErrorCode];

export class ShiftTaskProgressError extends Error {
  readonly code: ShiftTaskProgressErrorCodeType;

  constructor(code: ShiftTaskProgressErrorCodeType, message: string) {
    super(message);
    this.name = 'ShiftTaskProgressError';
    this.code = code;
  }
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 实现）。 */
export interface ApiClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
}

export const SHIFT_TASK_PROGRESS_API_PATH = '/api/tnet/page/shiftTaskProgress';

function num(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function validateResponse(raw: unknown): ShiftTaskProgressResponse {
  if (typeof raw !== 'object' || raw === null) {
    throw new ShiftTaskProgressError(ShiftTaskProgressErrorCode.INVALID_RESPONSE, '响应不是对象');
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.items)) {
    throw new ShiftTaskProgressError(
      ShiftTaskProgressErrorCode.INVALID_RESPONSE,
      '响应缺少 items 数组',
    );
  }
  const items: ShiftDaySummary[] = obj.items.map((it, idx) => {
    if (typeof it !== 'object' || it === null) {
      throw new ShiftTaskProgressError(
        ShiftTaskProgressErrorCode.INVALID_RESPONSE,
        `items[${idx}] 不是对象`,
      );
    }
    const row = it as Record<string, unknown>;
    const workDate = String(row.shiftDate ?? row.workDate ?? row.id ?? '');
    if (!workDate) {
      throw new ShiftTaskProgressError(
        ShiftTaskProgressErrorCode.INVALID_RESPONSE,
        `items[${idx}] 缺少工作日`,
      );
    }
    return {
      workDate,
      voucherCount: num(row.voucherCount),
      totalHours: num(row.totalHours),
      progress: num(row.progress),
    };
  });
  return {
    items,
    total: num(obj.total) || items.length,
    page: num(obj.page) || 1,
    pageSize: num(obj.pageSize) || items.length,
    note: typeof obj.note === 'string' ? obj.note : undefined,
  };
}

export async function fetchShiftTaskProgress(client: ApiClient): Promise<ShiftTaskProgressResponse> {
  let raw: unknown;
  try {
    raw = await client.get<unknown>(SHIFT_TASK_PROGRESS_API_PATH);
  } catch (err) {
    throw new ShiftTaskProgressError(
      ShiftTaskProgressErrorCode.FETCH_FAILED,
      `拉取班组工时失败: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
  return validateResponse(raw);
}

export interface ShiftTaskProgressPageProps {
  client: ApiClient;
}

function formatHours(h: number): string {
  return h.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function ShiftTaskProgressPage(props: ShiftTaskProgressPageProps): React.ReactElement {
  const { client } = props;
  const [data, setData] = useState<ShiftTaskProgressResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await fetchShiftTaskProgress(client));
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    void load();
  }, [load]);

  const rows = useMemo(() => data?.items ?? [], [data]);
  const totalHours = useMemo(() => rows.reduce((s, r) => s + r.totalHours, 0), [rows]);
  const totalVouchers = useMemo(() => rows.reduce((s, r) => s + r.voucherCount, 0), [rows]);
  const avgPerDay = rows.length > 0 ? totalHours / rows.length : 0;

  return (
    <div data-testid="shift-task-progress-page">
      <ProtoPage
        eyebrow="PROD-09 / 班组产出与工时"
        title="班组产出与工时"
        hint={
          <>
            按工作日汇总的完工凭证数与工时合计，用于工资草算与产能分析。
            班组记录只有日期粒度，没有班次号与任务明细——照实按日汇总，不编班次。
          </>
        }
        tabs={[
          { label: '班组产出（本步骤）', path: '/more/shift-task-progress', current: true },
          { label: '班次交接', path: '/more/shift-handoff' },
          { label: '薪资计算', path: '/finance/payroll-calculation' },
          { label: '生产日报', path: '/production/output-history' },
        ]}
        stepLabel={{ title: '生产链', note: '开工 → 报工 → 工时归集 → 草算 → 发薪' }}
        steps={[
          { title: '现场开工', owner: '操作工', state: 'done' },
          { title: '实际报工', owner: '操作工', state: 'done' },
          { title: '工时归集', owner: '车间 / 人事', state: 'current' },
          { title: '工资草算', owner: '人事', state: 'todo' },
          { title: '发布清偿', owner: '财务', state: 'todo' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '工作日', value: `${rows.length} 天` },
              { label: '完工凭证', value: `${totalVouchers} 张` },
              { label: '工时合计', value: `${formatHours(totalHours)} h` },
              { label: '日均', value: `${formatHours(avgPerDay)} h` },
            ]}
          />
        }
      >
      <div className="toolbar">
        <button type="button" onClick={() => void load()} disabled={loading} data-testid="refresh-button">
          {loading ? '加载中…' : '刷新'}
        </button>
      </div>
      {error !== null ? (
        <div className="notice" role="alert" data-testid="error-banner">
          <span>{error}</span>
        </div>
      ) : null}

      {data ? (
        <div className="summary-bar" data-testid="summary">
          <span>工作日 {rows.length} 天</span>
          <span>完工凭证 {totalVouchers} 张</span>
          <span>工时合计 {formatHours(totalHours)} h</span>
          <span>日均 {formatHours(avgPerDay)} h</span>
        </div>
      ) : null}

      <ProtoSection
        title="按工作日汇总"
        meta={`最近 ${rows.length || 14} 个工作日`}
        lead="完工凭证数按凭证号去重、工时按天合计——这是工资草算的来源之一，不是产量结论。日报上的状态是「做完了没」，和「做了多少支」是两回事，不给完成率。"
      >
        <div className="table-scroll">
        <table className="shift-task-progress-table" data-testid="shift-day-table">
        <thead>
          <tr>
            <th>工作日</th>
            <th className="number">完工凭证数</th>
            <th className="number">工时合计(h)</th>
            <th className="number">单凭证均工时(h)</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={5} data-testid="empty-row">
                {loading ? '加载中…' : '暂无班组工时记录'}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.workDate} data-testid={`row-${row.workDate}`}>
                <td>{row.workDate}</td>
                <td className="number">{row.voucherCount}</td>
                <td className="number">{formatHours(row.totalHours)}</td>
                <td className="number">
                  {row.voucherCount > 0 ? formatHours(row.totalHours / row.voucherCount) : '—'}
                </td>
                <td>{row.progress >= 100 ? '已完工' : '进行中'}</td>
              </tr>
            ))
          )}
        </tbody>
        </table>
        </div>
        {data?.note ? (
          <p className="shift-task-progress-note" data-testid="note">
            {data.note}
          </p>
        ) : null}
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="3 条">
          <p>
            <strong>工时是草算来源，不是产量。</strong> 工资来源由任职、工时、计件、补贴扣款几块拼成；这里提供的工时合计只是其中一块，不单独下结论。
          </p>
          <p>
            <strong>日报状态 ≠ 产量。</strong> 「已完工 / 进行中」说的是工序做没做完，完工量（kg）和计划量（支）不同口径，硬给完成率会算错。
          </p>
          <p>
            <strong>没有班次号就不编班次。</strong> 老库班组记录只有日期粒度（produceWorkers.startTime），这里按工作日汇总，班次与任务明细标「来源缺失」。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

/**
 * 自取数的包装（路由 /shift/task-progress 用这一个，不依赖注入）。
 * 统一走相对路径，开发时由 vite 代理转发。
 */
const browserClient: ApiClient = {
  async get<T>(path: string): Promise<T> {
    const res = await fetch(path, { headers: { Accept: 'application/json' } });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  },
};

export const ShiftTaskProgressLivePage: React.FC = () => <ShiftTaskProgressPage client={browserClient} />;

export default ShiftTaskProgressPage;
