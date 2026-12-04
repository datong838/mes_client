import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

/**
 * D.page.payrollCalculation —— 薪资计算（生成工资单）
 *
 * 2026-12-02 以老库为准改造（接线台账 §6.4）：
 *   服务端 `POST page/payrollCalculation/calculate` 入参是
 *   { period, departmentCode?, adjustments[{employeeCode, amount, reason}], allowancePerPerson, deductionPerPerson }
 *   ——按 pubygxx.baseWages 为基数、加上调用方给的增减项，算出**全员明细行**并落一张工资单（run）。
 *   老库没有税率/社保配置（服务端返回 `_noLegacyTaxSource: true`），页面必须显式说明。
 *   原页面按「选中若干调整记录 → 计算 → 记录回填」设计，与服务端语义不符 → 改为：
 *   期间+部门 → 计算 → 展示生成的工资单（runId/人数/合计/明细行）。
 */

export interface PayrollLine {
  employeeCode: string;
  employeeName: string;
  departmentCode: string;
  position: string;
  baseWages: number;
  allowance: number;
  adjustment: number;
  deduction: number;
  grossPay: number;
  netPay: number;
}

export interface PayrollRunResult {
  runId: string;
  period: string;
  departmentCode: string | null;
  employeeCount: number;
  totalGross: number;
  totalNet: number;
  status: string;
  noLegacyTaxSource: boolean;
  lines: PayrollLine[];
}

export interface PayrollAdjustment {
  employeeCode: string;
  period: string;
  amount: number;
  reason: string;
  status: string;
}

export interface CalculateInput {
  period: string;
  departmentCode?: string;
  allowancePerPerson: number;
  deductionPerPerson: number;
  adjustments: Array<{ employeeCode: string; amount: number; reason?: string }>;
}

export interface PayrollCalculationApi {
  listAdjustments(period: string): Promise<PayrollAdjustment[]>;
  calculate(input: CalculateInput): Promise<PayrollRunResult>;
}

export interface PayrollCalculationPageProps {
  api: PayrollCalculationApi;
  initialPeriod?: string;
}

export type PageErrorCode = 'INVALID_PERIOD' | 'EMPTY_SELECTION' | 'DUPLICATE_SUBMIT' | 'API_ERROR';

export interface PageError {
  code: PageErrorCode;
  message: string;
}

const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function validatePeriod(period: string): PageError | null {
  if (typeof period !== 'string' || !PERIOD_PATTERN.test(period.trim())) {
    return { code: 'INVALID_PERIOD', message: '期间格式必须为 YYYY-MM' };
  }
  return null;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** 明细行实发 = 应发 − 扣款（服务端已算好，这里只做展示口径校验） */
export function computeLineNet(line: PayrollLine): number {
  return round2(line.grossPay - line.deduction);
}

export function summarize(lines: PayrollLine[]): { count: number; totalGross: number; totalNet: number } {
  const totalGross = round2(lines.reduce((acc, l) => acc + l.grossPay, 0));
  const totalNet = round2(lines.reduce((acc, l) => acc + l.netPay, 0));
  return { count: lines.length, totalGross, totalNet };
}

interface AdjustDraft { employeeCode: string; amount: string; reason: string }

export function PayrollCalculationPage(props: PayrollCalculationPageProps): JSX.Element {
  const { api, initialPeriod } = props;
  const [period, setPeriod] = useState<string>(initialPeriod ?? '');
  const [departmentCode, setDepartmentCode] = useState<string>('');
  const [allowancePerPerson, setAllowancePerPerson] = useState<string>('0');
  const [deductionPerPerson, setDeductionPerPerson] = useState<string>('0');
  const [adjustDrafts, setAdjustDrafts] = useState<AdjustDraft[]>([]);
  const [adjustments, setAdjustments] = useState<PayrollAdjustment[]>([]);
  const [result, setResult] = useState<PayrollRunResult | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<PageError | null>(null);
  const [message, setMessage] = useState<string>('');

  const load = useCallback(
    async (targetPeriod: string): Promise<void> => {
      const periodError = validatePeriod(targetPeriod);
      if (periodError) {
        setError(periodError);
        return;
      }
      setError(null);
      setLoading(true);
      try {
        const list = await api.listAdjustments(targetPeriod.trim());
        setAdjustments(list);
        setMessage(`已加载 ${list.length} 条历史调整记录`);
      } catch (e) {
        setError({ code: 'API_ERROR', message: e instanceof Error ? e.message : '加载失败' });
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  useEffect(() => {
    if ((initialPeriod ?? '').trim().length > 0) void load(initialPeriod!);
    // 只在挂载时按初始期间加载一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const summary = useMemo(() => summarize(result?.lines ?? []), [result]);

  const addAdjustRow = useCallback(() => {
    setAdjustDrafts((prev) => [...prev, { employeeCode: '', amount: '', reason: '' }]);
  }, []);

  const updateAdjustRow = useCallback((idx: number, patch: Partial<AdjustDraft>) => {
    setAdjustDrafts((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  }, []);

  const removeAdjustRow = useCallback((idx: number) => {
    setAdjustDrafts((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const onSubmit = useCallback(async (): Promise<void> => {
    const periodError = validatePeriod(period);
    if (periodError) {
      setError(periodError);
      return;
    }
    const adjustmentsPayload = adjustDrafts
      .map((a) => ({ employeeCode: a.employeeCode.trim(), amount: Number(a.amount), reason: a.reason.trim() }))
      .filter((a) => a.employeeCode !== '' && Number.isFinite(a.amount) && a.amount !== 0);
    if (submitting) {
      setError({ code: 'DUPLICATE_SUBMIT', message: '计算请求正在处理中，请勿重复提交' });
      return;
    }
    setSubmitting(true);
    setError(null);
    setMessage('');
    try {
      const run = await api.calculate({
        period: period.trim(),
        departmentCode: departmentCode.trim() || undefined,
        allowancePerPerson: Number(allowancePerPerson) || 0,
        deductionPerPerson: Number(deductionPerPerson) || 0,
        adjustments: adjustmentsPayload,
      });
      setResult(run);
      setMessage(`已生成工资单 ${run.runId}：${run.employeeCount} 人，应发 ${run.totalGross.toFixed(2)}，实发 ${run.totalNet.toFixed(2)}`);
    } catch (e) {
      setError({ code: 'API_ERROR', message: e instanceof Error ? e.message : '计算失败' });
    } finally {
      setSubmitting(false);
    }
  }, [adjustDrafts, allowancePerPerson, api, deductionPerPerson, departmentCode, period, submitting]);

  return (
    <div className="payroll-calculation-page" data-testid="payroll-calculation-page">
      <ProtoPage
        eyebrow="HR-03 / 薪资计算与预览"
        title="薪资计算"
        hint={
          <>
            以老库员工基数（<code>pubygxx.baseWages</code>）为底，加上本次填写的增减项生成工资单；
            老库<strong>没有</strong>税率与社保配置，计算不含个税与社保（服务端标记 <code>_noLegacyTaxSource</code>）。
          </>
        }
        tabs={[
          { label: '人事发薪前走查', path: '/finance/people-review-walkthrough' },
          { label: '薪资计算（本步骤）', path: '/finance/payroll-calculation', current: true },
          { label: '工资发布与清偿', path: '/finance/payroll-settlement' },
        ]}
        stepLabel={{ title: '薪资链', note: '员工与任职 → 基数核对 → 草算 → 发布 → 清偿' }}
        steps={[
          { title: '员工与任职', owner: '人事', state: 'done' },
          { title: '基数核对', owner: '人事 / 财务', state: 'done' },
          { title: '草算预览', owner: '财务 / 薪资', state: 'current' },
          { title: '发布工资', owner: '财务 / 负责人' },
          { title: '清偿核实', owner: '财务 / 出纳' },
        ]}
      >
        <ProtoSection
          title="计算参数"
          bleed={false}
          meta="期间 / 部门 / 人均增减"
          lead="参数只决定「怎么算」：期间锁定取数范围，部门决定算谁，人均增减用于快速试算。参数不落薪资结果，要点「重新计算」才生成明细。"
        >
        <div className="period-bar">
          <label htmlFor="payroll-period">期间</label>
          <input
            id="payroll-period"
            data-testid="period-input"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            placeholder="YYYY-MM"
          />
          <label htmlFor="payroll-dept">部门编码</label>
          <input
            id="payroll-dept"
            data-testid="department-input"
            value={departmentCode}
            onChange={(e) => setDepartmentCode(e.target.value)}
            placeholder="留空=全部"
          />
          <label htmlFor="payroll-allowance">人均补贴</label>
          <input
            id="payroll-allowance"
            data-testid="allowance-input"
            value={allowancePerPerson}
            onChange={(e) => setAllowancePerPerson(e.target.value)}
          />
          <label htmlFor="payroll-deduction">人均扣款</label>
          <input
            id="payroll-deduction"
            data-testid="deduction-input"
            value={deductionPerPerson}
            onChange={(e) => setDeductionPerPerson(e.target.value)}
          />
          <button type="button" data-testid="load-button" onClick={() => void load(period)} disabled={loading}>
            {loading ? '加载中…' : '加载调整记录'}
          </button>
          <button type="button" data-testid="calculate-button" onClick={() => void onSubmit()} disabled={submitting}>
            {submitting ? '计算中…' : '计算并生成工资单'}
          </button>
        </div>
        </ProtoSection>

      {error ? (
        <div className="page-error" data-testid="page-error" role="alert">
          [{error.code}] {error.message}
        </div>
      ) : null}
      {message ? <div className="page-message" data-testid="page-message">{message}</div> : null}

      <ProtoSection
        title="本次调整项"
        bleed={false}
        meta="只填政策允许项"
        lead="调整项是「基数算完之后再改」的部分（补发、扣款、补贴）。只填政策允许的项：自己发明的名目发出去，工资单就不可解释了。"
      >
        <div className="adjust-section" data-testid="adjust-section">
        {adjustDrafts.length === 0 ? <p data-testid="adjust-empty">未添加调整项（可只按基数计算）</p> : null}
        {adjustDrafts.map((row, idx) => (
          <div key={idx} className="adjust-row" data-testid={`adjust-row-${idx}`}>
            <input
              data-testid={`adjust-code-${idx}`}
              value={row.employeeCode}
              onChange={(e) => updateAdjustRow(idx, { employeeCode: e.target.value })}
              placeholder="员工工号"
            />
            <input
              data-testid={`adjust-amount-${idx}`}
              value={row.amount}
              onChange={(e) => updateAdjustRow(idx, { amount: e.target.value })}
              placeholder="金额（正=补贴，负=扣款）"
            />
            <input
              data-testid={`adjust-reason-${idx}`}
              value={row.reason}
              onChange={(e) => updateAdjustRow(idx, { reason: e.target.value })}
              placeholder="原因"
            />
            <button type="button" data-testid={`adjust-remove-${idx}`} onClick={() => removeAdjustRow(idx)}>
              删除
            </button>
          </div>
        ))}
        <button type="button" data-testid="adjust-add" onClick={addAdjustRow}>添加调整项</button>
        </div>
      </ProtoSection>

      {adjustments.length > 0 ? (
        <ProtoSection
          title="历史调整记录（该期间）"
          bleed={false}
          meta="可追溯"
          lead="同一期间的所有调整都留痕。算错了不是改历史，而是再补一笔反向调整——这样「谁在什么时候改了什么」才查得出来。"
        >
        <section className="history-adjust" data-testid="history-adjust">
          <ul>
            {adjustments.map((a) => (
              <li key={`${a.employeeCode}:${a.period}`} data-testid={`history-adjust-${a.employeeCode}`}>
                {a.employeeCode} · {a.amount} · {a.reason || '—'} · {a.status}
              </li>
            ))}
          </ul>
        </section>
        </ProtoSection>
      ) : null}

      {result ? (
        <ProtoSection
          title={`工资单 ${result.runId}（${result.status}）`}
          meta="先冻结一版草算，再谈发布"
          lead={
            <>
              每个项目对最终金额贡献多少，是给争议准备的——员工问「为什么少」，能指到具体一行。
              改参数后要能重算<strong>并保留旧版</strong>；只能覆盖的，审计时说不清。
            </>
          }
          aside={
            <>
              <small>下一步</small>
              <strong>发布前核条件</strong>
              <p>草算是不是最终版、批准过没过、账号全不全——三样缺一，发布就是空转。</p>
              <a className="button" href="#/finance/payroll-settlement">看工资发布</a>
            </>
          }
        >
        <section className="result-section" data-testid="result-section">
          <table className="payroll-table">
            <thead>
              <tr>
                <th>员工</th>
                <th>部门</th>
                <th>基数</th>
                <th>补贴</th>
                <th>调整</th>
                <th>扣款</th>
                <th>应发</th>
                <th>实发</th>
              </tr>
            </thead>
            <tbody>
              {result.lines.length === 0 ? (
                <tr><td colSpan={8} data-testid="result-empty">无明细</td></tr>
              ) : (
                result.lines.map((l) => (
                  <tr key={l.employeeCode} data-testid={`line-${l.employeeCode}`}>
                    <td>{l.employeeName || l.employeeCode}</td>
                    <td>{l.departmentCode}</td>
                    <td>{l.baseWages.toFixed(2)}</td>
                    <td>{l.allowance.toFixed(2)}</td>
                    <td>{l.adjustment.toFixed(2)}</td>
                    <td>{l.deduction.toFixed(2)}</td>
                    <td>{l.grossPay.toFixed(2)}</td>
                    <td data-testid={`line-net-${l.employeeCode}`}>{l.netPay.toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <footer className="page-summary" data-testid="page-summary">
            明细 {summary.count} 人，应发合计 {summary.totalGross.toFixed(2)}，实发合计 {summary.totalNet.toFixed(2)}
          </footer>
        </section>
        </ProtoSection>
      ) : null}
      </ProtoPage>
    </div>
  );
}

export default PayrollCalculationPage;

// ── 真服务接线（GET adjustments + POST calculate）──────────────────────────────
export interface HttpPayrollCalculationApiOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

export function createHttpPayrollCalculationApi(
  options: HttpPayrollCalculationApiOptions,
): PayrollCalculationApi {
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

  return {
    async listAdjustments(period: string): Promise<PayrollAdjustment[]> {
      const qs = new URLSearchParams({ pageSize: '200' });
      if (period) qs.set('period', period);
      const data = await call(`/api/tnet/page/payrollCalculation/adjustments?${qs.toString()}`) as Record<string, unknown>;
      const raw = Array.isArray(data.items) ? data.items as Array<Record<string, unknown>> : [];
      return raw.map((r) => ({
        employeeCode: String(r.employeeCode ?? ''),
        period: String(r.period ?? ''),
        amount: typeof r.amount === 'number' ? r.amount : Number(r.amount ?? 0),
        reason: String(r.reason ?? ''),
        status: String(r.status ?? ''),
      }));
    },
    async calculate(input: CalculateInput): Promise<PayrollRunResult> {
      const invalid = validatePeriod(input.period);
      if (invalid) throw new Error(invalid.message);
      const data = await call('/api/tnet/page/payrollCalculation/calculate', {
        method: 'POST', headers: { 'content-type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          period: input.period,
          departmentCode: input.departmentCode,
          allowancePerPerson: input.allowancePerPerson,
          deductionPerPerson: input.deductionPerPerson,
          adjustments: input.adjustments,
        }),
      }) as Record<string, unknown>;
      const rawLines = Array.isArray(data.lines) ? data.lines as Array<Record<string, unknown>> : [];
      return {
        runId: String(data.runId ?? ''),
        period: String(data.period ?? input.period),
        departmentCode: data.departmentCode == null ? null : String(data.departmentCode),
        employeeCount: typeof data.employeeCount === 'number' ? data.employeeCount : rawLines.length,
        totalGross: typeof data.totalGross === 'number' ? data.totalGross : 0,
        totalNet: typeof data.totalNet === 'number' ? data.totalNet : 0,
        status: String(data.status ?? ''),
        noLegacyTaxSource: Boolean(data._noLegacyTaxSource),
        lines: rawLines.map((l) => ({
          employeeCode: String(l.employeeCode ?? ''),
          employeeName: String(l.employeeName ?? ''),
          departmentCode: String(l.departmentCode ?? ''),
          position: String(l.position ?? ''),
          baseWages: Number(l.baseWages ?? 0),
          allowance: Number(l.allowance ?? 0),
          adjustment: Number(l.adjustment ?? 0),
          deduction: Number(l.deduction ?? 0),
          grossPay: Number(l.grossPay ?? 0),
          netPay: Number(l.netPay ?? 0),
        })),
      };
    },
  };
}
