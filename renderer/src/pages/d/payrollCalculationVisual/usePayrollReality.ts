import { useEffect, useState } from 'react';

// N50 · HR-02 工资与提成草算 —— 真口径只读 hook（接 payroll-summary + payroll-checks + payroll/variance）。
// 只读，不写任何业务状态；工资计算几乎没有数据（payroll_run/line 各 1 行 LEGACY 占位、工资单 0），
// 而在册员工 4,030 人、日工时 statWorkerDaily 95,486 行 —— 工时海量，工资没算过。

export interface PayrollRealitySummary {
  runs: number;
  lines: number;
  adjustments: number;
  statements: number;
  employees: number;
  laborDays: number;
}

export interface PayrollRealityState {
  loading: boolean;
  error: string | null;
  summary: PayrollRealitySummary | null;
  note: string | null;
  checksTotal: number | null;
  varianceTotal: number | null;
  varianceNote: string | null;
}

export function usePayrollReality(): PayrollRealityState {
  const [state, setState] = useState<PayrollRealityState>({
    loading: true,
    error: null,
    summary: null,
    note: null,
    checksTotal: null,
    varianceTotal: null,
    varianceNote: null,
  });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (typeof fetch !== 'function') {
          if (alive) {
            setState({
              loading: false,
              error: '当前环境不支持请求',
              summary: null,
              note: null,
              checksTotal: null,
              varianceTotal: null,
              varianceNote: null,
            });
          }
          return;
        }
        const [sumRes, checksRes, varRes] = await Promise.all([
          fetch('/api/tnet/page/payroll-summary'),
          fetch('/api/tnet/payroll-checks'),
          fetch('/api/tnet/payroll/variance'),
        ]);
        if (!sumRes.ok) throw new Error(`payroll-summary HTTP ${sumRes.status}`);
        const sumData = (await sumRes.json()) as { summary?: PayrollRealitySummary; note?: string };
        const checksData = checksRes.ok
          ? ((await checksRes.json()) as { total?: number })
          : null;
        const varData = varRes.ok
          ? ((await varRes.json()) as { total?: number; note?: string })
          : null;
        if (!alive) return;
        setState({
          loading: false,
          error: null,
          summary: sumData.summary ?? null,
          note: sumData.note ?? null,
          checksTotal: typeof checksData?.total === 'number' ? checksData.total : null,
          varianceTotal: typeof varData?.total === 'number' ? varData.total : null,
          varianceNote: varData?.note ?? null,
        });
      } catch (e) {
        if (alive) {
          setState({
            loading: false,
            error: e instanceof Error ? e.message : '读取失败',
            summary: null,
            note: null,
            checksTotal: null,
            varianceTotal: null,
            varianceNote: null,
          });
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return state;
}
