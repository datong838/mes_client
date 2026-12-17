import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchAppeals,
  fetchPayrollAdjustments,
  fetchPayrollChecks,
  fetchPayrollDrafts,
  fetchPayrollSettlement,
  fetchPayrollSummary,
  fetchPayrollVariance,
  fetchPayslips,
  fetchPeople,
  type PayrollAdjustmentsResponse,
  type PayrollAppealsResponse,
  type PayrollChecksResponse,
  type PayrollDraftsResponse,
  type PayrollSettlementResponse,
  type PayrollSummaryResponse,
  type PayrollVarianceResponse,
  type PayslipsResponse,
  type PeopleResponse,
} from './payrollSettlementApi';
import PayrollSettlementView, {
  PEOPLE_PAGE_SIZE,
  type DutyStatusFilter,
  type PayrollTab,
} from './PayrollSettlementView';
import './payrollSettlementWorkspace.css';

const DEFAULT_ERROR = '暂时无法读取工资数据，请稍后重试；若持续失败，请联系管理员检查人事薪资服务。';

export default function PayrollSettlementWorkspace() {
  const [tab, setTab] = useState<PayrollTab>('duty');
  const [statusFilter, setStatusFilter] = useState<DutyStatusFilter>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<PayrollSummaryResponse | null>(null);
  const [settlement, setSettlement] = useState<PayrollSettlementResponse | null>(null);
  const [payslips, setPayslips] = useState<PayslipsResponse | null>(null);
  const [appeals, setAppeals] = useState<PayrollAppealsResponse | null>(null);
  const [drafts, setDrafts] = useState<PayrollDraftsResponse | null>(null);
  const [adjustments, setAdjustments] = useState<PayrollAdjustmentsResponse | null>(null);
  const [checks, setChecks] = useState<PayrollChecksResponse | null>(null);
  const [variance, setVariance] = useState<PayrollVarianceResponse | null>(null);
  const [people, setPeople] = useState<PeopleResponse | null>(null);
  const [peopleTotalAll, setPeopleTotalAll] = useState<number | null>(null);
  const [peoplePage, setPeoplePage] = useState(1);
  const [peopleKeyword, setPeopleKeyword] = useState('');
  const [peopleLoading, setPeopleLoading] = useState(true);
  const [selectedPersonId, setSelectedPersonId] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const baseSeq = useRef(0);
  const dutySeq = useRef(0);
  const peopleSeq = useRef(0);

  const loadBase = useCallback(async () => {
    const seq = ++baseSeq.current;
    setLoading(true);
    try {
      const [summaryRes, payslipsRes, appealsRes, draftsRes, adjustmentsRes, checksRes, varianceRes] = await Promise.all([
        fetchPayrollSummary(),
        fetchPayslips({ page: 1, pageSize: 20 }),
        fetchAppeals({ page: 1, pageSize: 20 }),
        fetchPayrollDrafts({ page: 1, pageSize: 20 }),
        fetchPayrollAdjustments({ page: 1, pageSize: 20 }),
        fetchPayrollChecks({ page: 1, pageSize: 20 }),
        fetchPayrollVariance(),
      ]);
      if (seq !== baseSeq.current) return;
      setSummary(summaryRes);
      setPayslips(payslipsRes);
      setAppeals(appealsRes);
      setDrafts(draftsRes);
      setAdjustments(adjustmentsRes);
      setChecks(checksRes);
      setVariance(varianceRes);
      setError(null);
    } catch (err) {
      if (seq !== baseSeq.current) return;
      setError((err as Error)?.message || DEFAULT_ERROR);
    } finally {
      if (seq === baseSeq.current) setLoading(false);
    }
  }, []);

  const loadDuty = useCallback(async (status: DutyStatusFilter) => {
    const seq = ++dutySeq.current;
    try {
      const res = await fetchPayrollSettlement({
        page: 1,
        pageSize: 20,
        status: status || undefined,
      });
      if (seq !== dutySeq.current) return;
      setSettlement(res);
      setError(null);
    } catch (err) {
      if (seq !== dutySeq.current) return;
      setError((err as Error)?.message || DEFAULT_ERROR);
    }
  }, []);

  const loadPeople = useCallback(async (page: number, keyword: string) => {
    const seq = ++peopleSeq.current;
    setPeopleLoading(true);
    try {
      const res = await fetchPeople({
        page,
        pageSize: PEOPLE_PAGE_SIZE,
        keyword: keyword || undefined,
      });
      if (seq !== peopleSeq.current) return;
      setPeople(res);
      if (!keyword && page === 1) setPeopleTotalAll(res.total);
      setError(null);
    } catch (err) {
      if (seq !== peopleSeq.current) return;
      setError((err as Error)?.message || DEFAULT_ERROR);
    } finally {
      if (seq === peopleSeq.current) setPeopleLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBase();
    void loadDuty('');
    void loadPeople(1, '');
  }, [loadBase, loadDuty, loadPeople]);

  const reloadAll = useCallback(() => {
    void loadBase();
    void loadDuty(statusFilter);
    void loadPeople(peoplePage, peopleKeyword);
  }, [loadBase, loadDuty, loadPeople, statusFilter, peoplePage, peopleKeyword]);

  const handleStatusFilterChange = useCallback(
    (value: DutyStatusFilter) => {
      setStatusFilter(value);
      void loadDuty(value);
    },
    [loadDuty],
  );

  const handlePeoplePageChange = useCallback(
    (page: number) => {
      setPeoplePage(page);
      void loadPeople(page, peopleKeyword);
    },
    [loadPeople, peopleKeyword],
  );

  const handlePeopleKeywordChange = useCallback(
    (keyword: string) => {
      setPeopleKeyword(keyword);
      setPeoplePage(1);
      void loadPeople(1, keyword);
    },
    [loadPeople],
  );

  const handlePeopleClear = useCallback(() => {
    setPeopleKeyword('');
    setPeoplePage(1);
    void loadPeople(1, '');
  }, [loadPeople]);

  return (
    <PayrollSettlementView
      tab={tab}
      onTabChange={setTab}
      loading={loading}
      error={error}
      onReload={reloadAll}
      summary={summary}
      settlement={settlement}
      statusFilter={statusFilter}
      onStatusFilterChange={handleStatusFilterChange}
      payslips={payslips}
      appeals={appeals}
      drafts={drafts}
      adjustments={adjustments}
      checks={checks}
      variance={variance}
      people={people}
      peopleTotalAll={peopleTotalAll}
      peoplePage={peoplePage}
      onPeoplePageChange={handlePeoplePageChange}
      peopleKeyword={peopleKeyword}
      onPeopleKeywordChange={handlePeopleKeywordChange}
      onPeopleClear={handlePeopleClear}
      peopleLoading={peopleLoading}
      selectedPersonId={selectedPersonId}
      onSelectPerson={setSelectedPersonId}
      drawerOpen={drawerOpen}
      onDrawerOpenChange={setDrawerOpen}
    />
  );
}
