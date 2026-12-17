import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchHandoffList,
  fetchRiskOverview,
  type HandoffListResponse,
  type RiskOverviewResponse,
} from './salesHandoffApi';
import SalesHandoffWorkspaceView, {
  SAL_HANDOFF_PAGE_SIZE,
  filterHandoffItems,
  handoffsCsv,
  type HandoffStatusFilter,
  type SalesHandoffTab,
} from './SalesHandoffWorkspaceView';
import './salesHandoffWorkspace.css';

function downloadCsv(filename: string, csv: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof Blob === 'undefined') return;
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function today(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default function SalesHandoffWorkspace() {
  const [tab, setTab] = useState<SalesHandoffTab>('risk');
  const [risk, setRisk] = useState<RiskOverviewResponse | null>(null);
  const [handoffs, setHandoffs] = useState<HandoffListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<HandoffStatusFilter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [relationOrderId, setRelationOrderId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const listSeq = useRef(0);

  const loadList = useCallback(async (nextPage: number) => {
    const seq = ++listSeq.current;
    setLoading(true);
    try {
      const res = await fetchHandoffList({ page: nextPage, pageSize: SAL_HANDOFF_PAGE_SIZE });
      if (seq !== listSeq.current) return;
      setHandoffs(res);
      setSelectedId((prev) => (prev && res.items.some((it) => it.id === prev) ? prev : res.items[0]?.id ?? null));
    } catch (err) {
      if (seq !== listSeq.current) return;
      setError((err as Error)?.message || '服务暂时不可用，请稍后重试');
    } finally {
      if (seq === listSeq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const res = await fetchRiskOverview();
        if (alive) setRisk(res);
      } catch (err) {
        if (alive) {
          setError((err as Error)?.message || '服务暂时不可用，请稍后重试');
          setLoading(false);
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    void loadList(page);
  }, [page, loadList]);

  const handleReload = useCallback(() => {
    setError(null);
    void (async () => {
      try {
        const res = await fetchRiskOverview();
        setRisk(res);
      } catch (err) {
        setError((err as Error)?.message || '服务暂时不可用，请稍后重试');
      }
      await loadList(page);
    })();
  }, [page, loadList]);

  const handleExport = useCallback(() => {
    const items = filterHandoffItems(handoffs?.items ?? [], statusFilter);
    if (items.length === 0) return;
    downloadCsv(`履约交接清单-第${page}页-${today()}.csv`, handoffsCsv(items));
  }, [handoffs, statusFilter, page]);

  return (
    <SalesHandoffWorkspaceView
      tab={tab}
      onTabChange={setTab}
      risk={risk}
      handoffs={handoffs}
      loading={loading}
      error={error}
      onReload={handleReload}
      page={page}
      onPageChange={setPage}
      statusFilter={statusFilter}
      onStatusFilterChange={setStatusFilter}
      selectedId={selectedId}
      onSelect={setSelectedId}
      drawerOpen={drawerOpen}
      onDrawerOpenChange={setDrawerOpen}
      relationOrderId={relationOrderId}
      onRelationOrderChange={setRelationOrderId}
      onExport={handleExport}
    />
  );
}
