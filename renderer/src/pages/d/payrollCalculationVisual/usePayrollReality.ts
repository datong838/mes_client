import { useEffect, useState } from 'react';

// N50 · HR-02 工资与提成草算 —— 真口径只读 hook（接 payroll-summary + payroll-checks + payroll/variance
// + payrollSettlement + payslips，全部 GET 只读，不写任何业务状态）。
// 2026-12-21 第二十四轮：补读现有工资单（结算台账）与工资条，页面口径与「工资发布、支付核实与申诉」同一笔数据。

export interface PayrollRealitySummary {
  runs: number;
  lines: number;
  adjustments: number;
  statements: number;
  employees: number;
  laborDays: number;
}

export interface PayrollRunBrief {
  runId: string;
  period: string | null;
  employeeCount: number | null;
  totalGross: number | null;
  totalNet: number | null;
  status: string | null;
}

export interface PayrollRealityState {
  loading: boolean;
  error: string | null;
  summary: PayrollRealitySummary | null;
  note: string | null;
  checksTotal: number | null;
  varianceTotal: number | null;
  varianceNote: string | null;
  settlementTotal: number | null;
  settlementLatest: PayrollRunBrief | null;
  payslipsTotal: number | null;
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
    settlementTotal: null,
    settlementLatest: null,
    payslipsTotal: null,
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
              settlementTotal: null,
              settlementLatest: null,
              payslipsTotal: null,
            });
          }
          return;
        }
        const [sumRes, checksRes, varRes, settleRes, slipsRes] = await Promise.all([
          fetch('/api/tnet/page/payroll-summary'),
          fetch('/api/tnet/payroll-checks'),
          fetch('/api/tnet/payroll/variance'),
          fetch('/api/tnet/page/payrollSettlement?page=1&pageSize=1'),
          fetch('/api/tnet/page/payslipAppeal/payslips?page=1&pageSize=1'),
        ]);
        if (!sumRes.ok) throw new Error(`payroll-summary HTTP ${sumRes.status}`);
        const sumData = (await sumRes.json()) as { summary?: PayrollRealitySummary; note?: string };
        const checksData = checksRes.ok
          ? ((await checksRes.json()) as { total?: number })
          : null;
        const varData = varRes.ok
          ? ((await varRes.json()) as { total?: number; note?: string })
          : null;
        const settleData = settleRes.ok
          ? ((await settleRes.json()) as {
              total?: number;
              items?: Array<Record<string, unknown>>;
            })
          : null;
        const slipsData = slipsRes.ok ? ((await slipsRes.json()) as { total?: number }) : null;
        const first = settleData?.items?.[0];
        if (!alive) return;
        setState({
          loading: false,
          error: null,
          summary: sumData.summary ?? null,
          note: sumData.note ?? null,
          checksTotal: typeof checksData?.total === 'number' ? checksData.total : null,
          varianceTotal: typeof varData?.total === 'number' ? varData.total : null,
          varianceNote: varData?.note ?? null,
          settlementTotal: typeof settleData?.total === 'number' ? settleData.total : null,
          settlementLatest: first
            ? {
                runId: String(first.runId ?? first.id ?? ''),
                period: first.period ? String(first.period) : null,
                employeeCount: typeof first.employeeCount === 'number' ? first.employeeCount : null,
                totalGross: typeof first.totalGross === 'number' ? first.totalGross : null,
                totalNet: typeof first.totalNet === 'number' ? first.totalNet : null,
                status: first.status ? String(first.status) : null,
              }
            : null,
          payslipsTotal: typeof slipsData?.total === 'number' ? slipsData.total : null,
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
            settlementTotal: null,
            settlementLatest: null,
            payslipsTotal: null,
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
