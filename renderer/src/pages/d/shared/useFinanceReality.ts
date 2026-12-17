// useFinanceReality.ts —— 资金/报价/税务/工资域的真实动作口径（2026-12-10 Q68）
//
// 这批「财务审阅」页原来把计划号、金额、客户、责任岗全写死在页面常量里
// （JZ-2026-12 预计收款 ¥300,000、BJ-2026-1218 含税 ¥11,300、出纳 林明…）。
// 库里这些域一次业务动作都没发生过：fund_plan / payment / customer_quote /
// tax_document / credit_policy_revision / receivable_interest_run 全 0 行，
// payroll_run 与 payroll_line 各 1 行是迁移占位。
// 页面只能如实显示空态，不能拿编好的号与金额当记录。
import { useEffect, useState } from 'react';

export interface FinanceReality {
  loading: boolean;
  error: string;
  fundPlans: number;
  fundPlanLines: number;
  cashMovements: number;
  payments: number;
  quotes: number;
  quoteLines: number;
  quoteRevisions: number;
  taxDocs: number;
  creditPolicies: number;
  receivableRuns: number;
  payrollRuns: number;
  payrollLines: number;
  customers: number;
}

const EMPTY: FinanceReality = {
  loading: true, error: '',
  fundPlans: 0, fundPlanLines: 0, cashMovements: 0, payments: 0,
  quotes: 0, quoteLines: 0, quoteRevisions: 0,
  taxDocs: 0, creditPolicies: 0, receivableRuns: 0,
  payrollRuns: 0, payrollLines: 0, customers: 0,
};

const n = (v: unknown): number => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
export const fmtN = (v: number): string => Number(v || 0).toLocaleString('zh-CN');

export function useFinanceReality(): FinanceReality {
  const [s, setS] = useState<FinanceReality>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/finance-reality-summary', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const x = d?.summary ?? {};
        setS({
          loading: false, error: '',
          fundPlans: n(x.fundPlans), fundPlanLines: n(x.fundPlanLines),
          cashMovements: n(x.cashMovements), payments: n(x.payments),
          quotes: n(x.quotes), quoteLines: n(x.quoteLines), quoteRevisions: n(x.quoteRevisions),
          taxDocs: n(x.taxDocs), creditPolicies: n(x.creditPolicies), receivableRuns: n(x.receivableRuns),
          payrollRuns: n(x.payrollRuns), payrollLines: n(x.payrollLines), customers: n(x.customers),
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  return s;
}

/** 一段可以直接放进页面的真口径说明；空态时连「缺哪张表」一起说清。 */
export function describeFinance(f: FinanceReality, which: 'fund' | 'quote' | 'tax' | 'credit' | 'payroll' | 'receivable'): string {
  if (f.loading) return '正在核对库里的资金与单据记录…';
  if (f.error) return `库口径读取失败：${f.error}`;
  switch (which) {
    case 'fund':
      return `现有数据：资金计划 ${fmtN(f.fundPlans)} 个 / 计划行 ${fmtN(f.fundPlanLines)} 条、资金流水 ${fmtN(f.cashMovements)} 条、付款 ${fmtN(f.payments)} 笔 —— 资金计划一次都没有编制过，所以本页没有计划编号、没有预计收付金额。`;
    case 'quote':
      return `现有数据：报价单 ${fmtN(f.quotes)} 张 / 报价行 ${fmtN(f.quoteLines)} 条 / 报价版本 ${fmtN(f.quoteRevisions)} 个 —— 本系统一次报价都没发起过；现有系统报价数据在 legacy 里，尚未迁移成可引证的正式记录。`;
    case 'tax':
      return `现有数据：税票 ${fmtN(f.taxDocs)} 张 —— 没有税票记录，所以没有含税/不含税金额可以对照；开票行数据在别的位置（现有数据开票行 102,699 行），不能等同于税票。`;
    case 'credit':
      return `现有数据：信用政策版本 ${fmtN(f.creditPolicies)} 个、可识别客户身份 ${fmtN(f.customers)} 个 —— 没有信用政策，就没有额度、占用与超额度可以判断。`;
    case 'payroll':
      return `现有数据：工资单 ${fmtN(f.payrollRuns)} 张 / 工资行 ${fmtN(f.payrollLines)} 条 —— 两个 1 行都是迁移占位，不是算过的工资，所以没有应发、实发、代扣金额。`;
    default:
      return `现有数据：应收计息 ${fmtN(f.receivableRuns)} 次 —— 一次都没有跑过，所以没有账龄结构与逾期金额。`;
  }
}
