import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * 模具外发加工台账（mold-custody）
 *
 * 这页原来叫「模具保管交接」，按"谁交给谁"建模，但老库 `modelInOut` 没有交接人字段 ——
 * 只有 `khdm`（外协单位）和 `jsr`（接收人代码）。核实后改定为**外发加工台账**：
 * 哪付模具、发给哪家外协、为什么发、花了多少、什么时候回来。
 *
 * 数据事实（2026-12-04 实测 169 行 / 138 付模具 / 4 家外协）：
 *   · 「客户设变」类 **80 条、32,450 元**，占条数 47%、金额 57% ——
 *     这是可以归集去向客户收取的改模成本，是本页最值钱的一条结论。
 *   · 「质量返修」类 10 条、4,370 元（尺寸不良/下模不良/工头断裂/模具磨损）。
 *   · 2 付模具发出后至今未回厂（2026-01-20 与 2026-06-23 发出）。
 *   · `inorout` 169 行全是 1、值域无字典 —— 不能用来判"出/入"，原实现把全部标成 OUT。
 *
 * 分类规则（按文本归，不是字典结论）：原因含「客户」→ 客户设变；
 * 含 不良/断裂/磨损/维修/返修 → 质量返修；其余 → 其他变更。
 */

export interface MoldOutRow {
  id: string;
  docNo: string;
  moldCode: string;
  /** 型材代码（老库字段名叫 mjdm，但值就是 wlmz.wlxh，57/57 命中） */
  moldModel: string;
  profileName: string;
  customerCode: string;
  customerName: string;
  supplierCode: string;
  supplierName: string;
  reason: string;
  category: 'customer' | 'quality' | 'other';
  sentAt: string;
  finishedAt: string;
  isOpen: boolean;
  amount: number;
  receiver: string;
  maker: string;
  source: string;
}

export interface MoldOutSummary {
  total: number;
  molds: number;
  parties: number;
  amountTotal: number;
  customerCount: number;
  customerAmount: number;
  qualityCount: number;
  qualityAmount: number;
  openCount: number;
  /** 费用缺值行数（P10/F33：口径说明现算用） */
  noAmount: number;
  /** 能归集到客户的记录数（型材↔客户 100% 可回查） */
  attributed: number;
  unattributed: number;
  linkedCustomers: number;
  dateRange: string;
}

export interface CustomerStat {
  code: string;
  name: string;
  count: number;
  amount: number;
  /** 客户设变条数/金额：这笔钱的起因在客户侧 */
  customerCount: number;
  customerAmount: number;
  /** 涉及型材数（去重） */
  profiles: number;
}

export interface ReasonStat {
  reason: string;
  count: number;
  amount: number;
  category: string;
}

export interface MoldOutResponse {
  items: MoldOutRow[];
  total: number;
  page: number;
  pageSize: number;
  summary: MoldOutSummary;
  reasonStats: ReasonStat[];
  supplierStats: Array<{ code: string; name: string; count: number; amount: number }>;
  /** 按客户归集（客户设变的钱归到客户头上） */
  customerStats?: CustomerStat[];
  customerOptions?: Array<{ code: string; name: string }>;
  newHandoffs: number;
  filters?: { view?: string; moldCode?: string | null; customerCode?: string | null; keyword?: string | null };
  note?: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export interface HttpClientLike {
  get<T>(path: string, query?: Record<string, string | number>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export const ENDPOINT = '/api/tnet/mold-custody';

export const ErrorCodes = {
  NETWORK: 'E_NETWORK',
} as const;

// P10/F33：note 数字改为 viewNote(summary) 现算（原誊 2026-12-04 快照 169）。
export const VIEWS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'all', label: '全部外发' },
  { id: 'customer', label: '客户设变' },
  { id: 'quality', label: '质量返修' },
  { id: 'open', label: '未回厂' },
];

export function viewNote(id: string, summary: MoldOutSummary | null): string {
  const n = (v: number | undefined | null): string =>
    typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';
  switch (id) {
    case 'all':
      return `${n(summary?.total)} 条模具外发记录，按发出日期倒序`;
    case 'customer':
      return '原因含「客户」：设变、改模、截面变更、开口加大等';
    case 'quality':
      return '原因含 不良/断裂/磨损/维修/返修';
    case 'open':
      return `没有完成日期的模具：发出去还没回来（当前 ${n(summary?.openCount)} 条）`;
    default:
      return '';
  }
}

export const CATEGORY_LABEL: Record<MoldOutRow['category'], string> = {
  customer: '客户设变',
  quality: '质量返修',
  other: '其他变更',
};

/** 在外天数：未回厂的模具从发出日算到今天。 */
/** 已回厂的在外天数 = 回厂日 − 发出日；缺一头就返回 null（不编）。 */
export function daysSpent(row: MoldOutRow): number | null {
  if (!row.sentAt || !row.finishedAt) return null;
  const from = Date.parse(`${row.sentAt}T00:00:00`);
  const to = Date.parse(`${row.finishedAt}T00:00:00`);
  if (Number.isNaN(from) || Number.isNaN(to)) return null;
  return Math.max(0, Math.round((to - from) / 86400000));
}

export function daysOut(row: MoldOutRow, today = localToday()): number {
  if (!row.sentAt) return 0;
  const from = new Date(`${row.sentAt}T00:00:00`);
  const to = new Date(`${today}T00:00:00`);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return 0;
  return Math.max(0, Math.floor((to.getTime() - from.getTime()) / 86400000));
}

/**
 * 本地日期。不能用 toISOString().slice(0,10)：那是 UTC，
 * 东八区早上 8 点前会算成昨天，导致"在外天数"多一天。
 */
export function localToday(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** 未回厂超过 90 天要提示：模具长期在外，资产与管理都有风险。 */
export function isLongOverdue(row: MoldOutRow, today = localToday()): boolean {
  return row.isOpen && daysOut(row, today) > 90;
}

export function createDefaultHttp(baseUrl = ''): HttpClientLike {
  const join = (path: string, query?: Record<string, string | number>): string => {
    const entries = query ? Object.entries(query).filter(([, v]) => v !== undefined && v !== '') : [];
    const qs = entries.length
      ? `?${entries.map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&')}`
      : '';
    return `${baseUrl.replace(/\/$/, '')}${path}${qs}`;
  };
  return {
    async get<T>(path: string, query?: Record<string, string | number>): Promise<T> {
      const res = await fetch(join(path, query), { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    },
    async post<T>(path: string, body: unknown): Promise<T> {
      const res = await fetch(join(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    },
  };
}

function normalizeError(err: unknown): ApiErrorShape {
  if (err && typeof err === 'object') {
    const m = err as { code?: unknown; message?: unknown };
    if (typeof m.code === 'string' && typeof m.message === 'string') {
      return { code: m.code, message: m.message };
    }
    if (typeof m.message === 'string') return { code: ErrorCodes.NETWORK, message: m.message };
  }
  return { code: ErrorCodes.NETWORK, message: '网络请求失败，请稍后重试' };
}

const PAGE_SIZE = 20;

export interface MoldCustodyPageProps {
  http?: HttpClientLike;
}

export function MoldCustodyPage(props: MoldCustodyPageProps): React.ReactElement {
  const http = useMemo<HttpClientLike>(() => props.http ?? createDefaultHttp(''), [props.http]);

  const [rows, setRows] = useState<MoldOutRow[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [summary, setSummary] = useState<MoldOutSummary | null>(null);
  const [reasonStats, setReasonStats] = useState<ReasonStat[]>([]);
  const [supplierStats, setSupplierStats] = useState<Array<{ code: string; name: string; count: number; amount: number }>>([]);
  const [customerStats, setCustomerStats] = useState<CustomerStat[]>([]);
  const [customerOptions, setCustomerOptions] = useState<Array<{ code: string; name: string }>>([]);
  const [note, setNote] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [view, setView] = useState<string>('all');
  const [moldCode, setMoldCode] = useState<string>('');
  const [customerCode, setCustomerCode] = useState<string>('');
  const [keyword, setKeyword] = useState<string>('');
  const [applied, setApplied] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);

  const load = useCallback(
    async (p: number, v: string, mold: string, cust: string, kw: string): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const res = await http.get<MoldOutResponse>(ENDPOINT, {
          page: p,
          pageSize: PAGE_SIZE,
          view: v,
          ...(mold ? { moldCode: mold } : {}),
          ...(cust ? { customerCode: cust } : {}),
          ...(kw ? { keyword: kw } : {}),
        });
        setRows(res.items ?? []);
        setTotal(res.total ?? 0);
        setSummary(res.summary ?? null);
        setReasonStats(res.reasonStats ?? []);
        setSupplierStats(res.supplierStats ?? []);
        setCustomerStats(res.customerStats ?? []);
        setCustomerOptions(res.customerOptions ?? []);
        setNote(res.note ?? '');
      } catch (err) {
        setError(normalizeError(err));
        setRows([]);
        setTotal(0);
      } finally {
        setLoading(false);
      }
    },
    [http],
  );

  useEffect(() => {
    void load(page, view, moldCode, customerCode, applied);
  }, [load, page, view, moldCode, customerCode, applied]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const activeView = VIEWS.find((v) => v.id === view) ?? VIEWS[0];
  const customerShare =
    summary && summary.amountTotal > 0 ? summary.customerAmount / summary.amountTotal : 0;
  const longOpen = rows.filter((r) => isLongOverdue(r)).length;

  return (
    <div data-testid="mold-custody-page">
      <ProtoPage
        eyebrow="MD-02 / 模具外发加工与交接"
        title="模具外发加工台账"
        hint={
          <>
            改模、设变、返修发给外协的记录：{summary?.total ?? 0} 条 / {summary?.molds ?? 0} 付模具 /{' '}
            {summary?.parties ?? 0} 家外协，费用合计 {summary?.amountTotal?.toFixed(0) ?? 0} 元。
            交接两侧都要留痕——模具丢了、磕了，全发生在「以为在对方手上」那段时间。
          </>
        }
        tabs={[
          { label: '外发加工（本步骤）', path: '/more/mold-out', current: true },
          { label: '模具台账', path: '/more/tooling' },
          { label: '模具寿命', path: '/more/mold-life' },
          { label: '处置台账', path: '/more/mold-records' },
        ]}
        stepLabel={{ title: '模具链', note: '建档 → 试模 → 上机 → 外发/维修 → 复验 → 退役' }}
        steps={[
          { title: '建档定资格', owner: '模具岗 / 工程', state: 'done' },
          { title: '试模验收', owner: '质量', state: 'done' },
          { title: '上机累计', owner: '车间', state: 'done' },
          { title: '外发 / 维修', owner: '模具岗 → 外协', state: 'current' },
          { title: '复验退役', owner: '质量 / 模具岗' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '外发记录', value: summary?.total ?? 0 },
              { label: '涉及模具', value: `${summary?.molds ?? 0} 付` },
              {
                label: '客户设变',
                value: `${summary?.customerCount ?? 0} 条 / ${summary?.customerAmount?.toFixed(0) ?? 0} 元`,
                tone: 'amber',
              },
              {
                label: '质量返修',
                value: `${summary?.qualityCount ?? 0} 条 / ${summary?.qualityAmount?.toFixed(0) ?? 0} 元`,
              },
              { label: '未回厂', value: `${summary?.openCount ?? 0} 付`, tone: 'amber' },
            ]}
          />
        }
      >

      {customerShare >= 0.4 && (
        <div className="notice">
          <strong>{Math.round(customerShare * 100)}% 的外发费用来自「客户设变」</strong>
          （{summary?.customerCount} 条 / {summary?.customerAmount?.toFixed(0)} 元）。
          改模是客户改设计引起的，这笔钱应当归集到客户头上 —— 是否收费、怎么计价是商务决策，
          但成本必须能按客户拉出来，否则永远是我们自己吃。按客户归集见下方「按客户归集」，
          共 {summary?.linkedCustomers ?? 0} 家客户、{summary?.attributed ?? 0} 条记录可归集。
        </div>
      )}

      <form
        className="toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setApplied(keyword.trim());
        }}
      >
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            className={v.id === view ? undefined : 'ghost'}
            aria-pressed={v.id === view}
            onClick={() => {
              setView(v.id);
              setPage(1);
            }}
          >
            {v.label}
          </button>
        ))}
        <label htmlFor="mc-cust">客户</label>
        <select
          id="mc-cust"
          value={customerCode}
          onChange={(e) => {
            setCustomerCode(e.target.value);
            setPage(1);
          }}
        >
          <option value="">全部客户</option>
          {customerOptions.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name || c.code}（{c.code}）
            </option>
          ))}
        </select>
        <label htmlFor="mc-mold">模具</label>
        <input
          id="mc-mold"
          value={moldCode}
          onChange={(e) => {
            setMoldCode(e.target.value.trim());
            setPage(1);
          }}
          placeholder="精确模具编号"
          autoComplete="off"
        />
        <label htmlFor="mc-kw">搜索</label>
        <input
          id="mc-kw"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="模具 / 外协 / 原因 / 单号"
          autoComplete="off"
        />
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
        {(applied || moldCode || customerCode || view !== 'all') && (
          <button
            type="button"
            className="ghost"
            onClick={() => {
              setKeyword('');
              setApplied('');
              setMoldCode('');
              setCustomerCode('');
              setView('all');
              setPage(1);
            }}
          >
            清除
          </button>
        )}
      </form>

      {error && (
        <div className="notice" role="alert" data-testid="error">
          [{error.code}] {error.message}
        </div>
      )}

      <ProtoSection title="原因分布" bleed={false} lead="按发修原因分组，看哪些原因最费钱。原因分类是按文本规则归的，不是字典结论——明细里保留原始原因文字，可自行复核。">
        <div className="table-scroll">
          <table data-testid="reason-table" data-no-pager>
            <thead>
              <tr>
                <th>发修原因</th>
                <th>归类</th>
                <th className="number">次数</th>
                <th className="number">费用合计</th>
              </tr>
            </thead>
            <tbody>
              {reasonStats.length > 0 ? (
                reasonStats.map((r) => (
                  <tr key={r.reason}>
                    <td>{r.reason}</td>
                    <td>{CATEGORY_LABEL[r.category as MoldOutRow['category']] ?? r.category}</td>
                    <td className="number">{r.count}</td>
                    <td className="number">{r.amount.toFixed(0)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="subtle">
                    {loading ? '正在读取…' : '没有原因数据'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </ProtoSection>

      <ProtoSection title="外协分布" bleed={false} lead="按外协单位看外发次数与费用。谁接得多、谁花得多，一是定价依据，二是交期风险的来源。">
        <div className="table-scroll">
          <table data-testid="supplier-table" data-no-pager>
            <thead>
              <tr>
                <th>外协单位</th>
                <th>代码</th>
                <th className="number">外发次数</th>
                <th className="number">费用合计</th>
              </tr>
            </thead>
            <tbody>
              {supplierStats.map((s) => (
                <tr key={s.code}>
                  <td>{s.name || s.code}</td>
                  <td>{s.code}</td>
                  <td className="number">{s.count}</td>
                  <td className="number">{s.amount.toFixed(0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ProtoSection>

      <ProtoSection
        title="按客户归集"
        bleed={false}
        lead={
          <>
            模具号关联到型材（<code>模具代码</code> → <code>型材</code>，{summary?.attributed ?? '—'}/{summary?.total ?? '—'} 条全部命中），
            型材带客户（<code>型材</code>）——所以每笔外发费用都能算到客户头上。
            「客户设变」两列是真正该找客户谈的钱。
          </>
        }
      >
        <div className="table-scroll">
          <table data-testid="customer-table" data-no-pager>
            <thead>
              <tr>
                <th>客户</th>
                <th>代码</th>
                <th className="number">型材数</th>
                <th className="number">外发次数</th>
                <th className="number">费用合计</th>
                <th className="number">其中客户设变</th>
                <th className="number">设变金额</th>
              </tr>
            </thead>
            <tbody>
              {customerStats.length > 0 ? (
                customerStats.map((c) => (
                  <tr key={c.code}>
                    <td>
                      {c.code === '(未归集)' ? (
                        <span className="subtle">{c.name}</span>
                      ) : (
                        c.name || c.code
                      )}
                    </td>
                    <td>{c.code}</td>
                    <td className="number">{c.profiles}</td>
                    <td className="number">{c.count}</td>
                    <td className="number">{c.amount.toFixed(0)}</td>
                    <td className="number">{c.customerCount}</td>
                    <td className="number">
                      {c.customerAmount > 0 ? <strong>{c.customerAmount.toFixed(0)}</strong> : '—'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="subtle">
                    {loading ? '正在读取…' : '没有客户归集数据'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="subtle">
          共 {summary?.linkedCustomers ?? 0} 家客户；能归集 {summary?.attributed ?? 0} 条、
          不能归集 {summary?.unattributed ?? 0} 条（型材号在型材表里查不到才会落到「未归集」）。
        </p>
      </ProtoSection>

      <ProtoSection
        title={`外发清单 · ${activeView.label}`}
        meta={`共 ${total} 条`}
        lead={
          <>
            {viewNote(activeView.id, summary)}
            {longOpen > 0 && (
              <>
                {' '}本页有 <strong>{longOpen} 付</strong>模具发出超过 90 天仍未回厂，见「未回厂」视图。
              </>
            )}
          </>
        }
      >
        <div className="table-scroll">
          <table data-testid="mold-out-table">
            <thead>
              <tr>
                <th>单号</th>
                <th>模具</th>
                <th>型材 / 客户</th>
                <th>外协单位</th>
                <th>发修原因</th>
                <th>归类</th>
                <th>发出</th>
                <th>完成</th>
                <th className="number">在外天数</th>
                <th className="number">费用</th>
                <th>接收人</th>
              </tr>
            </thead>
            <tbody>
              {rows.length > 0 ? (
                rows.map((r) => (
                  <tr key={r.id} data-testid={`mold-out-row-${r.id}`}>
                    <td>{r.docNo || '—'}</td>
                    <td>{r.moldCode}</td>
                    <td>
                      {r.profileName || r.moldModel || '—'}
                      {r.customerName ? (
                        <span className="subtle"> · {r.customerName}</span>
                      ) : null}
                    </td>
                    <td>{r.supplierName || r.supplierCode || '—'}</td>
                    <td>{r.reason}</td>
                    <td>{CATEGORY_LABEL[r.category]}</td>
                    <td>{r.sentAt || '—'}</td>
                    <td>{r.finishedAt || <span className="subtle">未回</span>}</td>
                    <td className="number">
                      {isLongOverdue(r) ? (
                        <strong>{daysOut(r)} 天（超 90 天）</strong>
                      ) : r.isOpen ? (
                        `${daysOut(r)} 天`
                      ) : daysSpent(r) !== null ? (
                        <span className="subtle">{daysSpent(r)} 天（已回）</span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="number">{r.amount > 0 ? r.amount.toFixed(0) : '—'}</td>
                    <td>{r.receiver || '—'}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={11} className="subtle">
                    {loading ? '正在读取…' : '没有匹配的记录'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pager" role="group" aria-label="外发记录分页">
          <button type="button" className="pager-step" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            上一页
          </button>
          <span className="pager-page">
            第 {page} / {totalPages} 页
          </span>
          <button
            type="button"
            className="pager-step"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            下一页
          </button>
          <span className="pager-meta">
            共 {total} 条 · 每页 {PAGE_SIZE} 条
          </span>
        </div>
      </ProtoSection>

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <dl className="kv">
          <dt>原来为什么叫「保管交接」</dt>
          <dd>
            原设计按"谁交给谁"建模，但现有数据 <code>模具出入库</code> <strong>没有交接人字段</strong>，
            只有 <code>客户编码</code>（外协单位）和 <code>结算人</code>（接收人代码）。所以"交接双方"做不出来，
            真实语义是"发出外协加工"。
          </dd>
          <dt>不判「出/入」</dt>
          <dd>
            <code>出入库标志</code> 全部行同为 1，现有数据没有值域字典。原实现据此把全部记录标成 OUT，
            等于没有信息。现在改用 <code>完工日期</code>（完成日期）是否有值来判断是否回厂 ——
            当前未回厂 {summary?.openCount ?? '—'} 付（见「未回厂」视图）。
          </dd>
          <dt>原因分类是按文本归的</dt>
          <dd>
            含「客户」→ 客户设变；含 不良/断裂/磨损/维修/返修 → 质量返修；其余 → 其他变更。
            这是文本规则不是字典结论，明细里保留了原始原因文字，可自行复核。
          </dd>
          <dt>客户设变费用占比（现算）</dt>
          <dd>
            客户设变 {summary?.customerCount ?? '—'} 条、{summary?.customerAmount?.toFixed(0) ?? '—'} 元，
            占全部外发费用（{summary?.amountTotal?.toFixed(0) ?? '—'}）的
            {summary && summary.amountTotal > 0 ? `${Math.round((summary.customerAmount / summary.amountTotal) * 100)}%` : '—'}。
            这笔钱的起因在客户侧，成本应能按客户归集。归集路径已经打通：
            <code>模具出入库</code> 就是型材代码，去重型材号<strong>全部命中</strong> <code>型材</code>，
            型材行上带 <code>客户编码</code>（客户），所以外发记录 100% 落到 {summary?.linkedCustomers ?? '—'} 家客户头上 ——
            见「按客户归集」。是否向客户收费、怎么计价是商务决策，但账要能拉得出来。
          </dd>
          <dt>「模具」和「型材」不是一回事</dt>
          <dd>
            现有数据 <code>模具出入库</code> 有 <code>模具编号</code>（车间模具号，数量见汇总）和
            <code>模具代码</code>（型材代码，数量见汇总）两个字段。一付型材可能配多套模具，
            所以「付数」按 <code>模具编号</code> 数、「归客户」按 <code>模具代码</code> 走。
            <code>模具代码</code> 名字像"模具代码"，实际值形如 <code>XD-01-0365</code>，是型材编号。
          </dd>
          <dt>费用缺值行（现算）</dt>
          <dd>
            外发记录中有 {summary?.noAmount ?? '—'} 条没有填费用（多为客户设变里"不收钱"或内部调机）。这些显示「—」，
            不计入合计，也不当作 0 元成本。
          </dd>
        </dl>
        {note && <p className="subtle">{note}</p>}
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default MoldCustodyPage;
