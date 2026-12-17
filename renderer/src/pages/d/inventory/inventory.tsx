// @ts-nocheck — 视觉稿移植（八十五节）
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';
import {useWorkbenchFacts} from '../shared/useWorkbenchFacts';

/**
 * D.page.inventory —— 材料入库台账
 *
 * 业务位置：库存链的**入库端**。收货（来料收货与检验准备）之后落地成入库单，
 * 入库单再喂给库存结存（库存总览）与领料出库（现场领料与材料出库）。
 *
 * 为什么不是"库存作业与领退"（原页面标题）：
 *   ① 规范化表 `inventory_balance` 只有 1 行、`inventory_txn` 8,483 条全是
 *      txn_kind='receipt' + status='draft'、business_date 全是迁移日 2026-12-03，
 *      明细表 `inventory_txn_line` 只有 1 行 —— 拿它做台账等于做假表。
 *   ② 老库真实的入库在 `clrkdml`（4,610 单）/ `clrkdnr`（9,808 行），出库在 clckdml/clckdnr，
 *      后者已由「现场领料与材料出库」承接，这里补上一直没人接的入库这一半。
 *
 * 数据质量（2026-12-04 实测，明显好于采购侧）：
 *   · 4,610 单 / 9,808 行 / 金额 1.9842 亿 / 192 个供应商 / 4 张退货
 *   · 行单价为 0 的 **0 行**（采购侧是 38.6%）
 *   · 单头 je 1.9840 亿、行 je 1.9844 亿、行「数量×单价」1.9848 亿，三者差 <0.04%
 *     —— 金额口径一致，直接用单头金额。
 *   · 日期是真实的 2024-09-02 ~ 2026-11-26，不是迁移日。
 */

// ---------------------------------------------------------------------------
// 类型
// ---------------------------------------------------------------------------

export type ReceiptView = 'all' | 'return' | 'multiple' | 'no-amount';

export interface ReceiptRow {
  id: string;
  receiptNo: string;
  inDate: string;
  supplierCode: string;
  supplierName: string;
  warehouse: string;
  handler: string;
  createdBy: string;
  statusRaw: string;
  docType: string;
  sourceRaw: string;
  isReturn: boolean;
  lineCount: number;
  qty: number;
  amount: number;
}

export interface ReceiptSummary {
  orders: number;
  lines: number;
  amountTotal: number;
  qtyTotal: number;
  suppliers: number;
  returnedOrders: number;
}

export interface ReceiptPage {
  items: ReceiptRow[];
  total: number;
  page: number;
  pageSize: number;
  summary: ReceiptSummary;
  filters: { view: string; keyword: string | null };
  note?: string;
}

export interface ReceiptLine {
  materialCode: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  pieceWeight: number;
}

export interface ReceiptDetail {
  receiptNo: string;
  inDate: string;
  supplierCode: string;
  warehouse: string;
  handler: string;
  headAmount: number;
  lineAmount: number;
  items: ReceiptLine[];
  total: number;
  note?: string;
}

export interface ReceiptApi {
  list(params: { page: number; pageSize: number; view: ReceiptView; keyword?: string }): Promise<ReceiptPage>;
  detail(receiptNo: string): Promise<ReceiptDetail>;
}

// ---------------------------------------------------------------------------
// 纯逻辑（可单测）
// ---------------------------------------------------------------------------

const n = (v: unknown): number => {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
};

export function normalizeRow(raw: Record<string, unknown>): ReceiptRow {
  return {
    id: String(raw.id ?? raw.receiptNo ?? ''),
    receiptNo: String(raw.receiptNo ?? ''),
    inDate: String(raw.inDate ?? '').slice(0, 10),
    supplierCode: String(raw.supplierCode ?? ''),
    supplierName: String(raw.supplierName ?? ''),
    warehouse: String(raw.warehouse ?? ''),
    handler: String(raw.handler ?? ''),
    createdBy: String(raw.createdBy ?? ''),
    statusRaw: String(raw.statusRaw ?? ''),
    docType: String(raw.docType ?? ''),
    sourceRaw: String(raw.sourceRaw ?? ''),
    isReturn: Boolean(raw.isReturn),
    lineCount: n(raw.lineCount),
    qty: n(raw.qty),
    amount: n(raw.amount),
  };
}

/** 大额缩写：1.98 亿 / 1,234.5 万；小金额按两位小数。列表里全是 8~9 位数会看不清量级 */
export function moneyText(v: number): string {
  if (!v) return '0.00';
  const abs = Math.abs(v);
  if (abs >= 1e8) return `${(v / 1e8).toFixed(2)} 亿`;
  if (abs >= 1e4) return `${(v / 1e4).toFixed(2)} 万`;
  return v.toFixed(2);
}

export function qtyText(v: number): string {
  const abs = Math.abs(v);
  if (abs >= 1e4) return `${(v / 1e4).toFixed(2)} 万`;
  return v.toFixed(2);
}

export function supplierLabel(row: Pick<ReceiptRow, 'supplierName' | 'supplierCode'>): string {
  if (row.supplierName) return row.supplierName;
  if (row.supplierCode) return row.supplierCode;
  return '（无供应商）';
}

/** 老库入库状态码只有 01，没有字典；不硬翻成"已入库" */
export function statusLabel(raw: string): string {
  if (!raw) return '—';
  return raw === '01' ? '01（已记账）' : raw;
}

export const VIEWS: Array<{ key: ReceiptView; label: string }> = [
  { key: 'all', label: '全部入库单' },
  { key: 'return', label: '退货单' },
  { key: 'multiple', label: '多行单' },
  { key: 'no-amount', label: '金额为 0' },
];

// ---------------------------------------------------------------------------
// repo
// ---------------------------------------------------------------------------

export function createHttpReceiptApi(baseUrl = ''): ReceiptApi {
  const root = baseUrl.replace(/\/$/, '');
  return {
    async list(params) {
      const qs = new URLSearchParams();
      qs.set('page', String(params.page));
      qs.set('pageSize', String(params.pageSize));
      qs.set('view', params.view);
      if (params.keyword) qs.set('keyword', params.keyword);
      const res = await fetch(`${root}/api/tnet/page/inventoryReceipts?${qs.toString()}`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = (await res.json()) as Record<string, unknown>;
      const items = Array.isArray(raw.items) ? (raw.items as Record<string, unknown>[]) : [];
      const sm = (raw.summary ?? {}) as Record<string, unknown>;
      return {
        items: items.map(normalizeRow),
        total: n(raw.total),
        page: n(raw.page) || params.page,
        pageSize: n(raw.pageSize) || params.pageSize,
        summary: {
          orders: n(sm.orders),
          lines: n(sm.lines),
          amountTotal: n(sm.amountTotal),
          qtyTotal: n(sm.qtyTotal),
          suppliers: n(sm.suppliers),
          returnedOrders: n(sm.returnedOrders),
        },
        filters: (raw.filters ?? { view: params.view, keyword: null }) as ReceiptPage['filters'],
        note: typeof raw.note === 'string' ? raw.note : undefined,
      };
    },
    async detail(receiptNo) {
      const res = await fetch(
        `${root}/api/tnet/page/inventoryReceipts/${encodeURIComponent(receiptNo)}/lines`,
        { headers: { Accept: 'application/json' } },
      );
      const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (!res.ok) throw new Error(String(body.message ?? `HTTP ${res.status}`));
      return body as unknown as ReceiptDetail;
    },
  };
}

// ---------------------------------------------------------------------------
// 组件
// ---------------------------------------------------------------------------

const PAGE_SIZE = 20;

export interface InventoryPageProps {
  api?: ReceiptApi;
}

export function InventoryPage(props: InventoryPageProps): React.ReactElement {
  // P10/F33：业务数字一律现算（workbench-facts），取不到显示「—」。
  const wfFacts = useWorkbenchFacts();
  const F = (k: string): string => { const v = wfFacts.facts?.[k]; return typeof v === 'number' ? v.toLocaleString('zh-CN') : '—'; };
  const L = (k: string): string => { const lk = wfFacts.facts?.legacyKinds; const v = lk && typeof lk === 'object' ? lk[k] : undefined; return typeof v === 'number' ? v.toLocaleString('zh-CN') : '—'; };

  const api = useMemo<ReceiptApi>(() => props.api ?? createHttpReceiptApi(''), [props.api]);

  const [view, setView] = useState<ReceiptView>('all');
  const [keyword, setKeyword] = useState('');
  const [applied, setApplied] = useState<{ view: ReceiptView; keyword: string }>({ view: 'all', keyword: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ReceiptPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [detail, setDetail] = useState<ReceiptDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState<string | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);

  const load = useCallback(
    async (targetPage: number, filter: { view: ReceiptView; keyword: string }): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.list({
          page: targetPage,
          pageSize: PAGE_SIZE,
          view: filter.view,
          keyword: filter.keyword || undefined,
        });
        setData(res);
      } catch (err) {
        setData(null);
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setLoading(false);
      }
    },
    [api],
  );

  useEffect(() => {
    void load(page, applied);
  }, [load, page, applied]);

  const submit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    setPage(1);
    setApplied({ view, keyword: keyword.trim() });
  };

  const pickView = (key: ReceiptView): void => {
    setView(key);
    setPage(1);
    setApplied({ view: key, keyword: applied.keyword });
  };

  const openDetail = async (receiptNo: string): Promise<void> => {
    setDetailLoading(receiptNo);
    setDetailError(null);
    try {
      setDetail(await api.detail(receiptNo));
    } catch (err) {
      setDetail(null);
      setDetailError(err instanceof Error ? err.message : String(err));
    } finally {
      setDetailLoading(null);
    }
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const sm = data?.summary;

  return (
    <div className="inventory-receipts">
      <ProtoPage
        eyebrow="WH-01 / 材料入库与暂收"
        title="材料入库台账"
        hint={
          <>
            库存链的入库端：谁送的、进了哪个仓、多少量多少钱。
            出库那一半在「现场领料与材料出库」，两页合起来才是完整收发。
          </>
        }
        tabs={[
          { label: '材料入库台账（本步骤）', path: '/stock/receipts', current: true },
          { label: '物料收发统计', path: '/stock/material-flow' },
          { label: '物料收发平衡', path: '/stock/flow-balance' },
          { label: '现场领料与材料出库', path: '/more/shop-material-pick' },
        ]}
        stepLabel={{ title: '库存链', note: '暂收 → 检验 → 入库上架 → 领用出库 → 盘点' }}
        steps={[
          { title: '收货暂收', owner: '仓库 / 收货', state: 'done' },
          { title: '检验待检', owner: '质量', state: 'done' },
          { title: '入库上架', owner: '仓库', state: 'current' },
          { title: '领用出库', owner: '车间 / 仓储' },
          { title: '盘点差异', owner: '仓储 / 财务' },
        ]}
      >

      <div className="status-line">
        <span>
          <i className="dot blue" />
          入库单 {sm?.orders ?? 0} 张 · 明细 {sm?.lines ?? 0} 行
        </span>
        <span>
          <i className="dot green" />
          入库金额 {moneyText(sm?.amountTotal ?? 0)}
        </span>
        <span>
          <i className="dot" />
          入库数量 {qtyText(sm?.qtyTotal ?? 0)}
        </span>
        <span>
          <i className="dot" />
          供应商 {sm?.suppliers ?? 0} 家
        </span>
        <span>
          <i className={(sm?.returnedOrders ?? 0) > 0 ? 'dot amber' : 'dot green'} />
          退货单 {sm?.returnedOrders ?? 0} 张
        </span>
      </div>

        <ProtoSection title="按入库单 / 供应商查询" bleed={false} meta="clrkdml / clrkdnr">
      <div className="toolbar">
        {VIEWS.map((v) => (
          <button
            key={v.key}
            type="button"
            className={applied.view === v.key ? 'primary' : undefined}
            onClick={() => pickView(v.key)}
          >
            {v.label}
            {v.key === 'return' && sm ? `（${sm.returnedOrders}）` : ''}
          </button>
        ))}
      </div>

      <form className="toolbar" onSubmit={submit}>
        <label htmlFor="rv-kw">查单</label>
        <input
          id="rv-kw"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="入库单号或供应商"
          autoComplete="off"
        />
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
        {applied.keyword && (
          <button
            type="button"
            className="ghost"
            onClick={() => {
              setKeyword('');
              setApplied({ view: applied.view, keyword: '' });
              setPage(1);
            }}
          >
            清除关键词
          </button>
        )}
      </form>
        </ProtoSection>

      {error && (
        <div className="notice" role="alert">
          读取失败：{error}
        </div>
      )}

      {data && (
        <ProtoSection
          title={`${VIEWS.find((v) => v.key === applied.view)?.label ?? '入库单'}${applied.keyword ? ` · 关键词「${applied.keyword}」` : ''}`}
          meta={data ? `${data.total} 张` : ''}
          lead={
            <>
              暂收是「我收到了」，不是「我认了」——点数、外观、检验之后才算入库上架。
              金额口径：单头 / 行金额差 &lt;0.04%，可比；状态只标现有数据原码 <code>01</code>，不猜成「已入库」。
              <br />
              <strong>「退货」一列恒为「—」不是缺数据</strong>：现有入库明细（<code>入库明细</code>）没有退货标志字段，
              入库来源（<code>入库来源</code>）1 万行里只有 <code>01</code> 一个值，即历史上没有退货入库单；
              本系统新录入的入库单才有退货标记，录入后会正常显示徽章。
            </>
          }
          aside={
            <>
              <small>下一步</small>
              <strong>看出库那一半</strong>
              <p>入库和出库两页合起来才是完整收发；净变动与结存看物料收发统计。</p>
              <a className="button" href="#/stock/material-flow">看物料收发统计</a>
            </>
          }
        >
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>入库单号</th>
                  <th>入库日</th>
                  <th>供应商</th>
                  <th>仓库</th>
                  <th>经手人</th>
                  <th className="number">行数</th>
                  <th className="number">数量</th>
                  <th className="number">金额</th>
                  <th>状态</th>
                  <th>退货</th>
                  <th>明细</th>
                </tr>
              </thead>
              <tbody>
                {data.items.length > 0 ? (
                  data.items.map((r) => (
                    <tr key={r.receiptNo}>
                      <td>{r.receiptNo}</td>
                      <td>{r.inDate || '—'}</td>
                      <td>{supplierLabel(r)}</td>
                      <td>{r.warehouse || '—'}</td>
                      <td>{r.handler || '—'}</td>
                      <td className="number">{r.lineCount}</td>
                      <td className="number">{qtyText(r.qty)}</td>
                      <td className="number">{moneyText(r.amount)}</td>
                      <td>{statusLabel(r.statusRaw)}</td>
                      <td>
                        {r.isReturn ? (
                          <span className="badge">
                            <i className="dot" />
                            退货
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => void openDetail(r.receiptNo)}
                          disabled={detailLoading === r.receiptNo}
                        >
                          {detailLoading === r.receiptNo ? '…' : '查看'}
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={11} className="subtle">
                      该筛选下没有入库单
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="pager" role="group" aria-label="入库单分页">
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
              共 {data.total} 张 · 每页 {PAGE_SIZE} 张
            </span>
          </div>
        </ProtoSection>
      )}

      {detailError && (
        <div className="notice" role="alert">
          明细读取失败：{detailError}
        </div>
      )}

      {detail && (
        <ProtoSection
          title={`入库单 ${detail.receiptNo} 明细`}
          bleed={false}
          meta={`${detail.total} 行`}
        >
          <div className="status-line">
            <span>
              <i className="dot" />
              入库 {detail.inDate || '—'} · 仓库 {detail.warehouse || '—'}
            </span>
            <span>
              <i className="dot" />
              经手人 {detail.handler || '—'}
            </span>
            <span>
              <i className="dot green" />
              金额 {moneyText(detail.headAmount)}
            </span>
            <span>
              <button type="button" className="ghost" onClick={() => setDetail(null)}>
                关闭明细
              </button>
            </span>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>物料代码</th>
                  <th className="number">数量</th>
                  <th className="number">单价</th>
                  <th className="number">金额</th>
                  <th className="number">单件重</th>
                </tr>
              </thead>
              <tbody>
                {detail.items.length > 0 ? (
                  detail.items.map((l) => (
                    <tr key={`${l.materialCode}-${l.amount}-${l.quantity}`}>
                      <td>{l.materialCode}</td>
                      <td className="number">{l.quantity.toFixed(2)}</td>
                      <td className="number">{l.unitPrice.toFixed(2)}</td>
                      <td className="number">{l.amount.toFixed(2)}</td>
                      <td className="number">{l.pieceWeight ? l.pieceWeight.toFixed(2) : '—'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="subtle">
                      这张单没有明细行
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {detail.note && <p className="subtle">{detail.note}</p>}
        </ProtoSection>
      )}

      <ProtoSection title="口径说明" bleed={false} meta="口径说明">
        <table className="wrap-cells">
          <thead>
            <tr>
              <th>为什么这么算</th>
              <th>实测依据</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>不用规范化表的库存流水</td>
              <td>
                库存余额只有 1 行；库存流水全部是「收货」一类，状态都是「草稿」、日期都是导入当天；
                流水明细只有 1 行。拿它做台账只能做出一张空表。
              </td>
            </tr>
            <tr>
              <td>金额用单头</td>
              <td>
                单头 je 1.9840 亿、行 je 1.9844 亿、行「数量×单价」1.9848 亿，三者差 &lt;0.04%，
                口径一致（这一点和采购单完全不同，采购侧行单价单位混乱不能加总）。
              </td>
            </tr>
            <tr>
              <td>状态不硬翻</td>
              <td>入库状态码只有 `01`，现有数据没有字典，标成「01（已记账）」而不是猜成"已入库"。</td>
            </tr>
            <tr>
              <td>与出库页的分工</td>
              <td>
                本页是 clrkdml/clrkdnr（入库单）；出库在 clckdml/clckdnr（出库单），
                已由「现场领料与材料出库」承接。两页合起来才是完整收发。
              </td>
            </tr>
          </tbody>
        </table>
        {data?.note && <p className="subtle">{data.note}</p>}
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default InventoryPage;
