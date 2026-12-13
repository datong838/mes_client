import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface DispatchAssignment {
  id: string;
  orderNo: string;
  workCenter: string;
  operator: string;
  shift: string;
  plannedStart: string;
  plannedEnd: string;
  status: 'planned' | 'in_progress' | 'done' | 'handover';
  handoverNote?: string;
  /** F32：该操作员本工序近 90 天出勤天数与累计分钟（statWorkerDaily；无记录/多人拼接为 null） */
  skill90d?: { days: number; totalMinutes: number } | null;
}

export interface DispatchReadApi {
  listAssignments(params: { workCenter?: string; shift?: string }): Promise<DispatchAssignment[]>;
}

export interface DispatchReadPageProps {
  api: DispatchReadApi;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; code: string; message: string }
  | { kind: 'ready'; items: DispatchAssignment[] };

export const ERR_INVALID_FILTER = 'E_INVALID_FILTER';
export const ERR_FETCH_FAILED = 'E_FETCH_FAILED';

export function validateFilter(workCenter: string, shift: string): { ok: true } | { ok: false; code: string; message: string } {
  if (workCenter.length > 64) {
    return { ok: false, code: ERR_INVALID_FILTER, message: '工作中心名称过长（最多 64 字符）' };
  }
  if (shift.length > 32) {
    return { ok: false, code: ERR_INVALID_FILTER, message: '班次名称过长（最多 32 字符）' };
  }
  return { ok: true };
}

const STATUS_LABEL: Record<DispatchAssignment['status'], string> = {
  planned: '已计划',
  in_progress: '进行中',
  done: '已完成',
  handover: '待交接',
};

export function DispatchReadPage({ api }: DispatchReadPageProps): JSX.Element {
  const [workCenter, setWorkCenter] = useState('');
  const [shift, setShift] = useState('');
  const [state, setState] = useState<LoadState>({ kind: 'idle' });

  const load = useCallback(async () => {
    const check = validateFilter(workCenter, shift);
    if (!check.ok) {
      setState({ kind: 'error', code: check.code, message: check.message });
      return;
    }
    setState({ kind: 'loading' });
    try {
      const items = await api.listAssignments({
        workCenter: workCenter.trim() === '' ? undefined : workCenter.trim(),
        shift: shift.trim() === '' ? undefined : shift.trim(),
      });
      setState({ kind: 'ready', items });
    } catch (err) {
      const message = err instanceof Error ? err.message : '未知错误';
      setState({ kind: 'error', code: ERR_FETCH_FAILED, message });
    }
  }, [api, workCenter, shift]);

  useEffect(() => {
    void load();
  }, [load]);

  const summary = useMemo(() => {
    if (state.kind !== 'ready') {
      return { total: 0, handover: 0 };
    }
    return {
      total: state.items.length,
      handover: state.items.filter((it) => it.status === 'handover').length,
    };
  }, [state]);

  return (
    <div className="dispatch-read-page" data-testid="dispatch-read-page">
      <header className="dispatch-read-header">
        <h1>派工安排与现场交接</h1>
        <p className="dispatch-read-summary" data-testid="dispatch-read-summary">
          共 {summary.total} 条派工，待交接 {summary.handover} 条
        </p>
      </header>

      <section className="dispatch-read-filters">
        <label>
          工作中心
          <input
            data-testid="filter-work-center"
            value={workCenter}
            onChange={(e) => setWorkCenter(e.target.value)}
            placeholder="全部"
          />
        </label>
        <label>
          班次
          <input
            data-testid="filter-shift"
            value={shift}
            onChange={(e) => setShift(e.target.value)}
            placeholder="全部"
          />
        </label>
        <button type="button" data-testid="btn-refresh" onClick={() => void load()}>
          刷新
        </button>
      </section>

      {state.kind === 'loading' && (
        <div className="dispatch-read-loading" data-testid="dispatch-read-loading">
          加载中…
        </div>
      )}

      {state.kind === 'error' && (
        <div className="dispatch-read-error" data-testid="dispatch-read-error" role="alert">
          [{state.code}] {state.message}
        </div>
      )}

      {state.kind === 'ready' && (
        <table className="dispatch-read-table" data-testid="dispatch-read-table">
          <thead>
            <tr>
              <th>工单号</th>
              <th>工作中心</th>
              <th>操作员</th>
              <th>班次</th>
              <th>计划开始</th>
              <th>计划结束</th>
              <th>状态</th>
              <th>交接备注</th>
            </tr>
          </thead>
          <tbody>
            {state.items.length === 0 ? (
              <tr>
                <td colSpan={8} data-testid="dispatch-read-empty">
                  暂无派工安排
                </td>
              </tr>
            ) : (
              state.items.map((it) => (
                <tr key={it.id} data-testid={`dispatch-row-${it.id}`}>
                  <td>{it.orderNo}</td>
                  <td>{it.workCenter}</td>
                  <td>{it.operator}{it.skill90d ? (
                    <span
                      style={{ marginLeft: 6, fontSize: 11, color: '#16835b', cursor: 'default' }}
                      title={`本工序近90天：出勤 ${it.skill90d.days} 天，累计 ${Math.round(it.skill90d.totalMinutes / 60)} 小时（statWorkerDaily 真实口径）`}
                    >★{it.skill90d.days}天</span>
                  ) : null}</td>
                  <td>{it.shift}</td>
                  <td>{it.plannedStart}</td>
                  <td>{it.plannedEnd}</td>
                  <td>{STATUS_LABEL[it.status]}</td>
                  <td>{it.handoverNote ?? '-'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default DispatchReadPage;
