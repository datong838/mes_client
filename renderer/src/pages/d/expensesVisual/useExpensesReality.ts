import { useEffect, useState } from 'react';

// N48 · FIN-05 费用、报销与用途控制 —— 费用域真口径只读 hook（接 /api/tnet/page/expenses-summary）。
// 只读，不写任何业务状态；费用域 6 张真表现状 0 行、老库 schema 探针 1+1、员工 4,030。

export interface ExpensesRealitySummary {
  expenseDocuments: number;
  lifecycleControls: number;
  lifecycleEvents: number;
  freightApplications: number;
  commissionAllocations: number;
  moldMaintenanceAllocations: number;
  legacyFeeCatalog: number;
  legacyFeeDetails: number;
  employees: number;
}

export interface ExpensesRealityState {
  loading: boolean;
  error: string | null;
  summary: ExpensesRealitySummary | null;
  note: string | null;
}

const EMPTY: ExpensesRealityState = {
  loading: true,
  error: null,
  summary: null,
  note: null,
};

export function useExpensesReality(): ExpensesRealityState {
  const [state, setState] = useState<ExpensesRealityState>(EMPTY);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        if (typeof fetch !== 'function') {
          if (alive) setState({ loading: false, error: '当前环境不支持请求', summary: null, note: null });
          return;
        }
        const res = await fetch('/api/tnet/page/expenses-summary');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { summary?: ExpensesRealitySummary; note?: string };
        if (!alive) return;
        setState({
          loading: false,
          error: null,
          summary: data.summary ?? null,
          note: data.note ?? null,
        });
      } catch (e) {
        if (alive) {
          setState({
            loading: false,
            error: e instanceof Error ? e.message : '读取失败',
            summary: null,
            note: null,
          });
        }
      }
    };
    void load();
    return () => {
      alive = false;
    };
  }, []);

  return state;
}
