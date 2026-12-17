import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchOpeningStocktake,
  fetchStocktakeDetail,
  fetchStocktakeVariance,
  fetchStocktakes,
  statusQueryOf,
  type OpeningStocktakeResponse,
  type OpeningStocktakeSummary,
  type StocktakeDetail,
  type StocktakeListResponse,
  type StocktakeStatusFilter,
  type StocktakeVarianceListResponse,
} from './stocktakeApi';
import StocktakeWorkspaceView, {
  OPENING_PAGE_SIZE,
  STOCKTAKE_PAGE_SIZE,
  STOCKTAKE_VARIANCE_PAGE_SIZE,
  type StocktakeTab,
} from './StocktakeWorkspaceView';
import './stocktakeWorkspace.css';

const DEFAULT_ERROR = '暂时无法读取盘点数据，请稍后重试；若持续失败，请联系管理员检查盘点服务。';

interface OverviewState {
  stocktakeTotal: number | null;
  pendingRecount: number | null;
  varianceTotal: number | null;
  openingTotal: number | null;
  openingSummary: OpeningStocktakeSummary | null;
}

const EMPTY_OVERVIEW: OverviewState = {
  stocktakeTotal: null,
  pendingRecount: null,
  varianceTotal: null,
  openingTotal: null,
  openingSummary: null,
};

export default function StocktakeWorkspace() {
  const [tab, setTab] = useState<StocktakeTab>('ledger');
  const [overview, setOverview] = useState<OverviewState>(EMPTY_OVERVIEW);
  const [stocktakes, setStocktakes] = useState<StocktakeListResponse | null>(null);
  const [statusFilter, setStatusFilter] = useState<StocktakeStatusFilter>('all');
  const [ledgerPage, setLedgerPage] = useState(1);
  const [selectedNo, setSelectedNo] = useState<string | null>(null);
  const [detail, setDetail] = useState<StocktakeDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [variance, setVariance] = useState<StocktakeVarianceListResponse | null>(null);
  const [variancePage, setVariancePage] = useState(1);
  const [opening, setOpening] = useState<OpeningStocktakeResponse | null>(null);
  const [openingPage, setOpeningPage] = useState(1);
  const [openingWarehouse, setOpeningWarehouse] = useState('');
  const [openingKeyword, setOpeningKeyword] = useState('');
  const [openingLoading, setOpeningLoading] = useState(true);
  const [ledgerLoading, setLedgerLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const ledgerSeq = useRef(0);
  const varianceSeq = useRef(0);
  const openingSeq = useRef(0);
  const detailSeq = useRef(0);

  const loadOverview = useCallback(async () => {
    try {
      const [allRes, countedRes, varianceRes, openingRes] = await Promise.all([
        fetchStocktakes({ page: 1, pageSize: 1 }),
        fetchStocktakes({ page: 1, pageSize: 1, status: 'counted' }),
        fetchStocktakeVariance({ page: 1, pageSize: 1 }),
        fetchOpeningStocktake({ page: 1, pageSize: 1 }),
      ]);
      setOverview({
        stocktakeTotal: allRes.total,
        pendingRecount: countedRes.total,
        varianceTotal: varianceRes.total,
        openingTotal: openingRes.total,
        openingSummary: openingRes.summary,
      });
    } catch (err) {
      setError((err as Error)?.message || DEFAULT_ERROR);
    }
  }, []);

  const loadLedger = useCallback(async (page: number, filter: StocktakeStatusFilter) => {
    const seq = ++ledgerSeq.current;
    setLedgerLoading(true);
    try {
      const res = await fetchStocktakes({
        page,
        pageSize: STOCKTAKE_PAGE_SIZE,
        status: statusQueryOf(filter),
      });
      if (seq !== ledgerSeq.current) return;
      setStocktakes(res);
      setError(null);
      setSelectedNo((prev) => {
        if (prev && res.items.some((it) => it.stocktakeNo === prev)) return prev;
        return res.items[0]?.stocktakeNo ?? null;
      });
    } catch (err) {
      if (seq !== ledgerSeq.current) return;
      setError((err as Error)?.message || DEFAULT_ERROR);
    } finally {
      if (seq === ledgerSeq.current) setLedgerLoading(false);
    }
  }, []);

  const loadVariance = useCallback(async (page: number) => {
    const seq = ++varianceSeq.current;
    try {
      const res = await fetchStocktakeVariance({ page, pageSize: STOCKTAKE_VARIANCE_PAGE_SIZE });
      if (seq !== varianceSeq.current) return;
      setVariance(res);
      setError(null);
    } catch (err) {
      if (seq !== varianceSeq.current) return;
      setError((err as Error)?.message || DEFAULT_ERROR);
    }
  }, []);

  const loadOpening = useCallback(async (page: number, warehouse: string, keyword: string) => {
    const seq = ++openingSeq.current;
    setOpeningLoading(true);
    try {
      const res = await fetchOpeningStocktake({
        page,
        pageSize: OPENING_PAGE_SIZE,
        warehouse: warehouse || undefined,
        keyword: keyword || undefined,
      });
      if (seq !== openingSeq.current) return;
      setOpening(res);
      setError(null);
    } catch (err) {
      if (seq !== openingSeq.current) return;
      setError((err as Error)?.message || DEFAULT_ERROR);
    } finally {
      if (seq === openingSeq.current) setOpeningLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    void loadLedger(ledgerPage, statusFilter);
  }, [ledgerPage, statusFilter, loadLedger]);

  useEffect(() => {
    void loadVariance(variancePage);
  }, [variancePage, loadVariance]);

  useEffect(() => {
    void loadOpening(openingPage, openingWarehouse, openingKeyword);
  }, [openingPage, openingWarehouse, openingKeyword, loadOpening]);

  useEffect(() => {
    if (!selectedNo) {
      detailSeq.current += 1;
      setDetail(null);
      setDetailLoading(false);
      return;
    }
    const seq = ++detailSeq.current;
    setDetailLoading(true);
    fetchStocktakeDetail(selectedNo)
      .then((res) => {
        if (seq !== detailSeq.current) return;
        setDetail(res.item);
      })
      .catch(() => {
        if (seq !== detailSeq.current) return;
        setDetail(null);
      })
      .finally(() => {
        if (seq === detailSeq.current) setDetailLoading(false);
      });
  }, [selectedNo]);

  const handleReload = useCallback(() => {
    setError(null);
    void loadOverview();
    void loadLedger(ledgerPage, statusFilter);
    void loadVariance(variancePage);
    void loadOpening(openingPage, openingWarehouse, openingKeyword);
  }, [
    ledgerPage,
    statusFilter,
    variancePage,
    openingPage,
    openingWarehouse,
    openingKeyword,
    loadOverview,
    loadLedger,
    loadVariance,
    loadOpening,
  ]);

  const handleStatusFilterChange = useCallback((filter: StocktakeStatusFilter) => {
    setStatusFilter(filter);
    setLedgerPage(1);
  }, []);

  const handleOpeningWarehouseChange = useCallback((warehouse: string) => {
    setOpeningWarehouse(warehouse);
    setOpeningPage(1);
  }, []);

  const handleOpeningKeywordChange = useCallback((keyword: string) => {
    setOpeningKeyword(keyword);
    setOpeningPage(1);
  }, []);

  const loading = !error && (ledgerLoading || !stocktakes || !variance || !opening);

  return (
    <StocktakeWorkspaceView
      tab={tab}
      onTabChange={setTab}
      loading={loading}
      error={error}
      onReload={handleReload}
      stocktakeTotal={overview.stocktakeTotal}
      pendingRecount={overview.pendingRecount}
      varianceTotal={overview.varianceTotal}
      openingSummary={overview.openingSummary}
      openingTotal={overview.openingTotal}
      stocktakes={stocktakes}
      statusFilter={statusFilter}
      onStatusFilterChange={handleStatusFilterChange}
      ledgerPage={ledgerPage}
      onLedgerPageChange={setLedgerPage}
      selectedNo={selectedNo}
      onSelectStocktake={setSelectedNo}
      detail={detail}
      detailLoading={detailLoading}
      variance={variance}
      variancePage={variancePage}
      onVariancePageChange={setVariancePage}
      opening={opening}
      openingPage={openingPage}
      onOpeningPageChange={setOpeningPage}
      openingWarehouse={openingWarehouse}
      onOpeningWarehouseChange={handleOpeningWarehouseChange}
      openingKeyword={openingKeyword}
      onOpeningKeywordChange={handleOpeningKeywordChange}
      openingLoading={openingLoading}
      drawerOpen={drawerOpen}
      onDrawerOpenChange={setDrawerOpen}
    />
  );
}
