import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * D.page.payrollSettlement —— 工资发布与清偿
 *
 * 2026-12-02 以老库为准改造（接线台账 §6.2）：
 *   服务端 `GET page/payrollSettlement` 返回**工资单（run）级**记录
 *   （runId/period/departmentCode/employeeCount/totalGross/totalNet/status/calculatedAt/lineCount），
 *   没有"逐人结算行"；服务端 publish/settle 也是**按单**流转（POST …/{runId}/publish|settle）。
 *   原页面按"员工行 + 批量 ids"设计，与老库语义不符 → 改为按工资单展示；
 *   逐人明细由另一条路由（page/payslipAppeal/payslips）展开，不混进本页。
 *   批量按钮保留：内部对每个 runId 逐个调用，任一失败整体抛出（不静默吞掉）。
 */

export interface PayrollSettlementRow {
  /** 工资单 id（= runId） */
  id: string;
  runId: string;
  period: string;
  departmentCode: string | null;
  employeeCount: number;
  totalGross: number;
  totalNet: number;
  status: 'calculated' | 'published' | 'settled';
  calculatedAt: string | null;
  lineCount: number;
}

export interface PayrollSettlementApi {
  list(period: string): Promise<PayrollSettlementRow[]>;
  publish(ids: string[]): Promise<{ published: string[] }>;
  settle(ids: string[]): Promise<{ settled: string[] }>;
}

export interface PayrollSettlementPageProps {
  api: PayrollSettlementApi;
  initialPeriod?: string;
}

export type PageError = { code: string; message: string };

export const ERROR_CODES = {
  INVALID_PERIOD: 'E_INVALID_PERIOD',
  EMPTY_SELECTION: 'E_EMPTY_SELECTION',
  INVALID_TRANSITION: 'E_INVALID_TRANSITION',
  API_FAILURE: 'E_API_FAILURE',
} as const;

const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function validatePeriod(period: string): PageError | null {
  if (typeof period !== 'string' || !PERIOD_PATTERN.test(period)) {
    return { code: ERROR_CODES.INVALID_PERIOD, message: '结算周期格式必须为 YYYY-MM' };
  }
  return null;
}

export function validateSelection(ids: string[]): PageError | null {
  if (!Array.isArray(ids) || ids.length === 0) {
    return { code: ERROR_CODES.EMPTY_SELECTION, message: '请至少选择一条工资记录' };
  }
  if (ids.some((id) => typeof id !== 'string' || id.trim().length === 0)) {
    return { code: ERROR_CODES.EMPTY_SELECTION, message: '选择项包含非法记录标识' };
  }
  return null;
}

export function validateTransition(
  rows: PayrollSettlementRow[],
  ids: string[],
  action: 'publish' | 'settle',
): PageError | null {
  const map = new Map(rows.map((r) => [r.id, r]));
  for (const id of ids) {
    const row = map.get(id);
    if (!row) {
      return { code: ERROR_CODES.INVALID_TRANSITION, message: `工资单不存在: ${id}` };
    }
    // 服务端状态机：calculated --publish--> published --settle--> settled
    if (action === 'publish' && row.status !== 'calculated') {
      return { code: ERROR_CODES.INVALID_TRANSITION, message: `工资单 ${id} 当前 ${row.status}，不能发布（要求 calculated）` };
    }
    if (action === 'settle' && row.status !== 'published') {
      return { code: ERROR_CODES.INVALID_TRANSITION, message: `工资单 ${id} 当前 ${row.status}，不能清偿（要求 published）` };
    }
  }
  return null;
}

function formatAmount(value: number): string {
  return Number.isFinite(value) ? value.toFixed(2) : '—';
}

export function PayrollSettlementPage(props: PayrollSettlementPageProps): React.ReactElement {
  const { api, initialPeriod } = props;
  const [period, setPeriod] = useState<string>(initialPeriod ?? '');
  const [rows, setRows] = useState<PayrollSettlementRow[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<PageError | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [busy, setBusy] = useState<boolean>(false);

  const load = useCallback(
    async (targetPeriod: string) => {
      // 周期可留空：服务端不传 period 即查全部（工资单由"工资计算"生成，老库无历史）
      if (targetPeriod.trim() !== '') {
        const periodError = validatePeriod(targetPeriod);
        if (periodError) {
          setError(periodError);
          return;
        }
      }
      setLoading(true);
      setError(null);
      try {
        const data = await api.list(targetPeriod.trim());
        setRows(data);
        setSelected([]);
      } catch (e) {
        setError({ code: ERROR_CODES.API_FAILURE, message: (e as Error).message || '加载失败' });
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  useEffect(() => {
    void load(period);
  }, [load, period]);

  const toggle = useCallback((id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const runAction = useCallback(
    async (action: 'publish' | 'settle') => {
      const selectionError = validateSelection(selected);
      if (selectionError) {
        setError(selectionError);
        return;
      }
      const transitionError = validateTransition(rows, selected, action);
      if (transitionError) {
        setError(transitionError);
        return;
      }
      setBusy(true);
      setError(null);
      try {
        if (action === 'publish') {
          await api.publish(selected);
        } else {
          await api.settle(selected);
        }
        await load(period);
      } catch (e) {
        setError({ code: ERROR_CODES.API_FAILURE, message: (e as Error).message || '操作失败' });
      } finally {
        setBusy(false);
      }
    },
    [api, load, period, rows, selected],
  );

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, r) => {
        acc.gross += r.totalGross;
        acc.net += r.totalNet;
        return acc;
      },
      { gross: 0, net: 0 },
    );
  }, [rows]);

  return (
    <div className="payroll-settlement-page" data-testid="payroll-settlement-page">
      <ProtoPage
        eyebrow="HR-04 / 工资发布与清偿"
        title="工资发布与清偿"
        hint={<>先看条件与输入：<strong>草算是不是最终版、批准过没过、账号全不全</strong>——三样缺一，发布就是空转。发出去的那一版不可变，要改走补发或扣回，新增一条并写原因。</>}
        tabs={[
          { label: '人事发薪前走查', path: '/finance/people-review-walkthrough' },
          { label: '薪资计算', path: '/finance/payroll-calculation' },
          { label: '工资发布与清偿（本步骤）', path: '/finance/payroll-settlement', current: true },
        ]}
        stepLabel={{ title: '薪资链', note: '员工与任职 → 基数核对 → 草算 → 发布 → 清偿' }}
        steps={[
          { title: '员工与任职', owner: '人事', state: 'done' },
          { title: '基数核对', owner: '人事 / 财务', state: 'done' },
          { title: '草算预览', owner: '财务 / 薪资', state: 'done' },
          { title: '发布工资', owner: '财务 / 负责人', state: 'current' },
          { title: '清偿核实', owner: '财务 / 出纳' },
        ]}
      >
        <ProtoSection title="结算周期与操作" bleed={false} meta="发布 / 清偿各自独立">
        <div className="payroll-settlement-controls">
          <label>
            结算周期
            <input
              data-testid="period-input"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              placeholder="YYYY-MM（留空=全部）"
            />
          </label>
          <button type="button" data-testid="reload-button" onClick={() => void load(period)} disabled={loading}>
            查询
          </button>
          <button
            type="button"
            data-testid="publish-button"
            onClick={() => void runAction('publish')}
            disabled={busy}
          >
            发布工资
          </button>
          <button
            type="button"
            data-testid="settle-button"
            onClick={() => void runAction('settle')}
            disabled={busy}
          >
            清偿
          </button>
        </div>
        </ProtoSection>

      {error ? (
        <div className="payroll-settlement-error" data-testid="error-banner" role="alert">
          [{error.code}] {error.message}
        </div>
      ) : null}

      <ProtoSection
        title="工资单发布清单"
        meta="计薪 / 批准 / 发放 / 成功行各自独立"
        lead={
          <>
            「发了」和「到账了」不是一回事——银行退回、账号错都会发生。发布前单独筛一遍异常账号，
            比发完再追回强；原草稿与不可变结果历史要能从工资条追到工时、从工时追到报工。
          </>
        }
      >
      <div className="table-scroll">
      <table className="payroll-settlement-table">
        <thead>
          <tr>
            <th>选择</th>
            <th>工资单号</th>
            <th>周期</th>
            <th>部门</th>
            <th>人数</th>
            <th>应发合计</th>
            <th>实发合计</th>
            <th>状态</th>
            <th>生成时间</th>
            <th>明细行</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} data-testid={`row-${row.id}`}>
              <td>
                <input
                  type="checkbox"
                  data-testid={`select-${row.id}`}
                  checked={selected.includes(row.id)}
                  onChange={() => toggle(row.id)}
                />
              </td>
              <td>{row.runId}</td>
              <td>{row.period}</td>
              <td>{row.departmentCode ?? '—'}</td>
              <td>{row.employeeCount}</td>
              <td>{formatAmount(row.totalGross)}</td>
              <td>{formatAmount(row.totalNet)}</td>
              <td>{statusLabel(row.status)}</td>
              <td>{row.calculatedAt ?? '—'}</td>
              <td>{row.lineCount}</td>
            </tr>
          ))}
          {rows.length === 0 && !loading ? (
            <tr>
              <td colSpan={10} data-testid="empty-row">
                暂无工资单（工资单由「工资计算」生成，现有数据没有历史工资单）
              </td>
            </tr>
          ) : null}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={5}>合计</td>
            <td data-testid="total-gross">{formatAmount(totals.gross)}</td>
            <td data-testid="total-net">{formatAmount(totals.net)}</td>
            <td colSpan={3} />
          </tr>
        </tfoot>
      </table>
      </div>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default PayrollSettlementPage;

// ── 真服务接线（GET page/payrollSettlement + POST …/{runId}/publish|settle）──────
// 服务端 publish/settle 是**按单**接口，这里把页面的批量选择展开成逐个调用。
export interface HttpPayrollSettlementApiOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

export function createHttpPayrollSettlementApi(
  options: HttpPayrollSettlementApiOptions,
): PayrollSettlementApi {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl.replace(/\/+$/, '');

  async function call(path: string, init?: RequestInit): Promise<unknown> {
    let res: Response;
    try { res = await fetchImpl(`${baseUrl}${path}`, init); }
    catch (err) { throw new Error(`网络请求失败：${err instanceof Error ? err.message : String(err)}`); }
    let body: unknown;
    try { body = await res.json(); } catch { throw new Error('响应不是合法 JSON'); }
    const o = (body ?? {}) as Record<string, unknown>;
    if (typeof o.code === 'number') {
      if (o.code !== 0) throw new Error(String(o.message ?? `业务错误码 ${o.code}`));
      return o.data;
    }
    if (!res.ok) throw new Error(String(o.message ?? `服务端错误：HTTP ${res.status}`));
    return body;
  }

  const toRow = (r: Record<string, unknown>): PayrollSettlementRow => ({
    id: String(r.runId ?? r.id ?? ''),
    runId: String(r.runId ?? r.id ?? ''),
    period: String(r.period ?? ''),
    departmentCode: r.departmentCode == null ? null : String(r.departmentCode),
    employeeCount: typeof r.employeeCount === 'number' ? r.employeeCount : Number(r.employeeCount ?? 0),
    totalGross: typeof r.totalGross === 'number' ? r.totalGross : Number(r.totalGross ?? 0),
    totalNet: typeof r.totalNet === 'number' ? r.totalNet : Number(r.totalNet ?? 0),
    status: String(r.status ?? 'calculated') as PayrollSettlementRow['status'],
    calculatedAt: r.calculatedAt == null ? null : String(r.calculatedAt),
    lineCount: typeof r.lineCount === 'number' ? r.lineCount : Number(r.lineCount ?? 0),
  });

  async function transition(action: 'publish' | 'settle', ids: string[]): Promise<string[]> {
    const done: string[] = [];
    for (const id of ids) {
      const data = await call(`/api/tnet/page/payrollSettlement/${encodeURIComponent(id)}/${action}`, {
        method: 'POST', headers: { 'content-type': 'application/json', Accept: 'application/json' }, body: '{}',
      }) as Record<string, unknown>;
      done.push(String(data.runId ?? id));
    }
    return done;
  }

  return {
    async list(period: string): Promise<PayrollSettlementRow[]> {
      const qs = period ? `?period=${encodeURIComponent(period)}&pageSize=200` : '?pageSize=200';
      const data = await call(`/api/tnet/page/payrollSettlement${qs}`) as Record<string, unknown>;
      const raw = Array.isArray(data.items) ? data.items as Array<Record<string, unknown>> : [];
      return raw.map(toRow);
    },
    async publish(ids: string[]): Promise<{ published: string[] }> {
      return { published: await transition('publish', ids) };
    },
    async settle(ids: string[]): Promise<{ settled: string[] }> {
      return { settled: await transition('settle', ids) };
    },
  };
}
