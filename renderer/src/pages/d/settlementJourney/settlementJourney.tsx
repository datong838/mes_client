import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.settlementJourney — 销售结算与收款跟进
 *
 * 2026-12-05 重写（清单第十九节）：
 *  - 原页面按「合同 / 应收 / 已收 / 状态 / 到期日」建模，调用 `/tnet/settlement/journey`
 *    与 `/{id}/receipts`（两个路径后端都不存在）；真实接口是
 *    `GET page/settlementJourney` + `POST page/settlementJourney/{settlementNo}/follow-up`，
 *    字段是「结算单 / 客户编码 / 结算日期 / 结算金额 / 已开票 / 未开票 / 开票日期」。
 *  - 写操作不是「登记收款金额」，而是**跟进记录**（备注 + 承诺回款日 + 渠道）——
 *    按钮从「登记收款」改为「记录跟进」，不再假装能在这里入账。
 *  - 后端列表只支持 `keyword`（结算单号 / 客户编码）与 `khdm`，没有 status 过滤，
 *    原来的状态下拉已移除，避免「选了没反应」。
 */

// ---------------------------------------------------------------------------
// 类型
// ---------------------------------------------------------------------------

export interface FollowUpRecord {
  note: string;
  promisedDate?: string | null;
  channel?: string;
  at?: string;
  by?: string;
}

/**
 * 2026-12-05：真实形状是 `{status, records:[{at,by,note,channel,promisedDate}], version}`
 * ——跟进是**一串记录**，不是单条。页面只展示「最近一次」，但保留 records 便于以后做时间线。
 */
export interface SettlementFollowUp extends FollowUpRecord {
  status?: string;
  records?: FollowUpRecord[];
}

export interface SettlementRow {
  id: string;
  settlementNo: string;
  customerCode: string;
  settledOn: string;
  totalAmount: number;
  totalQtyKg: number;
  invoicedAmount: number;
  uninvoicedAmount: number;
  currency: string;
  payDate: string;
  sourceType: string;
  lineCount: number;
  sourceBills: string[];
  followUp: SettlementFollowUp | null;
}

export interface SettlementListResponse {
  items: SettlementRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SettlementQuery {
  keyword?: string;
  customerCode?: string;
  page: number;
  pageSize: number;
}

export interface FollowUpInput {
  note: string;
  promisedDate?: string;
  channel?: 'phone' | 'visit' | 'wechat' | 'mail';
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class SettlementApiError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'SettlementApiError';
    this.code = code;
  }
}

export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

// ---------------------------------------------------------------------------
// repo
// ---------------------------------------------------------------------------

const LIST_PATH = '/api/tnet/page/settlementJourney';
const FOLLOW_UP_PATH = (settlementNo: string): string =>
  `/api/tnet/page/settlementJourney/${encodeURIComponent(settlementNo)}/follow-up`;

function num(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

/** 把 `{records:[…]}` 或单条跟进统一成「最近一次」 */
export function normalizeFollowUp(raw: unknown): SettlementFollowUp | null {
  if (!raw) return null;
  const o = (raw ?? {}) as Record<string, unknown>;
  const list = Array.isArray(o.records) ? (o.records as Record<string, unknown>[]) : [];
  const last = list.length > 0 ? list[list.length - 1] : o;
  const note = String((last as Record<string, unknown>).note ?? '');
  if (!note && list.length === 0 && typeof o.status !== 'string') return null;
  return {
    status: typeof o.status === 'string' ? o.status : undefined,
    note,
    promisedDate: ((last as Record<string, unknown>).promisedDate as string | null) ?? null,
    channel: String((last as Record<string, unknown>).channel ?? ''),
    at: String((last as Record<string, unknown>).at ?? ''),
    by: String((last as Record<string, unknown>).by ?? ''),
    records: list.map((r) => ({
      note: String(r.note ?? ''),
      promisedDate: (r.promisedDate as string | null) ?? null,
      channel: String(r.channel ?? ''),
      at: String(r.at ?? ''),
      by: String(r.by ?? ''),
    })),
  };
}

export function normalizeSettlementRow(raw: unknown, idx = 0): SettlementRow {
  const r = (raw ?? {}) as Record<string, unknown>;
  const followUpRaw = (r.followUp ?? null) as Record<string, unknown> | null;
  return {
    id: String(r.id ?? r.settlementNo ?? `row-${idx}`),
    settlementNo: String(r.settlementNo ?? ''),
    customerCode: String(r.customerCode ?? ''),
    settledOn: String(r.settledOn ?? ''),
    totalAmount: num(r.totalAmount),
    totalQtyKg: num(r.totalQtyKg),
    invoicedAmount: num(r.invoicedAmount),
    uninvoicedAmount: num(r.uninvoicedAmount),
    currency: String(r.currency ?? '人民币'),
    payDate: String(r.payDate ?? ''),
    sourceType: String(r.sourceType ?? ''),
    lineCount: num(r.lineCount),
    sourceBills: Array.isArray(r.sourceBills) ? (r.sourceBills as unknown[]).map(String) : [],
    followUp: normalizeFollowUp(followUpRaw),
  };
}

export function normalizeListResponse(raw: unknown): SettlementListResponse {
  const o = (raw ?? {}) as Record<string, unknown>;
  const items = Array.isArray(o.items)
    ? (o.items as unknown[]).map((x, i) => normalizeSettlementRow(x, i))
    : [];
  return {
    items,
    total: num(o.total) || items.length,
    page: num(o.page) || 1,
    pageSize: num(o.pageSize) || items.length,
  };
}

export interface SettlementJourneyApi {
  listSettlements(query: SettlementQuery): Promise<SettlementListResponse>;
  followUp(settlementNo: string, input: FollowUpInput): Promise<SettlementFollowUp>;
}

export function createSettlementJourneyApi(http: HttpClient): SettlementJourneyApi {
  return {
    async listSettlements(query: SettlementQuery): Promise<SettlementListResponse> {
      const raw = await http.get<unknown>(LIST_PATH, {
        keyword: query.keyword,
        ...(query.customerCode ? { khdm: query.customerCode } : {}),
        page: query.page,
        pageSize: query.pageSize,
      });
      return normalizeListResponse(raw);
    },
    async followUp(settlementNo: string, input: FollowUpInput): Promise<SettlementFollowUp> {
      const raw = await http.post<unknown>(FOLLOW_UP_PATH(settlementNo), {
        note: input.note,
        promisedDate: input.promisedDate ?? null,
        channel: input.channel ?? 'phone',
      });
      // 后端返回 `{settlementNo, records:[…]}`，用同一归一取「最近一次」
      const normalized = normalizeFollowUp(raw);
      return (
        normalized ?? {
          note: input.note,
          promisedDate: input.promisedDate ?? null,
          channel: input.channel ?? 'phone',
        }
      );
    },
  };
}

// ---------------------------------------------------------------------------
// 校验与辅助
// ---------------------------------------------------------------------------

export const MIN_NOTE_LENGTH = 4;
export const MAX_NOTE_LENGTH = 200;

export function validateQuery(
  query: SettlementQuery,
): { ok: true; value: SettlementQuery } | { ok: false; error: ApiErrorShape } {
  if (!Number.isInteger(query.page) || query.page < 1) {
    return { ok: false, error: { code: 'INVALID_PAGE', message: 'page 必须是大于 0 的整数' } };
  }
  if (!Number.isInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200) {
    return { ok: false, error: { code: 'INVALID_PAGE_SIZE', message: 'pageSize 必须是 1..200 的整数' } };
  }
  return { ok: true, value: query };
}

export function validateFollowUp(input: FollowUpInput): { ok: true } | { ok: false; error: ApiErrorShape } {
  const note = (input.note ?? '').trim();
  if (note.length < MIN_NOTE_LENGTH) {
    return { ok: false, error: { code: 'INVALID_NOTE', message: `跟进备注至少 ${MIN_NOTE_LENGTH} 个字` } };
  }
  if (note.length > MAX_NOTE_LENGTH) {
    return { ok: false, error: { code: 'INVALID_NOTE', message: `跟进备注最多 ${MAX_NOTE_LENGTH} 个字` } };
  }
  if (input.promisedDate && !/^\d{4}-\d{2}-\d{2}$/.test(input.promisedDate)) {
    return { ok: false, error: { code: 'INVALID_DATE', message: '承诺回款日应为 YYYY-MM-DD' } };
  }
  return { ok: true };
}

/** 幂等键：同一结算单 + 同一备注视为同一次跟进 */
export function buildIdempotencyKey(settlementNo: string, note: string): string {
  return `settle-follow:${settlementNo}:${note.trim()}`;
}

export function formatMoney(amount: number, currency = 'CNY'): string {
  const n = Number.isFinite(amount) ? amount : 0;
  return `${n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
}

/** 待收口径：后端只有「未开票金额」（老库无收款流水），如实取该字段 */
export function remainingAmount(row: SettlementRow): number {
  return row.uninvoicedAmount;
}

export function invoiceProgress(row: SettlementRow): number {
  if (row.totalAmount <= 0) return 0;
  return Math.min(1, row.invoicedAmount / row.totalAmount);
}

// ---------------------------------------------------------------------------
// 页面
// ---------------------------------------------------------------------------

export interface SettlementJourneyProps {
  http: HttpClient;
  initialQuery?: Partial<SettlementQuery>;
}

const EMPTY_QUERY: SettlementQuery = { page: 1, pageSize: 20 };

export function SettlementJourney({ http, initialQuery }: SettlementJourneyProps): JSX.Element {
  const api = useMemo(() => createSettlementJourneyApi(http), [http]);
  const [query, setQuery] = useState<SettlementQuery>({ ...EMPTY_QUERY, ...initialQuery });
  const [searchInput, setSearchInput] = useState<string>(initialQuery?.keyword ?? '');
  const [rows, setRows] = useState<SettlementRow[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);
  const [activeId, setActiveId] = useState<string>('');
  const [noteInput, setNoteInput] = useState<string>('');
  const [promisedDate, setPromisedDate] = useState<string>('');
  const [notice, setNotice] = useState<string>('');
  const [submittedKeys, setSubmittedKeys] = useState<Record<string, true>>({});

  const load = useCallback(
    async (q: SettlementQuery): Promise<void> => {
      const v = validateQuery(q);
      if (!v.ok) {
        setError(v.error);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const res = await api.listSettlements(q);
        setRows(res.items);
        setTotal(res.total);
      } catch (err) {
        setError({ code: 'NETWORK_ERROR', message: err instanceof Error ? err.message : '加载结算数据失败' });
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  useEffect(() => {
    void load(query);
  }, [load, query]);

  const summary = useMemo(() => {
    const uninvoiced = rows.reduce((s, r) => s + r.uninvoicedAmount, 0);
    const withFollowUp = rows.filter((r) => r.followUp !== null).length;
    return { uninvoiced, withFollowUp };
  }, [rows]);

  const onSearch = useCallback((keyword: string): void => {
    setQuery((q) => ({ ...q, keyword: keyword.trim() || undefined, page: 1 }));
  }, []);

  const onFollowUp = useCallback(
    async (row: SettlementRow): Promise<void> => {
      const input: FollowUpInput = {
        note: noteInput,
        promisedDate: promisedDate || undefined,
        channel: 'phone',
      };
      const v = validateFollowUp(input);
      if (!v.ok) {
        setError(v.error);
        return;
      }
      const key = buildIdempotencyKey(row.settlementNo, input.note);
      if (submittedKeys[key]) {
        setError({ code: 'DUPLICATE_SUBMIT', message: '这条跟进已提交，请勿重复记录' });
        return;
      }
      setError(null);
      setNotice('');
      try {
        const saved = await api.followUp(row.settlementNo, input);
        setSubmittedKeys((prev) => ({ ...prev, [key]: true }));
        setRows((prev) =>
          prev.map((r) => (r.settlementNo === row.settlementNo ? { ...r, followUp: saved } : r)),
        );
        setNoteInput('');
        setPromisedDate('');
        setActiveId('');
        setNotice(`结算单 ${row.settlementNo} 跟进已记录`);
      } catch (err) {
        setError({ code: 'FOLLOW_UP_FAILED', message: err instanceof Error ? err.message : '记录跟进失败' });
      }
    },
    [api, noteInput, promisedDate, submittedKeys],
  );

  const totalPages = Math.max(1, Math.ceil(total / query.pageSize));
  const activeRow = rows.find((r) => r.id === activeId) ?? null;

  return (
    <div className="settlement-journey" data-testid="settlement-journey">
      <ProtoPage
        eyebrow="FN-03 / 销售结算与收款跟进"
        title="销售结算与收款跟进"
        hint={
          <>
            结算单来自销售结算主表：<strong>已开票 / 未开票</strong>是老库真实字段，
            没有「已收款」这一列——所以这里跟的是<strong>开票与回款承诺</strong>，不是银行流水。
            跟进只记「谁承诺了什么」，不会改动结算金额。
          </>
        }
        tabs={[
          { label: '结算与跟进（本步骤）', path: '/finance/settlement-journey', current: true },
          { label: '结算来源', path: '/page/settlement-source' },
          { label: '开票记录', path: '/finance/invoicing' },
          { label: '锁价平仓', path: '/finance/hedge-closing' },
        ]}
        stepLabel={{ title: '结算链', note: '发货 → 结算 → 开票 → 回款 → 关账' }}
        steps={[
          { title: '发货', owner: '仓库', state: 'done' },
          { title: '结算', owner: '财务', state: 'done' },
          { title: '开票', owner: '财务', state: 'current' },
          { title: '回款', owner: '财务 / 销售' },
          { title: '关账', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '结算单', value: `${total} 张` },
              { label: '本页未开票', value: formatMoney(summary.uninvoiced, '人民币'), tone: 'amber' },
              { label: '本页已跟进', value: `${summary.withFollowUp} 张` },
            ]}
          />
        }
      >
        <ProtoSection
          title="结算清单"
          meta={`共 ${total} 张`}
          lead="按结算单号或客户编码搜。开票进度 = 已开票 ÷ 结算金额；「承诺回款日」是跟进时客户给的日期，不是系统账期。"
        >
          <div className="toolbar">
            <input
              aria-label="搜索结算单或客户"
              placeholder="搜索结算单号 / 客户编码"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onSearch(searchInput);
              }}
            />
            <button type="button" onClick={() => onSearch(searchInput)} disabled={loading}>
              {loading ? '查询中…' : '查询'}
            </button>
            <button type="button" onClick={() => void load(query)} disabled={loading}>
              刷新
            </button>
          </div>

          {error ? (
            <div className="notice" role="alert" data-testid="error">
              <span>
                [{error.code}] {error.message}
              </span>
            </div>
          ) : null}

          {notice ? (
            <div className="notice" data-testid="notice">
              <span>{notice}</span>
            </div>
          ) : null}

          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>结算单号</th>
                  <th>客户</th>
                  <th>结算日期</th>
                  <th>结算金额</th>
                  <th>已开票</th>
                  <th>未开票</th>
                  <th>开票日期</th>
                  <th>最近跟进</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && !loading ? (
                  <tr>
                    <td colSpan={9} className="empty">
                      没有匹配的结算单
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={row.id} data-testid={`row-${row.id}`}>
                      <td>{row.settlementNo || '来源缺失'}</td>
                      <td>{row.customerCode || '来源缺失'}</td>
                      <td>{row.settledOn || '来源缺失'}</td>
                      <td>{formatMoney(row.totalAmount, row.currency)}</td>
                      <td>{formatMoney(row.invoicedAmount, row.currency)}</td>
                      <td>{formatMoney(row.uninvoicedAmount, row.currency)}</td>
                      <td>{row.payDate || '来源缺失'}</td>
                      <td>
                        {row.followUp
                          ? `${row.followUp.note.slice(0, 14)}${row.followUp.note.length > 14 ? '…' : ''}${
                              row.followUp.promisedDate ? ` · 承诺 ${row.followUp.promisedDate}` : ''
                            }`
                          : '—'}
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveId(row.id);
                            setNotice('');
                          }}
                        >
                          选择
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <footer className="pager">
            <span>共 {total} 张</span>
            <button
              type="button"
              disabled={query.page <= 1 || loading}
              onClick={() => setQuery((q) => ({ ...q, page: q.page - 1 }))}
            >
              上一页
            </button>
            <span>
              第 {query.page} / {totalPages} 页
            </span>
            <button
              type="button"
              disabled={query.page >= totalPages || loading}
              onClick={() => setQuery((q) => ({ ...q, page: q.page + 1 }))}
            >
              下一页
            </button>
          </footer>
        </ProtoSection>

        <ProtoSection
          title="记录跟进"
          meta={activeRow ? `结算单 ${activeRow.settlementNo}` : '先从上方选一张结算单'}
          lead="备注写清客户怎么说（如「承诺 12/20 前付 50%」）；承诺回款日填客户给的口子，不填也能记录。"
        >
          <div className="toolbar">
            <input
              aria-label="跟进备注"
              placeholder={`跟进备注（至少 ${MIN_NOTE_LENGTH} 个字）`}
              value={noteInput}
              maxLength={MAX_NOTE_LENGTH}
              onChange={(e) => setNoteInput(e.target.value)}
            />
            <input
              aria-label="承诺回款日"
              type="date"
              value={promisedDate}
              onChange={(e) => setPromisedDate(e.target.value)}
            />
            <button
              type="button"
              data-testid="follow-up-submit"
              disabled={!activeRow}
              onClick={() => {
                if (activeRow) void onFollowUp(activeRow);
              }}
            >
              提交跟进
            </button>
          </div>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default SettlementJourney;
