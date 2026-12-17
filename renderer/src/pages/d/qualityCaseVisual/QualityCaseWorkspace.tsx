import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchQualityCaseSummary,
  type QualityCaseSummaryResponse,
} from './caseApi';
import QualityCaseWorkspaceView, {
  type CaseStatusFilter,
  type QualityCaseTab,
} from './QualityCaseWorkspaceView';
import './qualityCaseWorkspace.css';

const DEFAULT_ERROR = '暂时无法读取客诉与质量案件口径，请稍后重试；若持续失败，请联系管理员检查客诉服务。';

export default function QualityCaseWorkspace() {
  const [tab, setTab] = useState<QualityCaseTab>('ledger');
  const [summary, setSummary] = useState<QualityCaseSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<CaseStatusFilter>('all');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const seqRef = useRef(0);

  const loadSummary = useCallback(async () => {
    const seq = ++seqRef.current;
    setLoading(true);
    try {
      const res = await fetchQualityCaseSummary();
      if (seq !== seqRef.current) return;
      setSummary(res);
      setError(null);
    } catch (err) {
      if (seq !== seqRef.current) return;
      setError((err as Error)?.message || DEFAULT_ERROR);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const handleReload = useCallback(() => {
    setError(null);
    void loadSummary();
  }, [loadSummary]);

  return (
    <QualityCaseWorkspaceView
      tab={tab}
      onTabChange={setTab}
      loading={loading}
      error={error}
      onReload={handleReload}
      summary={summary}
      statusFilter={statusFilter}
      onStatusFilterChange={setStatusFilter}
      drawerOpen={drawerOpen}
      onDrawerOpenChange={setDrawerOpen}
    />
  );
}
