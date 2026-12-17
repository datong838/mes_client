// 模具借还与位置交接（N21 / MOLD-02）读接口封装。
// 本页只接真实读端点：老库外发加工进出（mold-custody）、保管交接单（tooling/handovers、
// mold/handoff/list）、模具主档/验收口径（page/mold-trial-summary）；不编默认值、不落库。

export const MOLD_CUSTODY_ENDPOINT = '/api/tnet/mold-custody';
export const TOOLING_HANDOVERS_ENDPOINT = '/api/tnet/tooling/handovers';
export const MOLD_HANDOFF_LIST_ENDPOINT = '/api/tnet/mold/handoff/list';
export const MOLD_TRIAL_SUMMARY_ENDPOINT = '/api/tnet/page/mold-trial-summary';

export type MoldCustodyViewFilter = 'all' | 'customer' | 'quality' | 'open';

export interface MoldCustodyItem {
  id: string;
  docNo: string;
  moldCode: string;
  moldModel: string;
  profileName: string;
  customerCode: string;
  customerName: string;
  supplierCode: string;
  supplierName: string;
  reason: string;
  category: string;
  sentAt: string;
  finishedAt: string;
  isOpen: boolean;
  amount: number;
  hasAmount: boolean;
  receiver: string;
  maker: string;
  source: string;
  moldName: string;
  fromUser: string;
  toUser: string;
  handoverAt: string;
  status: string;
  directionRaw: string;
}

export interface MoldCustodySummary {
  total: number;
  molds: number;
  parties: number;
  amountTotal: number;
  customerCount: number;
  customerAmount: number;
  qualityCount: number;
  qualityAmount: number;
  openCount: number;
  noAmount: number;
  linkedCustomers: number;
  attributed: number;
  unattributed: number;
  dateRange: string;
}

export interface ReasonStat {
  reason: string;
  count: number;
  amount: number;
  category: string;
}

export interface SupplierStat {
  code: string;
  name: string;
  count: number;
  amount: number;
}

export interface CustomerStat {
  code: string;
  name: string;
  count: number;
  amount: number;
  customerCount: number;
  customerAmount: number;
  profiles: number;
}

export interface CustomerOption {
  code: string;
  name: string;
}

export interface MoldCustodyFilters {
  view: string;
  moldCode: string | null;
  customerCode: string | null;
  keyword: string | null;
}

export interface MoldCustodyResponse {
  items: MoldCustodyItem[];
  total: number;
  page: number;
  pageSize: number;
  summary: MoldCustodySummary;
  reasonStats: ReasonStat[];
  supplierStats: SupplierStat[];
  customerStats: CustomerStat[];
  customerOptions: CustomerOption[];
  newHandoffs: number;
  filters: MoldCustodyFilters;
  note: string;
}

export interface CustodyHandoffRecord {
  id: string;
  status: string;
  moldCode: string;
  [key: string]: unknown;
}

export interface HandoffListStub {
  items: CustodyHandoffRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface MoldTrialSummary {
  summary: {
    molds: number;
    byStatus: Array<{ status: string; count: number }>;
    uses: number;
    acceptances: number;
    lifeEvents: number;
    maintenances: number;
  };
  note: string;
}

export interface JsonResponseLike {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}

export type JsonFetcher = (url: string, init?: { signal?: AbortSignal }) => Promise<JsonResponseLike>;

const defaultFetcher: JsonFetcher = (url, init) => fetch(url, init) as unknown as Promise<JsonResponseLike>;

export function withQuery(path: string, query: Record<string, string | number | undefined>): string {
  const parts: string[] = [];
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === '') continue;
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  }
  return parts.length ? `${path}?${parts.join('&')}` : path;
}

async function readJson<T>(url: string, fetcher: JsonFetcher, signal?: AbortSignal): Promise<T> {
  let res: JsonResponseLike;
  try {
    res = await fetcher(url, signal ? { signal } : undefined);
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') throw err;
    throw new Error('服务暂时不可用，请稍后重试');
  }
  if (!res.ok) {
    if (res.status === 404) throw new Error('未找到对应记录');
    throw new Error(`服务暂时不可用（HTTP ${res.status}）`);
  }
  return (await res.json()) as T;
}

function numOrZero(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function text(value: unknown): string {
  return value === undefined || value === null ? '' : String(value);
}

function normalizeItem(raw: unknown): MoldCustodyItem {
  const x = (raw ?? {}) as Partial<MoldCustodyItem>;
  const finishedAt = text(x.finishedAt);
  const sentAt = text(x.sentAt);
  const isOpen = typeof x.isOpen === 'boolean' ? x.isOpen : finishedAt === '';
  return {
    id: text(x.id),
    docNo: text(x.docNo),
    moldCode: text(x.moldCode),
    moldModel: text(x.moldModel),
    profileName: text(x.profileName),
    customerCode: text(x.customerCode),
    customerName: text(x.customerName),
    supplierCode: text(x.supplierCode),
    supplierName: text(x.supplierName),
    reason: text(x.reason),
    category: text(x.category),
    sentAt,
    finishedAt,
    isOpen,
    amount: numOrZero(x.amount),
    hasAmount: typeof x.hasAmount === 'boolean' ? x.hasAmount : x.amount !== undefined && x.amount !== null,
    receiver: text(x.receiver),
    maker: text(x.maker),
    source: text(x.source),
    moldName: text(x.moldName),
    fromUser: text(x.fromUser),
    toUser: text(x.toUser),
    handoverAt: text(x.handoverAt) || sentAt,
    status: text(x.status) || (isOpen ? 'OUT' : 'IN'),
    directionRaw: text(x.directionRaw),
  };
}

function normalizeSummary(raw: unknown): MoldCustodySummary {
  const s = (raw ?? {}) as Partial<MoldCustodySummary>;
  return {
    total: numOrZero(s.total),
    molds: numOrZero(s.molds),
    parties: numOrZero(s.parties),
    amountTotal: numOrZero(s.amountTotal),
    customerCount: numOrZero(s.customerCount),
    customerAmount: numOrZero(s.customerAmount),
    qualityCount: numOrZero(s.qualityCount),
    qualityAmount: numOrZero(s.qualityAmount),
    openCount: numOrZero(s.openCount),
    noAmount: numOrZero(s.noAmount),
    linkedCustomers: numOrZero(s.linkedCustomers),
    attributed: numOrZero(s.attributed),
    unattributed: numOrZero(s.unattributed),
    dateRange: text(s.dateRange),
  };
}

function normalizeCustody(raw: unknown): MoldCustodyResponse {
  const r = (raw ?? {}) as Partial<MoldCustodyResponse>;
  const items = Array.isArray(r.items) ? r.items.map(normalizeItem).filter((x) => x.id !== '' || x.docNo !== '') : [];
  const summary = normalizeSummary(r.summary);
  return {
    items,
    total: typeof r.total === 'number' ? r.total : items.length,
    page: typeof r.page === 'number' ? r.page : 1,
    pageSize: typeof r.pageSize === 'number' ? r.pageSize : 20,
    summary,
    reasonStats: Array.isArray(r.reasonStats)
      ? r.reasonStats.map((it) => {
          const x = (it ?? {}) as Partial<ReasonStat>;
          return {
            reason: text(x.reason),
            count: numOrZero(x.count),
            amount: numOrZero(x.amount),
            category: text(x.category),
          };
        })
      : [],
    supplierStats: Array.isArray(r.supplierStats)
      ? r.supplierStats.map((it) => {
          const x = (it ?? {}) as Partial<SupplierStat>;
          return { code: text(x.code), name: text(x.name), count: numOrZero(x.count), amount: numOrZero(x.amount) };
        })
      : [],
    customerStats: Array.isArray(r.customerStats)
      ? r.customerStats.map((it) => {
          const x = (it ?? {}) as Partial<CustomerStat>;
          return {
            code: text(x.code),
            name: text(x.name),
            count: numOrZero(x.count),
            amount: numOrZero(x.amount),
            customerCount: numOrZero(x.customerCount),
            customerAmount: numOrZero(x.customerAmount),
            profiles: numOrZero(x.profiles),
          };
        })
      : [],
    customerOptions: Array.isArray(r.customerOptions)
      ? r.customerOptions.map((it) => {
          const x = (it ?? {}) as Partial<CustomerOption>;
          return { code: text(x.code), name: text(x.name) };
        })
      : [],
    newHandoffs: numOrZero(r.newHandoffs),
    filters: {
      view: text((r.filters as Partial<MoldCustodyFilters> | undefined)?.view) || 'all',
      moldCode: (r.filters as Partial<MoldCustodyFilters> | undefined)?.moldCode ?? null,
      customerCode: (r.filters as Partial<MoldCustodyFilters> | undefined)?.customerCode ?? null,
      keyword: (r.filters as Partial<MoldCustodyFilters> | undefined)?.keyword ?? null,
    },
    note: text(r.note),
  };
}

function normalizeHandoffList(raw: unknown): HandoffListStub {
  const r = (raw ?? {}) as Partial<HandoffListStub>;
  const items = Array.isArray(r.items)
    ? r.items.map((it) => {
        const x = (it ?? {}) as Record<string, unknown>;
        return {
          ...x,
          id: text(x.id),
          status: text(x.status),
          moldCode: text(x.moldCode),
        };
      })
    : [];
  return {
    items,
    total: typeof r.total === 'number' ? r.total : items.length,
    page: typeof r.page === 'number' ? r.page : 1,
    pageSize: typeof r.pageSize === 'number' ? r.pageSize : 20,
  };
}

function normalizeTrialSummary(raw: unknown): MoldTrialSummary {
  const r = (raw ?? {}) as Partial<MoldTrialSummary>;
  const s = (r.summary ?? {}) as Partial<MoldTrialSummary['summary']>;
  return {
    summary: {
      molds: numOrZero(s.molds),
      byStatus: Array.isArray(s.byStatus)
        ? s.byStatus.map((it) => ({ status: text(it?.status), count: numOrZero(it?.count) }))
        : [],
      uses: numOrZero(s.uses),
      acceptances: numOrZero(s.acceptances),
      lifeEvents: numOrZero(s.lifeEvents),
      maintenances: numOrZero(s.maintenances),
    },
    note: text(r.note),
  };
}

export async function fetchMoldCustody(
  params: {
    page?: number;
    pageSize?: number;
    view?: MoldCustodyViewFilter;
    moldCode?: string;
    customerCode?: string;
    keyword?: string;
  } = {},
  fetcher: JsonFetcher = defaultFetcher,
  signal?: AbortSignal,
): Promise<MoldCustodyResponse> {
  const url = withQuery(MOLD_CUSTODY_ENDPOINT, {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 20,
    view: params.view && params.view !== 'all' ? params.view : undefined,
    moldCode: params.moldCode,
    customerCode: params.customerCode,
    keyword: params.keyword,
  });
  const raw = await readJson<unknown>(url, fetcher, signal);
  return normalizeCustody(raw);
}

export async function fetchToolingHandovers(
  fetcher: JsonFetcher = defaultFetcher,
  signal?: AbortSignal,
): Promise<HandoffListStub> {
  const raw = await readJson<unknown>(withQuery(TOOLING_HANDOVERS_ENDPOINT, { page: 1, pageSize: 50 }), fetcher, signal);
  return normalizeHandoffList(raw);
}

export async function fetchMoldHandoffList(
  fetcher: JsonFetcher = defaultFetcher,
  signal?: AbortSignal,
): Promise<HandoffListStub> {
  const raw = await readJson<unknown>(withQuery(MOLD_HANDOFF_LIST_ENDPOINT, { page: 1, pageSize: 50 }), fetcher, signal);
  return normalizeHandoffList(raw);
}

export async function fetchMoldTrialSummary(
  fetcher: JsonFetcher = defaultFetcher,
  signal?: AbortSignal,
): Promise<MoldTrialSummary> {
  const raw = await readJson<unknown>(MOLD_TRIAL_SUMMARY_ENDPOINT, fetcher, signal);
  return normalizeTrialSummary(raw);
}
