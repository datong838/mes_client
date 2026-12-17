import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchCostAllocationReality,
  fetchCostComparisonReality,
  fetchCostHistory,
  fetchCostHistoryPeriods,
  fetchCostMonthly,
  fetchFinanceCostSummary,
  fetchMoldTrialSummary,
  fetchSubcontractCost,
  type CostAllocationRealityResponse,
  type CostComparisonRealityResponse,
  type CostHistoryPeriodsResponse,
  type CostHistoryResponse,
  type CostMonthlyResponse,
  type FinanceCostSummaryResponse,
  type MoldTrialSummaryResponse,
  type SubcontractCostResponse,
} from './costingApi';
import CostingWorkspaceView, { type CostingTab } from './CostingWorkspaceView';
import './costingWorkspace.css';

const DEFAULT_ERROR = '暂时无法读取成本数据，请稍后重试；若持续失败，请联系管理员检查成本核算服务。';

export default function CostingWorkspace() {
  const [tab, setTab] = useState<CostingTab>('calc');
  const [allocation, setAllocation] = useState<CostAllocationRealityResponse | null>(null);
  const [comparison, setComparison] = useState<CostComparisonRealityResponse | null>(null);
  const [monthlyAll, setMonthlyAll] = useState<CostMonthlyResponse | null>(null);
  const [monthly, setMonthly] = useState<CostMonthlyResponse | null>(null);
  const [monthlyPeriod, setMonthlyPeriod] = useState('');
  const [monthlyLoading, setMonthlyLoading] = useState(true);
  const [historyPeriods, setHistoryPeriods] = useState<CostHistoryPeriodsResponse | null>(null);
  const [historyPeriod, setHistoryPeriod] = useState('');
  const [history, setHistory] = useState<CostHistoryResponse | null>(null);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [financeReality, setFinanceReality] = useState<FinanceCostSummaryResponse | null>(null);
  const [subcontract, setSubcontract] = useState<SubcontractCostResponse | null>(null);
  const [mold, setMold] = useState<MoldTrialSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const baseSeq = useRef(0);
  const monthlySeq = useRef(0);
  const historySeq = useRef(0);

  const loadBase = useCallback(async () => {
    const seq = ++baseSeq.current;
    setLoading(true);
    try {
      const [allocationRes, comparisonRes, monthlyAllRes, periodsRes, financeRes, subcontractRes, moldRes] =
        await Promise.all([
          fetchCostAllocationReality(),
          fetchCostComparisonReality(),
          fetchCostMonthly(),
          fetchCostHistoryPeriods(),
          fetchFinanceCostSummary(),
          fetchSubcontractCost(),
          fetchMoldTrialSummary(),
        ]);
      if (seq !== baseSeq.current) return;
      setAllocation(allocationRes);
      setComparison(comparisonRes);
      setMonthlyAll(monthlyAllRes);
      setMonthly((cur) => cur ?? monthlyAllRes);
      setHistoryPeriods(periodsRes);
      setFinanceReality(financeRes);
      setSubcontract(subcontractRes);
      setMold(moldRes);
      setError(null);

      // 首屏历史期间取最近一期（periods 已按期间倒序）；月度默认全期间
      const latest = periodsRes.periods[0]?.period ?? '';
      if (latest) {
        const hSeq = ++historySeq.current;
        setHistoryLoading(true);
        try {
          const hRes = await fetchCostHistory(latest);
          if (seq === baseSeq.current && hSeq === historySeq.current) {
            setHistory(hRes);
            setHistoryPeriod(hRes.period.period ?? latest);
          }
        } catch {
          // 历史期间读取失败不阻断其余底数，页面保留空态并在切期间时重试
        } finally {
          if (hSeq === historySeq.current) setHistoryLoading(false);
        }
      } else {
        setHistoryLoading(false);
      }
    } catch (err) {
      if (seq !== baseSeq.current) return;
      setError((err as Error)?.message || DEFAULT_ERROR);
    } finally {
      if (seq === baseSeq.current) setLoading(false);
    }
  }, []);

  const loadHistory = useCallback(async (period: string) => {
    const seq = ++historySeq.current;
    setHistoryLoading(true);
    try {
      const res = await fetchCostHistory(period || undefined);
      if (seq !== historySeq.current) return;
      setHistory(res);
      setHistoryPeriod(res.period.period ?? period);
      setError(null);
    } catch (err) {
      if (seq !== historySeq.current) return;
      setError((err as Error)?.message || DEFAULT_ERROR);
    } finally {
      if (seq === historySeq.current) setHistoryLoading(false);
    }
  }, []);

  const loadMonthly = useCallback(async (period: string) => {
    const seq = ++monthlySeq.current;
    setMonthlyLoading(true);
    try {
      const res = await fetchCostMonthly(period || undefined);
      if (seq !== monthlySeq.current) return;
      setMonthly(res);
      setError(null);
    } catch (err) {
      if (seq !== monthlySeq.current) return;
      setError((err as Error)?.message || DEFAULT_ERROR);
    } finally {
      if (seq === monthlySeq.current) setMonthlyLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBase();
  }, [loadBase]);

  const handleMonthlyPeriodChange = useCallback(
    (period: string) => {
      setMonthlyPeriod(period);
      void loadMonthly(period);
    },
    [loadMonthly],
  );

  const handleHistoryPeriodChange = useCallback(
    (period: string) => {
      setHistoryPeriod(period);
      void loadHistory(period);
    },
    [loadHistory],
  );

  const reloadAll = useCallback(() => {
    void loadBase();
    void loadMonthly(monthlyPeriod);
    void loadHistory(historyPeriod);
  }, [loadBase, loadMonthly, loadHistory, monthlyPeriod, historyPeriod]);

  return (
    <CostingWorkspaceView
      tab={tab}
      onTabChange={setTab}
      loading={loading}
      error={error}
      onReload={reloadAll}
      allocation={allocation}
      comparison={comparison}
      monthlyAll={monthlyAll}
      monthly={monthly}
      monthlyPeriod={monthlyPeriod}
      onMonthlyPeriodChange={handleMonthlyPeriodChange}
      monthlyLoading={monthlyLoading}
      historyPeriods={historyPeriods}
      historyPeriod={historyPeriod}
      onHistoryPeriodChange={handleHistoryPeriodChange}
      history={history}
      historyLoading={historyLoading}
      financeReality={financeReality}
      subcontract={subcontract}
      mold={mold}
      drawerOpen={drawerOpen}
      onDrawerOpenChange={setDrawerOpen}
    />
  );
}
