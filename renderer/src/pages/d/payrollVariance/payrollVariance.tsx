import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * T-D-payrollVariance
 * 工资草算差异核对页面（模块 TNET / 域 page）。
 *
 * 数据来源：T-D2-api-client 提供的类型化 HTTP 客户端（接真 API，不 mock）。
 * 上游：T-payroll.adjust 提供调整单数据，用于差异核对。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface PayrollVarianceRow {
  /** 员工工号 */
  employeeId: string;
  /** 员工姓名 */
  employeeName: string;
  /** 所属部门 */
  department: string;
  /** 草算金额（分） */
  draftAmount: number;
  /** 调整后金额（分） */
  adjustedAmount: number;
  /** 差异金额（分）= adjustedAmount - draftAmount */
  varianceAmount: number;
  /** 差异原因 */
  reason: string;
}

export interface PayrollVarianceQuery {
  /** 工资周期，例如 2025-01 */
  period: string;
  /** 部门过滤（可选） */
  department?: string;
  /** 仅显示有差异的行 */
  onlyVariance?: boolean;
}

/** 真实接口（GET payroll/variance）返回的是按期汇总，不是逐人偏差 */
export interface PayrollSummaryRow {
  period: string;
  runId: string;
  employeeCount: number;
  totalGross: number;
  totalNet: number;
  deductionTotal: number;
  avgNet: number;
}

export interface PayrollVarianceResponse {
  period: string;
  rows: PayrollVarianceRow[];
  /** 汇总差异金额（分） */
  totalVariance: number;
  /** 真实接口的按期汇总（老库没有逐人时薪/考勤台账，做不了逐人偏差） */
  summaries?: PayrollSummaryRow[];
  note?: string;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现） */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | boolean | undefined>): Promise<T>;
}

export type LoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: PayrollVarianceResponse }
  | { status: 'error'; code: string; message: string };

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ERR_INVALID_PERIOD = 'E_INVALID_PERIOD';
export const ERR_INVALID_DEPARTMENT = 'E_INVALID_DEPARTMENT';
export const ERR_FETCH_FAILED = 'E_FETCH_FAILED';
export const ERR_BAD_RESPONSE = 'E_BAD_RESPONSE';

// ---------------------------------------------------------------------------
// 校验
// ---------------------------------------------------------------------------

const PERIOD_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const DEPARTMENT_RE = /^[\u4e00-\u9fa5A-Za-z0-9_-]{1,64}$/;

export interface ValidationResult {
  ok: boolean;
  code?: string;
  message?: string;
}

export function validateQuery(query: PayrollVarianceQuery): ValidationResult {
  if (typeof query.period !== 'string' || !PERIOD_RE.test(query.period)) {
    return { ok: false, code: ERR_INVALID_PERIOD, message: '工资周期格式应为 YYYY-MM' };
  }
  if (query.department !== undefined && query.department !== '') {
    if (typeof query.department !== 'string' || !DEPARTMENT_RE.test(query.department)) {
      return { ok: false, code: ERR_INVALID_DEPARTMENT, message: '部门名称非法' };
    }
  }
  return { ok: true };
}

// ---------------------------------------------------------------------------
// 数据访问（repo 层，接真 API）
// ---------------------------------------------------------------------------

export const PAYROLL_VARIANCE_ENDPOINT = '/api/tnet/payroll/variance';

export async function fetchPayrollVariance(
  client: HttpClient,
  query: PayrollVarianceQuery,
): Promise<PayrollVarianceResponse> {
  const raw = await client.get<PayrollVarianceResponse>(PAYROLL_VARIANCE_ENDPOINT, {
    period: query.period,
    department: query.department || undefined,
    onlyVariance: query.onlyVariance ? true : undefined,
  });
  if (!raw || typeof raw !== 'object') {
    throw new Error(ERR_BAD_RESPONSE);
  }
  const rec = raw as unknown as Record<string, unknown>;
  if (Array.isArray(rec.rows)) {
    return raw as PayrollVarianceResponse;
  }
  if (Array.isArray(rec.items)) {
    const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : Number(v) || 0);
    const str = (v: unknown): string => (typeof v === 'string' ? v : '');
    const summaries: PayrollSummaryRow[] = (rec.items as unknown[]).map((it) => {
      const r = (it ?? {}) as Record<string, unknown>;
      return {
        period: str(r.period),
        runId: str(r.runId),
        employeeCount: num(r.employeeCount),
        totalGross: num(r.totalGross),
        totalNet: num(r.totalNet),
        deductionTotal: num(r.deductionTotal),
        avgNet: num(r.avgNet),
      };
    });
    return {
      period: query.period,
      rows: [],
      totalVariance: 0,
      summaries,
      note: str(rec.note),
    };
  }
  throw new Error(ERR_BAD_RESPONSE);
}

// ---------------------------------------------------------------------------
// 工具
// ---------------------------------------------------------------------------

export function formatCents(cents: number): string {
  if (!Number.isFinite(cents)) return '0.00';
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(Math.round(cents));
  const yuan = Math.floor(abs / 100);
  const fen = abs % 100;
  return `${sign}${yuan}.${fen.toString().padStart(2, '0')}`;
}

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

export interface PayrollVariancePageProps {
  client: HttpClient;
  /** 初始周期，默认当前月 */
  initialPeriod?: string;
}

/** 上一月（YYYY-MM → YYYY-MM） */
export function prevPeriod(period: string): string {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(period.trim());
  if (!m) return '';
  const y = Number(m[1]);
  const mo = Number(m[2]);
  return mo === 1 ? `${y - 1}-12` : `${y}-${String(mo - 1).padStart(2, '0')}`;
}

function currentPeriod(): string {
  const now = new Date();
  const m = (now.getMonth() + 1).toString().padStart(2, '0');
  return `${now.getFullYear()}-${m}`;
}

export function PayrollVariancePage(props: PayrollVariancePageProps): JSX.Element {
  const { client } = props;
  const [period, setPeriod] = useState<string>(props.initialPeriod ?? currentPeriod());
  const [department, setDepartment] = useState<string>('');
  const [onlyVariance, setOnlyVariance] = useState<boolean>(true);
  const [state, setState] = useState<LoadState>({ status: 'idle' });

  const didFallbackRef = useRef(false);

  const load = useCallback(async () => {
    const query: PayrollVarianceQuery = {
      period,
      department: department.trim() || undefined,
      onlyVariance,
    };
    const v = validateQuery(query);
    if (!v.ok) {
      setState({ status: 'error', code: v.code ?? ERR_FETCH_FAILED, message: v.message ?? '参数非法' });
      return;
    }
    setState({ status: 'loading' });
    try {
      let data = await fetchPayrollVariance(client, query);
      // 当前月通常还没算工资，首次加载为空时自动回退到上一月，避免打开就是空页
      const isEmpty = (r: PayrollVarianceResponse): boolean =>
        (r.rows?.length ?? 0) === 0 && (r.summaries?.length ?? 0) === 0;
      if (isEmpty(data) && !didFallbackRef.current) {
        didFallbackRef.current = true;
        const prev = prevPeriod(query.period);
        if (prev !== '' && prev !== query.period) {
          const prevData = await fetchPayrollVariance(client, { ...query, period: prev });
          if (!isEmpty(prevData)) {
            data = prevData;
            setPeriod(prev);
          }
        }
      }
      setState({ status: 'success', data });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const code = message === ERR_BAD_RESPONSE ? ERR_BAD_RESPONSE : ERR_FETCH_FAILED;
      setState({ status: 'error', code, message });
    }
  }, [client, period, department, onlyVariance]);

  useEffect(() => {
    void load();
  }, [load]);

  const rows = useMemo<PayrollVarianceRow[]>(() => {


  const summaryRows = state.status === 'success' ? (state.data.summaries ?? []) : [];

  const hasSummary = summaryRows.length > 0;
    if (state.status !== 'success') return [];
    return state.data.rows;
  }, [state]);

  const totalVariance = state.status === 'success' ? state.data.totalVariance : 0;
  const summaryRows = state.status === 'success' ? (state.data.summaries ?? []) : [];
  const hasSummary = summaryRows.length > 0;

  return (
    <div data-testid="payroll-variance-page">
      <ProtoPage
        eyebrow="HR-05 / 工资草算差异核对"
        title="工资草算差异核对"
        hint={
          <>
            比对工资草算与调整后金额的差异。差异要能说清原因——
            「不知道为啥多了 200 块」的工资单，发下去就是隐患。
          </>
        }
        tabs={[
          { label: '差异核对（本步骤）', path: '/page/payroll-variance', current: true },
          { label: '薪资计算', path: '/finance/payroll-calculation' },
          { label: '工资结算', path: '/finance/payroll-settlement' },
          { label: '薪资跟进', path: '/page/people-journey' },
        ]}
        stepLabel={{ title: '薪资链', note: '工时归集 → 草算 → 差异核对 → 确认 → 发薪' }}
        steps={[
          { title: '工时归集', owner: '车间 / 人事', state: 'done' },
          { title: '工资草算', owner: '人事', state: 'done' },
          { title: '差异核对', owner: '人事 / 财务', state: 'current' },
          { title: '确认', owner: '人事 / 主管' },
          { title: '发薪', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '记录', value: `${rows.length} 条` },
              {
                label: '差异合计',
                value: `${formatCents(totalVariance)} 元`,
                tone: totalVariance !== 0 ? 'amber' : 'green',
              },
            ]}
          />
        }
      >
      <ProtoSection
        title={hasSummary ? '工资批次汇总' : '草算差异明细'}
        meta={hasSummary ? `${summaryRows.length} 个批次` : `${rows.length} 条`}
        lead={hasSummary
          ? '现有数据没有逐人时薪与考勤台账，做不了逐人偏差；这一版是按工资批次核对单内一致性：应发 − 扣款 = 实发。'
          : '草算金额与调整后金额的差就是差异。每条差异都要有原因——没有原因的就是还没核清，不能直接发。'}
      >
      <div className="toolbar">
        <label htmlFor="pv-period">工资周期</label>
        <input
          id="pv-period"
          type="text"
          data-testid="period-input"
          value={period}
          placeholder="YYYY-MM"
          onChange={(e) => setPeriod(e.target.value)}
        />
        <label htmlFor="pv-dept">部门</label>
        <input
          id="pv-dept"
          type="text"
          data-testid="department-input"
          value={department}
          placeholder="全部部门"
          onChange={(e) => setDepartment(e.target.value)}
        />
        <label>
          <input
            type="checkbox"
            data-testid="only-variance-checkbox"
            checked={onlyVariance}
            onChange={(e) => setOnlyVariance(e.target.checked)}
          />
          仅显示有差异
        </label>
        <button type="button" data-testid="refresh-button" onClick={() => void load()}>
          刷新
        </button>
      </div>

      {state.status === 'loading' && (
        <div data-testid="loading">加载中…</div>
      )}

      {state.status === 'error' && (
        <div className="notice" data-testid="error" role="alert">
          <span>
            [{state.code}] {state.message}
          </span>
        </div>
      )}

      {state.status === 'success' && (state.data.summaries?.length ?? 0) > 0 && (
        <>
          <div className="subtle" data-testid="summary" data-summary="period" style={{ marginBottom: 8 }}>
            周期 {state.data.period} · 共 {state.data.summaries?.length ?? 0} 个工资批次
            {state.data.note ? ` · ${state.data.note}` : ''}
          </div>
          <div className="table-scroll">
            <table className="payroll-variance-table" data-testid="variance-table">
              <thead>
                <tr>
                  <th>期间</th>
                  <th>批次</th>
                  <th className="number">人数</th>
                  <th className="number">应发合计</th>
                  <th className="number">实发合计</th>
                  <th className="number">扣款合计</th>
                  <th className="number">人均实发</th>
                </tr>
              </thead>
              <tbody>
                {(state.data.summaries ?? []).map((row) => (
                  <tr key={`${row.period}-${row.runId}`} data-testid={`summary-row-${row.runId}`}>
                    <td>{row.period}</td>
                    <td>{row.runId}</td>
                    <td className="number">{row.employeeCount}</td>
                    <td className="number">{row.totalGross.toFixed(2)}</td>
                    <td className="number">{row.totalNet.toFixed(2)}</td>
                    <td className="number">{row.deductionTotal.toFixed(2)}</td>
                    <td className="number">{row.avgNet.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {state.status === 'success' && (state.data.summaries?.length ?? 0) === 0 && (
        <>
          <div className="subtle" data-testid="summary" style={{ marginBottom: 8 }}>
            周期 {state.data.period} · 共 {rows.length} 条 · 差异合计 {formatCents(totalVariance)} 元
          </div>
          <div className="table-scroll">
          <table className="payroll-variance-table" data-testid="variance-table">
            <thead>
              <tr>
                <th>工号</th>
                <th>姓名</th>
                <th>部门</th>
                <th>草算金额</th>
                <th>调整后金额</th>
                <th>差异</th>
                <th>原因</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} data-testid="empty-row">
                    无差异记录
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.employeeId} data-testid={`row-${row.employeeId}`}>
                    <td>{row.employeeId}</td>
                    <td>{row.employeeName}</td>
                    <td>{row.department}</td>
                    <td>{formatCents(row.draftAmount)}</td>
                    <td>{formatCents(row.adjustedAmount)}</td>
                    <td className={row.varianceAmount === 0 ? '' : 'variance-nonzero'}>
                      {formatCents(row.varianceAmount)}
                    </td>
                    <td>{row.reason}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </div>
        </>
      )}
      </ProtoSection>

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <p>
          <strong>差异必须有原因。</strong> 草算与调整后不一致，每条都要写清为什么（补贴、扣款、补发…）。没有原因的差异不能直接发薪。
        </p>
        <p>
          <strong>核对在发薪之前。</strong> 这页是发薪前的最后一道：差异核清、确认后，才会进入工资发布。发出去的那一版不可变。
        </p>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default PayrollVariancePage;
