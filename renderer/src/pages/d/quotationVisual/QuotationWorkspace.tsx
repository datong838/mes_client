import React, { useCallback, useEffect, useRef, useState } from 'react';
import { setCurrentObject } from '../../../components/chainNav/currentObjectStore';
import {
  fetchPriceMasterSummary,
  fetchQuotationLines,
  fetchQuotationList,
  fetchTaxComparison,
  type CustomerOption,
  type PriceMasterSummary,
  type QuotationDetailResponse,
  type QuotationOrder,
  type QuotationSummary,
  type TaxComparisonResponse,
} from './quotationApi';
import {
  QuotationWorkspaceView,
  filterQuotationOrders,
  quotationOrdersCsv,
  type DetailFilter,
  type DraftQuote,
  type QuotationFilters,
  type QuotationTab,
} from './QuotationWorkspaceView';

const EMPTY_DRAFT: DraftQuote = { customerCode: '', lines: [] };

/** 从地址栏 ?tab= 读取报价页签（只认三个合法页签，其它回落报价台账）。 */
function customerFromHash(): string {
  if (typeof window === 'undefined') return '';
  try {
    const hash = window.location.hash || '';
    const q = hash.indexOf('?');
    if (q < 0) return '';
    return new URLSearchParams(hash.slice(q + 1)).get('customer') || '';
  } catch { return ''; }
}

function tabFromHash(): QuotationTab {
  if (typeof window === 'undefined') return 'ledger';
  try {
    const hash = window.location.hash || '';
    const q = hash.indexOf('?');
    if (q < 0) return 'ledger';
    const t = new URLSearchParams(hash.slice(q + 1)).get('tab');
    return t === 'draft' || t === 'adoption' || t === 'ledger' ? t : 'ledger';
  } catch {
    return 'ledger';
  }
}

/** 切页签时同步地址栏 ?tab=，便于顶部节点条等只读跳转再次定位到同一页签。 */
function writeTabToHash(tab: QuotationTab): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  try {
    const base = (window.location.hash || '').split('?')[0] || '#/page/quotation';
    const target = `${base}?tab=${tab}`;
    if (window.location.hash !== target) window.history.replaceState(null, '', target);
  } catch { /* 地址栏不可写时只切换页签 */ }
}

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

export default function QuotationWorkspace() {
  const [tab, setTabState] = useState<QuotationTab>(() => tabFromHash());
  const setTab = useCallback((next: QuotationTab) => {
    setTabState(next);
    writeTabToHash(next);
  }, []);
  useEffect(() => {
    const sync = () => setTabState(tabFromHash());
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  const [orders, setOrders] = useState<QuotationOrder[]>([]);
  const [summary, setSummary] = useState<QuotationSummary | null>(null);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // 2026-12-21 第十三轮：从 SAL-05 客户工程确认带 ?docId= 进来 → 先在台账里按该物料码定位报价单并选中
  const initialDocId = (() => { try { const q = new URLSearchParams((globalThis.location && globalThis.location.hash || '').split('?')[1] || ''); return q.get('docId') || ''; } catch { return ''; } })();
  const [filters, setFilters] = useState<QuotationFilters>({
    status: 'all',
    customerCode: customerFromHash(), // 2026-12-21 承接：从需求行带 ?customer= 进来按客户筛报价
    keyword: '', // docId 走下面「逐单拉明细找物料码」的自动定位；keyword 留给人工查找
  });
  const [selectedNo, setSelectedNo] = useState('');
  const docAutoPicked = useRef(false);
  const [detail, setDetail] = useState<QuotationDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailFilter, setDetailFilter] = useState<DetailFilter>('all');
  const [priceSummary, setPriceSummary] = useState<PriceMasterSummary | null>(null);
  const [taxSummary, setTaxSummary] = useState<TaxComparisonResponse | null>(null);
  const [draft, setDraft] = useState<DraftQuote>(EMPTY_DRAFT);
  const detailSeq = useRef(0);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchQuotationList({ page: 1, pageSize: 200 });
      const items = res.items ?? [];
      setOrders(items);
      setSummary(res.summary ?? null);
      setCustomers(res.customers ?? []);
      setSelectedNo((prev) => prev || items[0]?.orderNo || '');
    } catch {
      // 面向业务人员：不给堆栈/错误码原文，只说明后果与可执行动作。
      setError('暂时无法读取报价台账，请稍后重试；若持续失败，请联系管理员检查报价台账服务。');
      setOrders([]);
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDetail = useCallback(async (orderNo: string) => {
    const seq = ++detailSeq.current;
    setDetailLoading(true);
    try {
      const res = await fetchQuotationLines(orderNo);
      if (seq === detailSeq.current) setDetail(res);
    } catch {
      if (seq === detailSeq.current) setDetail(null);
    } finally {
      if (seq === detailSeq.current) setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    let alive = true;
    void fetchPriceMasterSummary()
      .then((res) => {
        if (alive) setPriceSummary(res);
      })
      .catch(() => {});
    void fetchTaxComparison()
      .then((res) => {
        if (alive) setTaxSummary(res);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (selectedNo) {
      void loadDetail(selectedNo);
    } else {
      detailSeq.current += 1;
      setDetail(null);
      setDetailLoading(false);
    }
  }, [selectedNo, loadDetail]);

  // 2026-12-21 第十三轮：?docId= 进来时，等台账加载后逐单拉明细找含该物料编码的报价单并选中（只做一次）
  useEffect(() => {
    if (!initialDocId || docAutoPicked.current || loading || !orders.length) return;
    docAutoPicked.current = true;
    let alive = true;
    (async () => {
      for (const o of orders) {
        try {
          const d = await fetchQuotationLines(o.orderNo);
          if (!alive) return;
          if ((d.items || []).some((l) => l.materialCode === initialDocId)) {
            setSelectedNo(o.orderNo);
            return;
          }
        } catch { /* 单张明细读失败不拦其它单 */ }
      }
      // 找不到：恢复全量台账（清掉 keyword），提示无对应报价单
    })();
    return () => { alive = false; };
  }, [initialDocId, loading, orders]);

  const handleSelectOrder = useCallback((orderNo: string) => {
    setSelectedNo(orderNo);
    setDetailFilter('all');
  }, []);

  // 2026-12-21 第十三轮：选中报价单时把「该单客户编码 + 明细物料编码」写入全站当前对象（页内/链导航通用）：
  //   - 报价单 = 客户 + 多个物料（一行物料一个工程确认资料）；客户编码给 SAL-01/02 互相承接，物料编码给 SAL-05（docId）承接。
  //   - 第十三轮口径：targets 用「第一个物料码」当 docId 样例（明细里每个物料码各自有「去工程确认 →」入口带自己的 docId）。
  useEffect(() => {
    if (!selectedNo) return;
    const o = orders.find((x) => x.orderNo === selectedNo);
    if (!o?.customerCode) return;
    const firstMaterial = detail?.items?.find((l) => l.materialCode)?.materialCode || '';
    // targets：SAL-01 需求按 customer（客户编码）可接；SAL-03 订单接口不支持客户筛选 → 不带；SAL-05 按物料码 docId 可接
    const tags: Record<string, string> = { '/page/customer-demand': 'customer' };
    if (firstMaterial) tags['/page/customer-engineering'] = 'docId';
    setCurrentObject({
      page: '/page/quotation',
      key: 'customer',
      value: o.customerCode,
      valueByTarget: { '/page/customer-engineering': firstMaterial },
      targets: tags,
    });
  }, [selectedNo, orders, detail]);

  const handleFiltersChange = useCallback((patch: Partial<QuotationFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleDetailFilterChange = useCallback((next: DetailFilter) => {
    setDetailFilter(next);
  }, []);

  const handleExport = useCallback(() => {
    const visible = filterQuotationOrders(orders, filters);
    if (visible.length === 0) return;
    const day = new Date().toISOString().slice(0, 10);
    downloadCsv(`报价台账-${day}.csv`, quotationOrdersCsv(visible));
  }, [orders, filters]);

  const handleNewQuote = useCallback(() => {
    setTab('draft');
  }, []);

  return (
    <QuotationWorkspaceView
      tab={tab}
      onTabChange={setTab}
      loading={loading}
      error={error}
      onReload={() => void loadList()}
      orders={orders}
      summary={summary}
      customers={customers}
      filters={filters}
      onFiltersChange={handleFiltersChange}
      selectedNo={selectedNo}
      onSelectOrder={handleSelectOrder}
      detail={detail}
      detailLoading={detailLoading}
      detailFilter={detailFilter}
      onDetailFilterChange={handleDetailFilterChange}
      priceSummary={priceSummary}
      taxSummary={taxSummary}
      draft={draft}
      onDraftChange={setDraft}
      onNewQuote={handleNewQuote}
      onExport={handleExport}
    />
  );
}
