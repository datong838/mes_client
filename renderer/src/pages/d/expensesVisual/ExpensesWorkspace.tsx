import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchEmployeeRoster,
  fetchExpensesSummary,
  type EmployeeRosterResponse,
  type ExpensesSummaryResponse,
} from './expensesApi';
import ExpensesView, {
  ROSTER_PAGE_SIZE,
  type DocStatusFilter,
  type ExpensesTab,
  type NatureFilter,
} from './ExpensesView';
import './expensesWorkspace.css';

const DEFAULT_ERROR =
  '暂时无法读取费用与报销数据，请稍后重试；若持续失败，请联系管理员检查服务配置。';

const SEARCH_LIMIT = 50;

export default function ExpensesWorkspace() {
  const [tab, setTab] = useState<ExpensesTab>('docs');
  const [summary, setSummary] = useState<ExpensesSummaryResponse | null>(null);
  const [roster, setRoster] = useState<EmployeeRosterResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [rosterLoading, setRosterLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rosterKeyword, setRosterKeyword] = useState('');
  const [rosterOffset, setRosterOffset] = useState(0);
  const [docStatus, setDocStatus] = useState<DocStatusFilter>('all');
  const [natureFilter, setNatureFilter] = useState<NatureFilter>('all');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const baseSeq = useRef(0);
  const rosterSeq = useRef(0);

  const loadRoster = useCallback(async (q: string, offset: number) => {
    const seq = ++rosterSeq.current;
    setRosterLoading(true);
    try {
      const res = await fetchEmployeeRoster({
        status: 'active',
        q,
        limit: q.trim() ? SEARCH_LIMIT : ROSTER_PAGE_SIZE,
        offset: q.trim() ? 0 : offset,
      });
      if (seq !== rosterSeq.current) return;
      setRoster(res);
    } catch (err) {
      if (seq !== rosterSeq.current) return;
      setError(`员工主档读取失败：${(err as Error)?.message || DEFAULT_ERROR}`);
    } finally {
      if (seq === rosterSeq.current) setRosterLoading(false);
    }
  }, []);

  const loadBase = useCallback(
    async (q: string, offset: number) => {
      const seq = ++baseSeq.current;
      setLoading(true);
      try {
        const summaryRes = await fetchExpensesSummary();
        if (seq !== baseSeq.current) return;
        setSummary(summaryRes);
        setError(null);
      } catch (err) {
        if (seq !== baseSeq.current) return;
        setError((err as Error)?.message || DEFAULT_ERROR);
      } finally {
        if (seq === baseSeq.current) setLoading(false);
      }
      await loadRoster(q, offset);
    },
    [loadRoster],
  );

  useEffect(() => {
    void loadBase('', 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleKeywordChange = useCallback(
    (value: string) => {
      setRosterKeyword(value);
      setRosterOffset(0);
      void loadRoster(value, 0);
    },
    [loadRoster],
  );

  const handleOffsetChange = useCallback(
    (offset: number) => {
      setRosterOffset(offset);
      void loadRoster(rosterKeyword, offset);
    },
    [loadRoster, rosterKeyword],
  );

  const handleReload = useCallback(() => {
    void loadBase(rosterKeyword, rosterOffset);
  }, [loadBase, rosterKeyword, rosterOffset]);

  return (
    <ExpensesView
      tab={tab}
      onTabChange={setTab}
      loading={loading}
      error={error}
      onReload={handleReload}
      summary={summary}
      roster={roster}
      rosterLoading={rosterLoading}
      rosterKeyword={rosterKeyword}
      onRosterKeywordChange={handleKeywordChange}
      rosterOffset={rosterOffset}
      onRosterOffsetChange={handleOffsetChange}
      docStatus={docStatus}
      onDocStatusChange={setDocStatus}
      natureFilter={natureFilter}
      onNatureFilterChange={setNatureFilter}
      drawerOpen={drawerOpen}
      onDrawerOpenChange={setDrawerOpen}
    />
  );
}
