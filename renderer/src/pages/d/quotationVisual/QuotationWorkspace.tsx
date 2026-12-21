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
    const hash = window.location.hash || '';
    const base = hash.split('?')[0] || '#/page/quotation';
    // 第十五轮：保留链导航带来的 ?customer= / ?docId=（原来只写 ?tab= 会把承接参数抹掉，刷新即失承接）
    const keep = new URLSearchParams(hash.split('?')[1] || '');
    const params = new URLSearchParams();
    if (keep.get('customer')) params.set('customer', keep.get('customer') || '');
    if (keep.get('docId')) params.set('docId', keep.get('docId') || '');
    params.set('tab', tab);
    const target = `${base}?${params.toString()}`;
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
  // 第十四轮：hash 变化（同页内链导航跳到 ?docId= / ?customer= 时组件不重建）——读 hash 的派生状态要跟着变
  const [hashLoc, setHashLoc] = useState(() => (typeof window !== 'undefined' ? window.location.hash : ''));
  // 第十五轮：?customer= 也要在 hash 变化时同步到 filters（同组件从别的页面链导航带客户来，组件不重建）
  useEffect(() => {
    const sync = () => {
      setTabState(tabFromHash());
      setHashLoc(window.location.hash);
      setFilters((prev) => ({ ...prev, customerCode: customerFromHash() }));
    };
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  const [orders, setOrders] = useState<QuotationOrder[]>([]);
  const [summary, setSummary] = useState<QuotationSummary | null>(null);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<QuotationFilters>({
    status: 'all',
    customerCode: customerFromHash(), // 2026-12-21 承接：从需求行带 ?customer= 进来按客户筛报价
    keyword: '', // docId 走下面「逐单拉明细找物料码」的自动定位；keyword 留给人工查找
  });
  const [selectedNo, setSelectedNo] = useState('');
  // 记录「上次已按 docId 定位过的 docId」（state：变更要触发重渲染，否则链导航回台账时 selectedNo 仍停在上一单）
  const [docPicked, setDocPicked] = useState('');
  const pickedDocRef = useRef('');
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
      // 第十四轮：带 ?docId= 进来时不要先默认选中第一条（否则自动定位选中前会闪一下首单、URL 已变时还停错单）
      let hasDocId = false;
      try { hasDocId = !!new URLSearchParams((globalThis.location && globalThis.location.hash || '').split('?')[1] || '').get('docId'); } catch { hasDocId = false; }
      if (!hasDocId) setSelectedNo((prev) => prev || items[0]?.orderNo || '');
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

  // 2026-12-21 第十三轮 / 第十四轮修正：?docId=（供方物料码）→ 逐单拉明细找含该物料码的报价单并选中。
  // 两个 bug 修正：① 改在 setState 回调里读 location.hash（不是渲染时闭包），链导航 hash 变了组件不重建也能读到；
  // ② 循环加 alive 检查——严格模式下 effect 会重跑，第一轮 cleanup 置 alive=false 会掐断循环。
  useEffect(() => {
    if (loading || !orders.length) return;
    let docId = '';
    try { docId = new URLSearchParams((hashLoc || (typeof window !== 'undefined' ? window.location.hash : '') || '').split('?')[1] || '').get('docId') || ''; } catch { docId = ''; }
    if (!docId) {
      // 同一页面从别处转到「无 docId」= 链导航回台账 → 选中回到首个报价单，清定位标记
      if (docPicked) { setDocPicked(''); if (orders[0]) setSelectedNo(orders[0].orderNo); }
      return;
    }
    if (docPicked === docId) return;
    // 去过重的 ref 与渲染同步守卫同时用：ref 防重复发请求，state 触发回台账时的重渲染
    pickedDocRef.current = docId;
    setDocPicked(docId);
    // 不用「alive 一置 false 就掐断」：loadList 会重设 orders 使 effect 重跑并 cleanup，会把进行中的循环掐死。
    // 只由 pickedDocRef（按 docId 去重）控制，循环跑完为止；组件卸载后 setState 无害。
    (async () => {
      for (const o of orders) {
        try {
          const d = await fetchQuotationLines(o.orderNo);
          if ((d.items || []).some((l) => l.materialCode === docId)) {
            if (pickedDocRef.current === docId) setSelectedNo(o.orderNo);
            return;
          }
        } catch { /* 单张明细读失败不拦其它单 */ }
      }
    })();
  }, [loading, orders, hashLoc, docPicked]);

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
    // targets：SAL-01 需求按 customer（客户编码）可接；SAL-05 按物料码 docId 可接；
    // SAL-03 订单接口不支持客户筛选 → 只带 customerName（客户名，页面仅示来源提示，不冒充筛选）
    const tags: Record<string, string> = { '/page/customer-demand': 'customer', '/page/sales-orders': 'customerName' };
    if (firstMaterial) tags['/page/customer-engineering'] = 'docId';
    setCurrentObject({
      page: '/page/quotation',
      key: 'customer',
      value: o.customerCode,
      valueByTarget: { '/page/customer-engineering': firstMaterial, '/page/sales-orders': o.customerName || '' },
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
    // 第十六轮：新建报价草稿默认带上当前客户筛选的客户（从需求行带 customer=03 来的场景：新建报价直接是这个客户）
    setDraft((prev) => (prev.customerCode ? prev : { ...prev, customerCode: filters.customerCode || '' }));
    setTab('draft');
  }, [filters.customerCode]);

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
