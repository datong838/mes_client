import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchMoldCustody,
  fetchMoldHandoffList,
  fetchMoldTrialSummary,
  fetchToolingHandovers,
  type HandoffListStub,
  type MoldCustodyResponse,
  type MoldCustodyViewFilter,
  type MoldTrialSummary,
} from './toolingCustodyApi';
import ToolingCustodyWorkspaceView, {
  CUSTODY_LEGACY_PAGE_SIZE,
  legacyCsv,
  type CustodyTab,
} from './ToolingCustodyWorkspaceView';
import './toolingCustodyWorkspace.css';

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

export default function ToolingCustodyWorkspace() {
  const [tab, setTab] = useState<CustodyTab>('tasks');
  const [custody, setCustody] = useState<MoldCustodyResponse | null>(null);
  const [handovers, setHandovers] = useState<HandoffListStub | null>(null);
  const [moldHandoffs, setMoldHandoffs] = useState<HandoffListStub | null>(null);
  const [trial, setTrial] = useState<MoldTrialSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [legacyPage, setLegacyPage] = useState(1);
  const [legacyFilter, setLegacyFilter] = useState<MoldCustodyViewFilter>('all');
  const [legacyCustomer, setLegacyCustomer] = useState('');
  const [legacyKeyword, setLegacyKeyword] = useState('');
  const [selectedLegacyId, setSelectedLegacyId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const listSeq = useRef(0);

  const loadCustody = useCallback(
    async (params: { page: number; view: MoldCustodyViewFilter; customerCode: string; keyword: string }) => {
      const seq = ++listSeq.current;
      setLoading(true);
      try {
        const res = await fetchMoldCustody({
          page: params.page,
          pageSize: CUSTODY_LEGACY_PAGE_SIZE,
          view: params.view,
          customerCode: params.customerCode || undefined,
          keyword: params.keyword || undefined,
        });
        if (seq !== listSeq.current) return;
        setCustody(res);
        setError(null);
        setSelectedLegacyId((prev) => (prev && res.items.some((it) => it.id === prev) ? prev : res.items[0]?.id ?? null));
      } catch (err) {
        if (seq !== listSeq.current) return;
        setError((err as Error)?.message || '服务暂时不可用，请稍后重试');
      } finally {
        if (seq === listSeq.current) setLoading(false);
      }
    },
    [],
  );

  const loadSources = useCallback(async () => {
    try {
      const [handoverRes, moldRes, trialRes] = await Promise.all([
        fetchToolingHandovers(),
        fetchMoldHandoffList(),
        fetchMoldTrialSummary(),
      ]);
      setHandovers(handoverRes);
      setMoldHandoffs(moldRes);
      setTrial(trialRes);
    } catch (err) {
      setError((err as Error)?.message || '服务暂时不可用，请稍后重试');
    }
  }, []);

  useEffect(() => {
    void loadSources();
  }, [loadSources]);

  useEffect(() => {
    void loadCustody({ page: legacyPage, view: legacyFilter, customerCode: legacyCustomer, keyword: legacyKeyword });
  }, [legacyPage, legacyFilter, legacyCustomer, legacyKeyword, loadCustody]);

  const handleReload = useCallback(() => {
    setError(null);
    void loadSources();
    void loadCustody({ page: legacyPage, view: legacyFilter, customerCode: legacyCustomer, keyword: legacyKeyword });
  }, [legacyPage, legacyFilter, legacyCustomer, legacyKeyword, loadCustody, loadSources]);

  const handleLegacyFilterChange = useCallback((view: MoldCustodyViewFilter) => {
    setLegacyFilter(view);
    setLegacyPage(1);
  }, []);

  const handleLegacyCustomerChange = useCallback((code: string) => {
    setLegacyCustomer(code);
    setLegacyPage(1);
  }, []);

  const handleLegacyKeywordChange = useCallback((keyword: string) => {
    setLegacyKeyword(keyword);
    setLegacyPage(1);
  }, []);

  const handleExportLegacy = useCallback(() => {
    const items = custody?.items ?? [];
    if (items.length === 0) return;
    downloadCsv(`老库进出-第${legacyPage}页-${today()}.csv`, legacyCsv(items));
  }, [custody, legacyPage]);

  return (
    <ToolingCustodyWorkspaceView
      tab={tab}
      onTabChange={setTab}
      custody={custody}
      handovers={handovers}
      moldHandoffs={moldHandoffs}
      trial={trial}
      loading={loading}
      error={error}
      onReload={handleReload}
      legacyPage={legacyPage}
      onLegacyPageChange={setLegacyPage}
      legacyFilter={legacyFilter}
      onLegacyFilterChange={handleLegacyFilterChange}
      legacyCustomer={legacyCustomer}
      onLegacyCustomerChange={handleLegacyCustomerChange}
      legacyKeyword={legacyKeyword}
      onLegacyKeywordChange={handleLegacyKeywordChange}
      selectedLegacyId={selectedLegacyId}
      onSelectLegacy={setSelectedLegacyId}
      onExportLegacy={handleExportLegacy}
      drawerOpen={drawerOpen}
      onDrawerOpenChange={setDrawerOpen}
    />
  );
}
