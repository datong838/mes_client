import React from 'react';
import { useEffect, useState } from 'react';

// N49 · HR-01 任职与资格 —— 真口径只读核对区（接 /api/tnet/page/people-reality）。
// 只读核对，不办理、不写任何业务状态（B08 纪律）；原办理区不受影响。

export interface PeopleRealitySummary {
  employees: number;
  employeesActive: number;
  employeesInactive: number;
  assignments: number;
  contracts: number;
  contractRenewals: number;
  operatorQualifications: number;
  positions: number;
  departments: number;
  payrollRuns: number;
  payrollLines: number;
  laborEntries: number;
}

interface PeopleRealityState {
  loading: boolean;
  error: string | null;
  summary: PeopleRealitySummary | null;
  reason: string | null;
  note: string | null;
}

const fmt = (v: number | null | undefined): string =>
  typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';

const ROWS: Array<{ key: keyof PeopleRealitySummary; label: string }> = [
  { key: 'employees', label: '员工' },
  { key: 'employeesActive', label: '在册员工' },
  { key: 'employeesInactive', label: '非在册' },
  { key: 'assignments', label: '任职' },
  { key: 'contracts', label: '合同' },
  { key: 'contractRenewals', label: '合同续签' },
  { key: 'operatorQualifications', label: '作业资格' },
  { key: 'positions', label: '岗位' },
  { key: 'departments', label: '部门' },
  { key: 'payrollRuns', label: '工资草算' },
  { key: 'payrollLines', label: '工资行' },
  { key: 'laborEntries', label: '工时记录' },
];

export default function PeopleRealityReview() {
  const [state, setState] = useState<PeopleRealityState>({
    loading: true,
    error: null,
    summary: null,
    reason: null,
    note: null,
  });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (typeof fetch !== 'function') {
          if (alive) setState({ loading: false, error: '当前环境不支持请求', summary: null, reason: null, note: null });
          return;
        }
        const res = await fetch('/api/tnet/page/people-reality', { headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const d = (await res.json()) as {
          summary?: PeopleRealitySummary;
          reason?: string;
          note?: string;
        };
        if (!alive) return;
        setState({
          loading: false,
          error: null,
          summary: d.summary ?? null,
          reason: d.reason ?? null,
          note: d.note ?? null,
        });
      } catch (e) {
        if (alive) {
          setState({
            loading: false,
            error: e instanceof Error ? e.message : '读取失败',
            summary: null,
            reason: null,
            note: null,
          });
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const { loading, error, summary, reason, note } = state;

  return (
    <section
      className="pq-reality-review"
      data-testid="people-reality-review"
      aria-label="人员任职与资格真口径核对"
    >
      <div className="ui-panel-head">
        <h3>人员任职与资格真口径（只读核对）</h3>
      </div>
      {loading ? (
        <p className="pq-reality-note">正在读取人员任职与资格真实口径…</p>
      ) : error ? (
        <p className="pq-reality-empty">读取失败：{error}</p>
      ) : !summary ? (
        <p className="pq-reality-empty">人员任职与资格真口径暂不可用。</p>
      ) : (
        <>
          <div className="pq-reality-grid">
            {ROWS.map((r) => (
              <div className="pq-reality-cell" key={r.key}>
                <small>{r.label}</small>
                <strong>{fmt(summary[r.key])}</strong>
              </div>
            ))}
          </div>
          {reason ? <p className="pq-reality-note">{reason}</p> : null}
          {note ? <p className="pq-reality-note">{note}</p> : null}
          <p className="pq-reality-foot">
            来源：GET /api/tnet/page/people-reality · 只读核对，不写任何业务状态。
          </p>
        </>
      )}
    </section>
  );
}
