import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

/**
 * D.page.hedgeClosing —— 铝价与平仓登记
 *
 * 2026-12-02 以老库为准改造（接线台账 §6.4）：
 *   老库 **futureDetails=0 / futureReport=0**，没有期货持仓与套保台账，
 *   "当日 legs[] / 合计盈亏"这种结构在老数据里不存在（原页面是设计稿想象）。
 *   服务端能给的是：铝价序列（cjAlPrice，30 天）、最新价、以及自建平仓单（kind hedgeClosing）。
 *   页面改为：铝价快照 + 价格序列 + 平仓登记，并显式说明"无历史持仓"，不假装有持仓台账。
 */

export interface HedgePricePoint {
  date: string;
  topPrice: number;
  downPrice: number;
}

export interface HedgeClosingRecord {
  id: string;
  closingNo: string;
  priceDate: string;
  price: number;
  qtyTon: number;
  amount: number;
  direction: string;
  note: string;
  at: string | null;
}

export interface HedgeSnapshot {
  prices: HedgePricePoint[];
  latest: HedgePricePoint | null;
  closings: HedgeClosingRecord[];
  noLegacyPosition: boolean;
  note: string;
}

export interface HedgeClosingFormInput {
  priceDate: string;
  price: number;
  qtyTon: number;
  direction: 'sell' | 'buy';
  note: string;
}

export interface HedgeClosingApi {
  fetchSnapshot(): Promise<HedgeSnapshot>;
  submitClosing(input: HedgeClosingFormInput): Promise<HedgeClosingRecord>;
}

export interface HedgeClosingPageProps {
  api: HedgeClosingApi;
}

export type PageErrorCode =
  | 'INVALID_TRADE_DATE'
  | 'INVALID_PRICE'
  | 'INVALID_QTY'
  | 'FETCH_FAILED'
  | 'SUBMIT_FAILED'
  | 'DUPLICATE_SUBMIT';

export interface PageError {
  code: PageErrorCode;
  message: string;
}

const TRADE_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function validateTradeDate(value: string): PageError | null {
  if (!TRADE_DATE_PATTERN.test(value)) {
    return { code: 'INVALID_TRADE_DATE', message: '交易日格式必须为 YYYY-MM-DD' };
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    return { code: 'INVALID_TRADE_DATE', message: '交易日不是合法日期' };
  }
  return null;
}

export function validateClosingForm(input: HedgeClosingFormInput): PageError | null {
  const dateError = validateTradeDate(input.priceDate);
  if (dateError) return dateError;
  if (!Number.isFinite(input.price) || input.price <= 0) {
    return { code: 'INVALID_PRICE', message: '价格必须大于 0' };
  }
  if (!Number.isFinite(input.qtyTon) || input.qtyTon <= 0) {
    return { code: 'INVALID_QTY', message: '吨数必须大于 0' };
  }
  return null;
}

function formatMoney(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—';
  return value.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** 路由注入的 api 缺少 fetchSnapshot 时的回退实现（模块级常量：引用稳定，避免 load 依赖变化引发死循环） */
const FALLBACK_API: HedgeClosingApi = createHttpHedgeClosingApi({ baseUrl: '' });

export function HedgeClosingPage(props: HedgeClosingPageProps): React.ReactElement {
  const api: HedgeClosingApi =
    typeof (props.api as { fetchSnapshot?: unknown } | undefined)?.fetchSnapshot === 'function'
      ? (props.api as HedgeClosingApi)
      : FALLBACK_API;
  const [snapshot, setSnapshot] = useState<HedgeSnapshot | null>(null);
  const [priceDate, setPriceDate] = useState<string>('');
  const [price, setPrice] = useState<string>('');
  const [qtyTon, setQtyTon] = useState<string>('');
  const [direction, setDirection] = useState<'sell' | 'buy'>('sell');
  const [note, setNote] = useState<string>('');
  const [error, setError] = useState<PageError | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submittedKeys, setSubmittedKeys] = useState<string[]>([]);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.fetchSnapshot();
      setSnapshot(data);
      if (data.latest) {
        // 默认带出最新行情，减少手工输入错误
        setPriceDate((prev) => (prev === '' ? data.latest!.date : prev));
        setPrice((prev) => (prev === '' ? String(data.latest!.topPrice) : prev));
      }
    } catch (err) {
      setError({ code: 'FETCH_FAILED', message: (err as Error).message || '加载失败' });
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = useCallback(async (): Promise<void> => {
    const input: HedgeClosingFormInput = {
      priceDate: priceDate.trim(),
      price: Number(price),
      qtyTon: Number(qtyTon),
      direction,
      note: note.trim(),
    };
    const invalid = validateClosingForm(input);
    if (invalid) {
      setError(invalid);
      return;
    }
    const key = `${input.priceDate}|${input.price}|${input.qtyTon}|${input.direction}`;
    if (submittedKeys.includes(key)) {
      setError({ code: 'DUPLICATE_SUBMIT', message: '相同平仓单已提交，请勿重复提交' });
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await api.submitClosing(input);
      setSubmittedKeys((prev) => [...prev, key]);
      setQtyTon('');
      setNote('');
      await load();
    } catch (err) {
      setError({ code: 'SUBMIT_FAILED', message: (err as Error).message || '提交失败' });
    } finally {
      setSubmitting(false);
    }
  }, [api, direction, load, note, price, priceDate, qtyTon, submittedKeys]);

  const prices = useMemo<HedgePricePoint[]>(() => snapshot?.prices ?? [], [snapshot]);
  const closings = useMemo<HedgeClosingRecord[]>(() => snapshot?.closings ?? [], [snapshot]);
  const latest = snapshot?.latest ?? null;

  return (
    <div className="page-hedge-closing" data-testid="page-hedge-closing">

      <ProtoPage
        eyebrow="FIN-09 / 价格敞口与套保"
        title="铝价与套保平仓"
        hint={
          <>
            这一页摆三件事：<strong>现价、成本基础、还有多少量没锁价</strong>。领导在这里决定要不要锁、锁多少、锁多久。
            老系统无期货持仓台账（<code>futureDetails</code> / <code>futureReport</code> 均 0 行），本页只给铝价行情与「自建」平仓登记。
          </>
        }
        tabs={[
          { label: '铝锭价格', path: '/finance/aluminium-price' },
          { label: '铝价与套保平仓（本步骤）', path: '/finance/hedge-closing', current: true },
          { label: '期间资金计划预览', path: '/finance/fund-plan-preview' },
          { label: '会计期间台账', path: '/finance/periods' },
        ]}
        stepLabel={{ title: '经营与关账', note: '铝价观察 → 敞口判断 → 锁价 → 资金计划 → 关账' }}
        steps={[
          { title: '现价观察', owner: '采购 / 经营', state: 'done' },
          { title: '采销对比', owner: '经营', state: 'done' },
          { title: '套保锁价', owner: '经营 / 财务', state: 'current' },
          { title: '资金计划', owner: '财务' },
          { title: '期间关账', owner: '财务' },
        ]}
      >
        <ProtoSection title="行情工具栏" bleed={false} meta="铝价行情 + 自建平仓">
        <div className="toolbar">
          <button type="button" data-testid="reload-btn" onClick={() => void load()} disabled={loading}>
            {loading ? '加载中…' : '刷新'}
          </button>
        </div>
        </ProtoSection>

      {snapshot?.noLegacyPosition ? (
        <div className="notice" data-testid="no-position-notice">
          老系统无期货持仓台账（futureDetails / futureReport 均为 0 行）：本页只提供铝价行情与「自建」平仓登记，
          不展示历史持仓盈亏。
        </div>
      ) : null}
      {snapshot?.note ? <p className="note-text" data-testid="snapshot-note">{snapshot.note}</p> : null}

      {error ? (
        <div className="error-banner" data-testid="error-banner" data-code={error.code}>
          [{error.code}] {error.message}
        </div>
      ) : null}

      <ProtoSection title="铝价概览" bleed={false}>
      <section className="summary" data-testid="summary">
        <span>最新行情日：{latest?.date ?? '—'}</span>
        <span>高价：{formatMoney(latest?.topPrice)}</span>
        <span>低价：{formatMoney(latest?.downPrice)}</span>
        <span>价差：{latest ? formatMoney(latest.topPrice - latest.downPrice) : '—'}</span>
        <span>行情样本：{prices.length} 天</span>
      </section>
      </ProtoSection>

      <ProtoSection
        title="平仓登记"
        bleed={false}
        meta="自建台账 · 不动老库"
        lead={<>套保不是投机：判断标准是「对冲已有订单」还是「赚价差」。敞口量要能追到具体未锁价订单，追不到就只是个数。</>}
      >
      <section className="closing-form" data-testid="closing-form">
        <label>
          价格日期
          <input
            data-testid="price-date-input"
            value={priceDate}
            onChange={(e) => setPriceDate(e.target.value)}
            placeholder="YYYY-MM-DD（必须在铝价表存在）"
          />
        </label>
        <label>
          价格
          <input data-testid="price-input" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="元/吨" />
        </label>
        <label>
          吨数
          <input data-testid="qty-input" value={qtyTon} onChange={(e) => setQtyTon(e.target.value)} placeholder="吨" />
        </label>
        <label>
          方向
          <select
            data-testid="direction-select"
            value={direction}
            onChange={(e) => setDirection(e.target.value as 'sell' | 'buy')}
          >
            <option value="sell">卖出平仓</option>
            <option value="buy">买入平仓</option>
          </select>
        </label>
        <label>
          备注
          <input data-testid="note-input" value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <button type="button" data-testid="submit-btn" onClick={() => void handleSubmit()} disabled={submitting}>
          {submitting ? '提交中…' : '提交平仓单'}
        </button>
      </section>
      </ProtoSection>

      <ProtoSection title="平仓记录（自建）" bleed={false} meta="自建台账">
      <section className="closings" data-testid="closings-section">
        <table className="closings-table" data-testid="closings-table">
          <thead>
            <tr>
              <th>平仓单号</th>
              <th>价格日</th>
              <th>价格</th>
              <th>吨数</th>
              <th>金额</th>
              <th>方向</th>
              <th>备注</th>
            </tr>
          </thead>
          <tbody>
            {closings.length === 0 ? (
              <tr>
                <td colSpan={7} data-testid="empty-row">暂无平仓记录</td>
              </tr>
            ) : (
              closings.map((c) => (
                <tr key={c.id} data-testid={`closing-row-${c.id}`}>
                  <td>{c.closingNo}</td>
                  <td>{c.priceDate}</td>
                  <td>{formatMoney(c.price)}</td>
                  <td>{c.qtyTon}</td>
                  <td>{formatMoney(c.amount)}</td>
                  <td>{c.direction}</td>
                  <td>{c.note || '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
      </ProtoSection>

      <ProtoSection
        title="铝价序列"
        meta="采购端与销售端价差决定敞口是否危险"
        lead={<>采购端和销售端的价差，决定敞口是不是真的危险；本页只给行情与登记，不判断该不该锁。</>}
        aside={
          <>
            <small>下一步</small>
            <strong>把敞口追到订单</strong>
            <p>「锁多少、锁多久」要看未锁价订单；这里只有行情，决策依据要到订单侧按单核对。</p>
            <a className="button" href="#/order/outcome">看订单交付</a>
          </>
        }
      >
      <section className="prices" data-testid="prices-section">
        <table className="prices-table" data-testid="prices-table">
          <thead>
            <tr>
              <th>日期</th>
              <th>高价</th>
              <th>低价</th>
            </tr>
          </thead>
          <tbody>
            {prices.length === 0 ? (
              <tr>
                <td colSpan={3} data-testid="prices-empty">暂无行情</td>
              </tr>
            ) : (
              prices.map((p) => (
                <tr key={p.date} data-testid={`price-row-${p.date}`}>
                  <td>{p.date}</td>
                  <td>{formatMoney(p.topPrice)}</td>
                  <td>{formatMoney(p.downPrice)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default HedgeClosingPage;

// ── 真服务接线（GET page/hedgeClosing + POST page/hedgeClosing/submit）──────────
export interface HttpHedgeClosingApiOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

export function createHttpHedgeClosingApi(
  options: HttpHedgeClosingApiOptions,
): HedgeClosingApi {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl.replace(/\/+$/, '');

  async function call(path: string, init?: RequestInit): Promise<unknown> {
    let res: Response;
    try { res = await fetchImpl(`${baseUrl}${path}`, init); }
    catch (err) { throw new Error(`网络请求失败：${err instanceof Error ? err.message : String(err)}`); }
    let body: unknown;
    try { body = await res.json(); } catch { throw new Error('响应不是合法 JSON'); }
    const o = (body ?? {}) as Record<string, unknown>;
    if (typeof o.code === 'number') {
      if (o.code !== 0) throw new Error(String(o.message ?? `业务错误码 ${o.code}`));
      return o.data;
    }
    if (!res.ok) throw new Error(String(o.message ?? `服务端错误：HTTP ${res.status}`));
    return body;
  }

  const toClosing = (r: Record<string, unknown>): HedgeClosingRecord => ({
    id: String(r.id ?? r.closingNo ?? ''),
    closingNo: String(r.closingNo ?? r.id ?? ''),
    priceDate: String(r.priceDate ?? ''),
    price: typeof r.price === 'number' ? r.price : Number(r.price ?? 0),
    qtyTon: typeof r.qtyTon === 'number' ? r.qtyTon : Number(r.qtyTon ?? 0),
    amount: typeof r.amount === 'number' ? r.amount : Number(r.amount ?? 0),
    direction: String(r.direction ?? 'sell'),
    note: String(r.note ?? ''),
    at: r.at == null ? null : String(r.at),
  });

  return {
    async fetchSnapshot(): Promise<HedgeSnapshot> {
      const data = await call('/api/tnet/page/hedgeClosing') as Record<string, unknown>;
      const prices = Array.isArray(data.prices) ? data.prices as Array<Record<string, unknown>> : [];
      const closings = Array.isArray(data.closings) ? data.closings as Array<Record<string, unknown>> : [];
      const latestRaw = data.latest as Record<string, unknown> | null | undefined;
      return {
        prices: prices.map((p) => ({
          date: String(p.date ?? ''),
          topPrice: typeof p.topPrice === 'number' ? p.topPrice : Number(p.topPrice ?? 0),
          downPrice: typeof p.downPrice === 'number' ? p.downPrice : Number(p.downPrice ?? 0),
        })),
        latest: latestRaw
          ? {
              date: String(latestRaw.date ?? ''),
              topPrice: Number(latestRaw.topPrice ?? 0),
              downPrice: Number(latestRaw.downPrice ?? 0),
            }
          : null,
        closings: closings.map(toClosing),
        noLegacyPosition: Boolean(data._noLegacyPosition),
        note: String(data.note ?? ''),
      };
    },
    async submitClosing(input: HedgeClosingFormInput): Promise<HedgeClosingRecord> {
      const invalid = validateClosingForm(input);
      if (invalid) throw new Error(invalid.message);
      const data = await call('/api/tnet/page/hedgeClosing/submit', {
        method: 'POST', headers: { 'content-type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          priceDate: input.priceDate,
          price: input.price,
          qtyTon: input.qtyTon,
          direction: input.direction,
          note: input.note,
        }),
      }) as Record<string, unknown>;
      return toClosing({ ...data, note: data.note ?? input.note });
    },
  };
}
