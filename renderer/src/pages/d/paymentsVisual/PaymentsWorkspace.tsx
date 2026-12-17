import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchFundPlanCompare,
  fetchFundPlanPreview,
  fetchFundPlanPreviewReality,
  fetchLegacyBankAccounts,
  fetchLegacyFlow,
  fetchPaymentAllocationReality,
  fetchSalesSettlementSummary,
  type FundPlanCompareResponse,
  type FundPlanPreviewRealityResponse,
  type FundPlanPreviewResponse,
  type LegacyBankAccountResponse,
  type LegacyFlowResponse,
  type PaymentAllocationRealityResponse,
  type SalesSettlementSummaryResponse,
} from './paymentsApi';
import PaymentsWorkspaceView, {
  COMPARE_PAGE_SIZE,
  FLOW_PAGE_SIZE,
  type FlowDirectionFilter,
  type PaymentsTab,
} from './PaymentsWorkspaceView';
import './paymentsWorkspace.css';

const DEFAULT_ERROR = '暂时无法读取收付数据，请稍后重试；若持续失败，请联系管理员检查财务资金服务。';

export default function PaymentsWorkspace() {
  const [tab, setTab] = useState<PaymentsTab>('money');
  const [reality, setReality] = useState<PaymentAllocationRealityResponse | null>(null);
  const [planReality, setPlanReality] = useState<FundPlanPreviewRealityResponse | null>(null);
  const [preview, setPreview] = useState<FundPlanPreviewResponse | null>(null);
  const [compare, setCompare] = useState<FundPlanCompareResponse | null>(null);
  const [comparePage, setComparePage] = useState(1);
  const [compareKeyword, setCompareKeyword] = useState('');
  const [compareLoading, setCompareLoading] = useState(true);
  const [flow, setFlow] = useState<LegacyFlowResponse | null>(null);
  const [flowPage, setFlowPage] = useState(1);
  const [flowDirection, setFlowDirection] = useState<FlowDirectionFilter>('all');
  const [flowKeyword, setFlowKeyword] = useState('');
  const [flowLoading, setFlowLoading] = useState(true);
  const [accounts, setAccounts] = useState<LegacyBankAccountResponse | null>(null);
  const [settlement, setSettlement] = useState<SalesSettlementSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const flowSeq = useRef(0);
  const compareSeq = useRef(0);
  const baseSeq = useRef(0);

  const loadBase = useCallback(async () => {
    const seq = ++baseSeq.current;
    setLoading(true);
    try {
      const [realityRes, planRealityRes, previewRes, settlementRes, accountsRes] = await Promise.all([
        fetchPaymentAllocationReality(),
        fetchFundPlanPreviewReality(),
        fetchFundPlanPreview(),
        fetchSalesSettlementSummary(),
        fetchLegacyBankAccounts({ page: 1, pageSize: 50 }),
      ]);
      if (seq !== baseSeq.current) return;
      setReality(realityRes);
      setPlanReality(planRealityRes);
      setPreview(previewRes);
      setSettlement(settlementRes);
      setAccounts(accountsRes);
      setError(null);
    } catch (err) {
      if (seq !== baseSeq.current) return;
      setError((err as Error)?.message || DEFAULT_ERROR);
    } finally {
      if (seq === baseSeq.current) setLoading(false);
    }
  }, []);

  const loadFlow = useCallback(async (page: number, direction: FlowDirectionFilter, keyword: string) => {
    const seq = ++flowSeq.current;
    setFlowLoading(true);
    try {
      const res = await fetchLegacyFlow({
        page,
        pageSize: FLOW_PAGE_SIZE,
        direction: direction === 'all' ? undefined : direction,
        keyword: keyword || undefined,
      });
      if (seq !== flowSeq.current) return;
      setFlow(res);
      setError(null);
    } catch (err) {
      if (seq !== flowSeq.current) return;
      setError((err as Error)?.message || DEFAULT_ERROR);
    } finally {
      if (seq === flowSeq.current) setFlowLoading(false);
    }
  }, []);

  const loadCompare = useCallback(async (page: number, keyword: string) => {
    const seq = ++compareSeq.current;
    setCompareLoading(true);
    try {
      const res = await fetchFundPlanCompare({
        page,
        pageSize: COMPARE_PAGE_SIZE,
        keyword: keyword || undefined,
      });
      if (seq !== compareSeq.current) return;
      setCompare(res);
      setError(null);
    } catch (err) {
      if (seq !== compareSeq.current) return;
      setError((err as Error)?.message || DEFAULT_ERROR);
    } finally {
      if (seq === compareSeq.current) setCompareLoading(false);
    }
  }, []);

  const reloadAll = useCallback(() => {
    void loadBase();
    void loadFlow(flowPage, flowDirection, flowKeyword);
    void loadCompare(comparePage, compareKeyword);
  }, [loadBase, loadFlow, loadCompare, flowPage, flowDirection, flowKeyword, comparePage, compareKeyword]);

  useEffect(() => {
    void loadBase();
  }, [loadBase]);

  useEffect(() => {
    void loadFlow(1, 'all', '');
    void loadCompare(1, '');
  }, [loadFlow, loadCompare]);

  const handleFlowDirectionChange = useCallback(
    (direction: FlowDirectionFilter) => {
      setFlowDirection(direction);
      setFlowPage(1);
      void loadFlow(1, direction, flowKeyword);
    },
    [loadFlow, flowKeyword],
  );

  const handleFlowKeywordChange = useCallback(
    (keyword: string) => {
      setFlowKeyword(keyword);
      setFlowPage(1);
      void loadFlow(1, flowDirection, keyword);
    },
    [loadFlow, flowDirection],
  );

  const handleFlowPageChange = useCallback(
    (page: number) => {
      setFlowPage(page);
      void loadFlow(page, flowDirection, flowKeyword);
    },
    [loadFlow, flowDirection, flowKeyword],
  );

  const handleCompareKeywordChange = useCallback(
    (keyword: string) => {
      setCompareKeyword(keyword);
      setComparePage(1);
      void loadCompare(1, keyword);
    },
    [loadCompare],
  );

  const handleComparePageChange = useCallback(
    (page: number) => {
      setComparePage(page);
      void loadCompare(page, compareKeyword);
    },
    [loadCompare, compareKeyword],
  );

  return (
    <PaymentsWorkspaceView
      tab={tab}
      onTabChange={setTab}
      loading={loading}
      error={error}
      onReload={reloadAll}
      reality={reality}
      planReality={planReality}
      preview={preview}
      compare={compare}
      comparePage={comparePage}
      onComparePageChange={handleComparePageChange}
      compareKeyword={compareKeyword}
      onCompareKeywordChange={handleCompareKeywordChange}
      compareLoading={compareLoading}
      flow={flow}
      flowPage={flowPage}
      onFlowPageChange={handleFlowPageChange}
      flowDirection={flowDirection}
      onFlowDirectionChange={handleFlowDirectionChange}
      flowKeyword={flowKeyword}
      onFlowKeywordChange={handleFlowKeywordChange}
      flowLoading={flowLoading}
      accounts={accounts}
      settlement={settlement}
      drawerOpen={drawerOpen}
      onDrawerOpenChange={setDrawerOpen}
    />
  );
}
