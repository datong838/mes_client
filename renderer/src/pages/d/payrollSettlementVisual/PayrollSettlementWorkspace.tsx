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
  PAYSLIP_PAGE_SIZE,
  PEOPLE_PAGE_SIZE,
  type DutyStatusFilter,
  type PayrollTab,
} from './PayrollSettlementView';
import './payrollSettlementWorkspace.css';

const DEFAULT_ERROR = '暂时无法读取工资数据，请稍后重试；若持续失败，请联系管理员检查人事薪资服务。';

export interface SettlementIntent {
  employee: string;
  run: string;
}

/** 承接上一环节带过来的当前对象：`?employee=<员工码>`（人事档案）或 `?run=<工资单编号>`（工资草算）。 */
export function readSettlementIntent(hash?: string): SettlementIntent {
  const raw = typeof hash === 'string' ? hash : typeof window !== 'undefined' ? window.location.hash : '';
  const query = raw.split('?')[1] || '';
  const params = new URLSearchParams(query);
  return { employee: (params.get('employee') || '').trim(), run: (params.get('run') || '').trim() };
}

export default function PayrollSettlementWorkspace() {
  const [tab, setTab] = useState<PayrollTab>('duty');
  const [statusFilter, setStatusFilter] = useState<DutyStatusFilter>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<PayrollSummaryResponse | null>(null);
  const [settlement, setSettlement] = useState<PayrollSettlementResponse | null>(null);
  const [payslips, setPayslips] = useState<PayslipsResponse | null>(null);
  const [payslipPage, setPayslipPage] = useState(1);
  const [personPayslips, setPersonPayslips] = useState<PayslipsResponse | null>(null);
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
  const [focusedRun, setFocusedRun] = useState(() => readSettlementIntent().run);
  const [intent, setIntent] = useState<SettlementIntent>(() => readSettlementIntent());
  const [drawerOpen, setDrawerOpen] = useState(false);

  const baseSeq = useRef(0);
  const dutySeq = useRef(0);
  const peopleSeq = useRef(0);
  const payslipSeq = useRef(0);
  const personPayslipSeq = useRef(0);

  const loadBase = useCallback(async () => {
    const seq = ++baseSeq.current;
    setLoading(true);
    try {
      const [summaryRes, appealsRes, draftsRes, adjustmentsRes, checksRes, varianceRes] = await Promise.all([
        fetchPayrollSummary(),
        fetchAppeals({ page: 1, pageSize: 20 }),
        fetchPayrollDrafts({ page: 1, pageSize: 20 }),
        fetchPayrollAdjustments({ page: 1, pageSize: 20 }),
        fetchPayrollChecks({ page: 1, pageSize: 20 }),
        fetchPayrollVariance(),
      ]);
      if (seq !== baseSeq.current) return;
      setSummary(summaryRes);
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

  const loadPayslips = useCallback(async (page: number) => {
    const seq = ++payslipSeq.current;
    try {
      const res = await fetchPayslips({ page, pageSize: PAYSLIP_PAGE_SIZE });
      if (seq !== payslipSeq.current) return;
      setPayslips(res);
      setError(null);
    } catch (err) {
      if (seq !== payslipSeq.current) return;
      setError((err as Error)?.message || DEFAULT_ERROR);
    }
  }, []);

  const loadPersonPayslips = useCallback(async (employeeCode: string) => {
    const seq = ++personPayslipSeq.current;
    if (!employeeCode) {
      setPersonPayslips(null);
      return;
    }
    try {
      const res = await fetchPayslips({ page: 1, pageSize: 20, employeeCode });
      if (seq !== personPayslipSeq.current) return;
      setPersonPayslips(res);
    } catch {
      if (seq !== personPayslipSeq.current) return;
      setPersonPayslips({ items: [], total: 0, page: 1, pageSize: 20 });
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
    void loadPayslips(1);
    void loadPeople(1, '');
  }, [loadBase, loadDuty, loadPayslips, loadPeople]);

  useEffect(() => {
    const onHash = () => setIntent(readSettlementIntent());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (intent.employee) {
      setTab('duty');
      setPeopleKeyword(intent.employee);
      setPeoplePage(1);
      setSelectedPersonId(intent.employee);
      void loadPeople(1, intent.employee);
      void loadPersonPayslips(intent.employee);
    }
    if (intent.run) {
      setTab('duty');
      setFocusedRun(intent.run);
    }
  }, [intent.employee, intent.run, loadPeople, loadPersonPayslips]);

  const reloadAll = useCallback(() => {
    void loadBase();
    void loadDuty(statusFilter);
    void loadPayslips(payslipPage);
    void loadPeople(peoplePage, peopleKeyword);
    if (selectedPersonId) void loadPersonPayslips(selectedPersonId);
  }, [loadBase, loadDuty, loadPayslips, loadPeople, loadPersonPayslips, statusFilter, payslipPage, peoplePage, peopleKeyword, selectedPersonId]);

  const handleStatusFilterChange = useCallback(
    (value: DutyStatusFilter) => {
      setStatusFilter(value);
      void loadDuty(value);
    },
    [loadDuty],
  );

  const handlePayslipPageChange = useCallback(
    (page: number) => {
      setPayslipPage(page);
      void loadPayslips(page);
    },
    [loadPayslips],
  );

  const handleSelectPerson = useCallback(
    (id: string) => {
      setSelectedPersonId(id);
      setPersonPayslips(null);
      void loadPersonPayslips(id);
    },
    [loadPersonPayslips],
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
      payslipPage={payslipPage}
      onPayslipPageChange={handlePayslipPageChange}
      personPayslips={personPayslips}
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
      onSelectPerson={handleSelectPerson}
      focusedRun={focusedRun}
      onFocusRun={setFocusedRun}
      drawerOpen={drawerOpen}
      onDrawerOpenChange={setDrawerOpen}
    />
  );
}
