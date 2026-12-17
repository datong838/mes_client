import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchFinanceReality,
  fetchFxMatchCandidates,
  fetchFxMatchReceipts,
  fetchPaymentAllocationReality,
  fetchSalesSettlementSummary,
  type FinanceRealityResponse,
  type FxMatchCandidatesResponse,
  type FxMatchReceiptsResponse,
  type PaymentAllocationRealityResponse,
  type SalesSettlementSummaryResponse,
} from './financeApi';
import FinanceWorkspaceView, {
  CANDIDATE_PAGE_SIZE,
  type AllocCategory,
  type FinanceTab,
} from './FinanceWorkspaceView';
import './financeWorkspace.css';

const DEFAULT_ERROR = '暂时无法读取核销数据，请稍后重试；若持续失败，请联系管理员检查财务资金服务。';

export default function FinanceWorkspace() {
  const [tab, setTab] = useState<FinanceTab>('source');
  const [category, setCategory] = useState<AllocCategory>('employee');
  const [reality, setReality] = useState<FinanceRealityResponse | null>(null);
  const [allocation, setAllocation] = useState<PaymentAllocationRealityResponse | null>(null);
  const [receipts, setReceipts] = useState<FxMatchReceiptsResponse | null>(null);
  const [settlement, setSettlement] = useState<SalesSettlementSummaryResponse | null>(null);
  const [candidates, setCandidates] = useState<FxMatchCandidatesResponse | null>(null);
  const [candidatePage, setCandidatePage] = useState(1);
  const [candidateKeyword, setCandidateKeyword] = useState('');
  const [candidateLoading, setCandidateLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const baseSeq = useRef(0);
  const candidateSeq = useRef(0);

  const loadBase = useCallback(async () => {
    const seq = ++baseSeq.current;
    setLoading(true);
    try {
      const [realityRes, allocationRes, receiptsRes, settlementRes] = await Promise.all([
        fetchFinanceReality(),
        fetchPaymentAllocationReality(),
        fetchFxMatchReceipts({ page: 1, pageSize: 20 }),
        fetchSalesSettlementSummary(),
      ]);
      if (seq !== baseSeq.current) return;
      setReality(realityRes);
      setAllocation(allocationRes);
      setReceipts(receiptsRes);
      setSettlement(settlementRes);
      setError(null);
    } catch (err) {
      if (seq !== baseSeq.current) return;
      setError((err as Error)?.message || DEFAULT_ERROR);
    } finally {
      if (seq === baseSeq.current) setLoading(false);
    }
  }, []);

  const loadCandidates = useCallback(async (page: number, keyword: string) => {
    const seq = ++candidateSeq.current;
    setCandidateLoading(true);
    try {
      const res = await fetchFxMatchCandidates({
        page,
        pageSize: CANDIDATE_PAGE_SIZE,
        keyword: keyword || undefined,
      });
      if (seq !== candidateSeq.current) return;
      setCandidates(res);
      setError(null);
    } catch (err) {
      if (seq !== candidateSeq.current) return;
      setError((err as Error)?.message || DEFAULT_ERROR);
    } finally {
      if (seq === candidateSeq.current) setCandidateLoading(false);
    }
  }, []);

  const reloadAll = useCallback(() => {
    void loadBase();
    void loadCandidates(candidatePage, candidateKeyword);
  }, [loadBase, loadCandidates, candidatePage, candidateKeyword]);

  useEffect(() => {
    void loadBase();
  }, [loadBase]);

  useEffect(() => {
    void loadCandidates(1, '');
  }, [loadCandidates]);

  const handleCandidatePageChange = useCallback(
    (page: number) => {
      setCandidatePage(page);
      void loadCandidates(page, candidateKeyword);
    },
    [loadCandidates, candidateKeyword],
  );

  const handleCandidateKeywordChange = useCallback(
    (keyword: string) => {
      setCandidateKeyword(keyword);
      setCandidatePage(1);
      void loadCandidates(1, keyword);
    },
    [loadCandidates],
  );

  return (
    <FinanceWorkspaceView
      tab={tab}
      onTabChange={setTab}
      loading={loading}
      error={error}
      onReload={reloadAll}
      reality={reality}
      allocation={allocation}
      receipts={receipts}
      candidates={candidates}
      candidatePage={candidatePage}
      onCandidatePageChange={handleCandidatePageChange}
      candidateKeyword={candidateKeyword}
      onCandidateKeywordChange={handleCandidateKeywordChange}
      candidateLoading={candidateLoading}
      settlement={settlement}
      category={category}
      onCategoryChange={setCategory}
      drawerOpen={drawerOpen}
      onDrawerOpenChange={setDrawerOpen}
    />
  );
}
