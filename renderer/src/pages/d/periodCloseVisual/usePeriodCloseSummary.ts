// usePeriodCloseSummary.ts —— 期间关账页的「真实口径」（2026-12-10 Q28）
//
// 页面 0 次请求：三个期间、范围保护版本、预检清单、重开许可、更正计划全是视觉稿。
// 库里真实情况见 page/period-close-summary 端点：
//   新库关账记录 0 / 范围状态 0 / 预检 0 / 重开许可 0（一次关账都没执行过）
//   老库 kjqj 84 个期间（202101–202712）结账标志 jz 全 0（一个月都没结过账）
import { useEffect, useState } from 'react';

export interface PeriodCloseSummary {
  loading: boolean;
  error: string;
  legalEntity: string;
  closeRuns: number;
  scopeStates: number;
  precheckRuns: number;
  reopenGrants: number;
  fenceUses: number;
  journalEntries: number;
  ledgerAccounts: number;
  contractPeriods: number;
  contractOpenPeriods: number;
  legacyPeriods: number;
  legacyFirstMonth: string;
  legacyLastMonth: string;
  legacyClosed: number;
  currentMonth: string;
  currentStartsOn: string;
  currentEndsOn: string;
  arCustomers: number;
  arAmount: number;
  arUnsettledNonZero: number;
}

const EMPTY: PeriodCloseSummary = {
  loading: true,
  error: '',
  legalEntity: '',
  closeRuns: 0,
  scopeStates: 0,
  precheckRuns: 0,
  reopenGrants: 0,
  fenceUses: 0,
  journalEntries: 0,
  ledgerAccounts: 0,
  contractPeriods: 0,
  contractOpenPeriods: 0,
  legacyPeriods: 0,
  legacyFirstMonth: '',
  legacyLastMonth: '',
  legacyClosed: 0,
  currentMonth: '',
  currentStartsOn: '',
  currentEndsOn: '',
  arCustomers: 0,
  arAmount: 0,
  arUnsettledNonZero: 0,
};

export const fmtMoney = (v: number): string =>
  `¥${Number(v || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** 期间口径的一句话：真实数字全从端点取，不写死。 */
export function describePeriodClose(s: PeriodCloseSummary): string {
  if (s.loading) return '正在核对现有系统的期间关账记录…';
  if (s.error) return `期间关账记录读取失败：${s.error}`;
  const month = s.currentMonth
    ? `${s.currentMonth}（${s.currentStartsOn} 至 ${s.currentEndsOn}）`
    : '当前业务月未取到';
  return `现有数据：现有系统会计期间 ${s.legacyPeriods} 个（${s.legacyFirstMonth}–${s.legacyLastMonth}），`
    + `已结账 ${s.legacyClosed} 个；本系统会计期间 ${s.contractPeriods} 条（办理中 ${s.contractOpenPeriods}），`
    + `关账记录 ${s.closeRuns}、各范围关账状态 ${s.scopeStates}、预检 ${s.precheckRuns}、有限重开 ${s.reopenGrants}；`
    + `当前业务月 ${month}。`;
}

export function usePeriodCloseSummary(): PeriodCloseSummary {
  const [s, setS] = useState<PeriodCloseSummary>(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/period-close-summary', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (!alive) return;
        const x = d?.summary ?? {};
        setS({
          loading: false,
          error: '',
          legalEntity: String(x.legalEntity ?? ''),
          closeRuns: Number(x.closeRuns ?? 0),
          scopeStates: Number(x.scopeStates ?? 0),
          precheckRuns: Number(x.precheckRuns ?? 0),
          reopenGrants: Number(x.reopenGrants ?? 0),
          fenceUses: Number(x.fenceUses ?? 0),
          journalEntries: Number(x.journalEntries ?? 0),
          ledgerAccounts: Number(x.ledgerAccounts ?? 0),
          contractPeriods: Number(x.contractPeriods ?? 0),
          contractOpenPeriods: Number(x.contractOpenPeriods ?? 0),
          legacyPeriods: Number(x.legacyPeriods ?? 0),
          legacyFirstMonth: String(x.legacyFirstMonth ?? ''),
          legacyLastMonth: String(x.legacyLastMonth ?? ''),
          legacyClosed: Number(x.legacyClosed ?? 0),
          currentMonth: String(x?.currentPeriod?.month ?? ''),
          currentStartsOn: String(x?.currentPeriod?.startsOn ?? ''),
          currentEndsOn: String(x?.currentPeriod?.endsOn ?? ''),
          arCustomers: Number(x?.arOpening?.customers ?? 0),
          arAmount: Number(x?.arOpening?.amount ?? 0),
          arUnsettledNonZero: Number(x?.arOpening?.unsettledNonZero ?? 0),
        });
      })
      .catch((e: any) => {
        if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) });
      });
    return () => { alive = false; };
  }, []);
  return s;
}
