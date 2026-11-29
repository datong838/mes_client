import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface PayrollCorrectionDraft {
  id: string;
  employeeId: string;
  employeeName: string;
  period: string;
  field: string;
  originalValue: string;
  correctedValue: string;
  reason: string;
  status: 'draft' | 'submitted' | 'approved' | 'rejected';
  updatedAt: string;
}

export interface PayrollCorrectionApi {
  listMyDrafts(employeeId: string): Promise<PayrollCorrectionDraft[]>;
}

export interface PayrollCorrectionPageProps {
  api: PayrollCorrectionApi;
  employeeId: string;
}

export type PageState =
  | { kind: 'loading' }
  | { kind: 'error'; code: string; message: string }
  | { kind: 'ready'; drafts: PayrollCorrectionDraft[] };

export const ERR_INVALID_EMPLOYEE = 'E_INVALID_EMPLOYEE';
export const ERR_FETCH_FAILED = 'E_FETCH_FAILED';

export function validateEmployeeId(employeeId: unknown): { ok: true; value: string } | { ok: false; code: string; message: string } {
  if (typeof employeeId !== 'string' || employeeId.trim().length === 0) {
    return { ok: false, code: ERR_INVALID_EMPLOYEE, message: 'employeeId 不能为空' };
  }
  return { ok: true, value: employeeId.trim() };
}

export function filterDrafts(drafts: PayrollCorrectionDraft[]): PayrollCorrectionDraft[] {
  return drafts.filter((d) => d.status === 'draft');
}

export function PayrollCorrectionPage(props: PayrollCorrectionPageProps): JSX.Element {
  const [state, setState] = useState<PageState>({ kind: 'loading' });
  const [reloadToken, setReloadToken] = useState<number>(0);

  const load = useCallback(async () => {
    const check = validateEmployeeId(props.employeeId);
    if (!check.ok) {
      setState({ kind: 'error', code: check.code, message: check.message });
      return;
    }
    setState({ kind: 'loading' });
    try {
      const drafts = await props.api.listMyDrafts(check.value);
      setState({ kind: 'ready', drafts: filterDrafts(drafts) });
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载工资更正草稿失败';
      setState({ kind: 'error', code: ERR_FETCH_FAILED, message });
    }
  }, [props.api, props.employeeId]);

  useEffect(() => {
    void load();
  }, [load, reloadToken]);

  const body = useMemo(() => {
    if (state.kind === 'loading') {
      return <div data-testid="pc-loading">加载中…</div>;
    }
    if (state.kind === 'error') {
      return (
        <div data-testid="pc-error" role="alert">
          <span>{state.code}</span>
          <span>{state.message}</span>
          <button type="button" onClick={() => setReloadToken((n) => n + 1)}>重试</button>
        </div>
      );
    }
    if (state.drafts.length === 0) {
      return <div data-testid="pc-empty">暂无工资更正草稿</div>;
    }
    return (
      <table data-testid="pc-table">
        <thead>
          <tr>
            <th>期间</th>
            <th>字段</th>
            <th>原值</th>
            <th>更正后</th>
            <th>原因</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          {state.drafts.map((d) => (
            <tr key={d.id} data-testid={`pc-row-${d.id}`}>
              <td>{d.period}</td>
              <td>{d.field}</td>
              <td>{d.originalValue}</td>
              <td>{d.correctedValue}</td>
              <td>{d.reason}</td>
              <td>{d.updatedAt}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }, [state]);

  return (
    <section data-testid="payroll-correction-page">
      <header>
        <h1>我的工资更正草稿</h1>
        <button type="button" onClick={() => setReloadToken((n) => n + 1)}>刷新</button>
      </header>
      {body}
    </section>
  );
}

export default PayrollCorrectionPage;
