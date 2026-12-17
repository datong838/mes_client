import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * T-D-receiving
 * API: D.page.receiving (module TNET, domain page)
 *
 * 收货 / 实收 / 计价 页面。
 * 数据通过 T-D2-api-client 的类型化 HTTP 客户端接真 API（不 mock）。
 * 页面挂载在 T-D1-shell 提供的 renderer 中，路由由 T-F1-workbench-home 注册。
 */

// ---------------------------------------------------------------------------
// 类型定义（与后端 TNET 域 D.page.receiving 接口对齐）
// ---------------------------------------------------------------------------

export interface ReceivingLine {
  lineId: string;
  sku: string;
  skuName: string;
  /** 采购/应收数量 */
  expectedQty: number;
  /** 实收数量 */
  receivedQty: number;
  /** 单价（分） */
  unitPriceCents: number;
  /** 计价金额（分）= receivedQty * unitPriceCents */
  amountCents: number;
}

export interface ReceivingOrder {
  orderId: string;
  orderNo: string;
  supplier: string;
  status: 'draft' | 'receiving' | 'received' | 'closed';
  lines: ReceivingLine[];
  updatedAt: string;
}

export interface ReceivingListResponse {
  items: ReceivingOrder[];
  total: number;
}

export interface ReceivingSubmitPayload {
  orderId: string;
  lines: Array<{ lineId: string; receivedQty: number }>;
  /** 幂等键，重复提交同一 key 后端返回同一结果 */
  idempotencyKey: string;
}

export interface ReceivingSubmitResponse {
  orderId: string;
  status: ReceivingOrder['status'];
  totalAmountCents: number;
  idempotencyKey: string;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现） */
export interface ApiClient {
  get<T>(path: string, query?: Record<string, string | number>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ReceivingErrorCode = {
  INVALID_ORDER_ID: 'E_INVALID_ORDER_ID',
  INVALID_QTY: 'E_INVALID_QTY',
  INVALID_PRICE: 'E_INVALID_PRICE',
  EMPTY_LINES: 'E_EMPTY_LINES',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  API_FAILED: 'E_API_FAILED',
} as const;

export type ReceivingErrorCodeType =
  (typeof ReceivingErrorCode)[keyof typeof ReceivingErrorCode];

export class ReceivingError extends Error {
  readonly code: ReceivingErrorCodeType;
  constructor(code: ReceivingErrorCodeType, message: string) {
    super(message);
    this.name = 'ReceivingError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// 纯业务逻辑（service 层，可单测）
// ---------------------------------------------------------------------------

export function computeLineAmountCents(receivedQty: number, unitPriceCents: number): number {
  if (!Number.isFinite(receivedQty) || receivedQty < 0) {
    throw new ReceivingError(ReceivingErrorCode.INVALID_QTY, `实收数量非法: ${receivedQty}`);
  }
  if (!Number.isInteger(unitPriceCents) || unitPriceCents < 0) {
    throw new ReceivingError(ReceivingErrorCode.INVALID_PRICE, `单价非法: ${unitPriceCents}`);
  }
  return Math.round(receivedQty * unitPriceCents);
}

export function computeOrderTotalCents(order: ReceivingOrder): number {
  return order.lines.reduce(
    (sum, line) => sum + computeLineAmountCents(line.receivedQty, line.unitPriceCents),
    0,
  );
}

export function validateSubmitPayload(payload: ReceivingSubmitPayload): void {
  if (!payload.orderId || payload.orderId.trim().length === 0) {
    throw new ReceivingError(ReceivingErrorCode.INVALID_ORDER_ID, '订单号不能为空');
  }
  if (!Array.isArray(payload.lines) || payload.lines.length === 0) {
    throw new ReceivingError(ReceivingErrorCode.EMPTY_LINES, '至少需要一行收货明细');
  }
  for (const line of payload.lines) {
    if (!line.lineId || line.lineId.trim().length === 0) {
      throw new ReceivingError(ReceivingErrorCode.INVALID_ORDER_ID, '明细行 ID 不能为空');
    }
    if (!Number.isFinite(line.receivedQty) || line.receivedQty < 0) {
      throw new ReceivingError(ReceivingErrorCode.INVALID_QTY, `实收数量非法: ${line.receivedQty}`);
    }
  }
  if (!payload.idempotencyKey || payload.idempotencyKey.trim().length === 0) {
    throw new ReceivingError(ReceivingErrorCode.DUPLICATE_SUBMIT, '缺少幂等键');
  }
}

/** 生成幂等键（同一订单 + 明细内容稳定） */
export function buildIdempotencyKey(orderId: string, lines: Array<{ lineId: string; receivedQty: number }>): string {
  const normalized = lines
    .map((l) => `${l.lineId}:${l.receivedQty}`)
    .sort()
    .join('|');
  return `${orderId}#${normalized}`;
}

// ---------------------------------------------------------------------------
// repo 层：数据访问（接真 API）
// ---------------------------------------------------------------------------

export const RECEIVING_API_BASE = '/api/tnet/d/page/receiving';

export class ReceivingRepo {
  constructor(private readonly client: ApiClient) {}

  async list(keyword?: string): Promise<ReceivingListResponse> {
    const query: Record<string, string | number> = {};
    if (keyword && keyword.trim().length > 0) query.keyword = keyword.trim();
    try {
      // 列表就在基路径上（/list 子路由不存在，之前因此拿到别的返回体、lines 为 undefined 而崩）
      return await this.client.get<ReceivingListResponse>(RECEIVING_API_BASE, query);
    } catch (err) {
      throw new ReceivingError(ReceivingErrorCode.API_FAILED, `加载收货单失败: ${(err as Error).message}`);
    }
  }

  async submit(payload: ReceivingSubmitPayload): Promise<ReceivingSubmitResponse> {
    validateSubmitPayload(payload);
    try {
      return await this.client.post<ReceivingSubmitResponse>(`${RECEIVING_API_BASE}/receive`, payload);
    } catch (err) {
      throw new ReceivingError(ReceivingErrorCode.API_FAILED, `提交收货失败: ${(err as Error).message}`);
    }
  }
}

// ---------------------------------------------------------------------------
// 展示辅助
// ---------------------------------------------------------------------------

export function formatCents(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const yuan = Math.floor(abs / 100);
  const fen = abs % 100;
  return `${sign}¥${yuan}.${fen.toString().padStart(2, '0')}`;
}

// ---------------------------------------------------------------------------
// React 页面组件
// ---------------------------------------------------------------------------

export interface ReceivingPageProps {
  client: ApiClient;
}

type TabKey = 'receiving' | 'actual' | 'pricing';

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'receiving', label: '收货' },
  { key: 'actual', label: '实收' },
  { key: 'pricing', label: '计价' },
];

export function ReceivingPage({ client }: ReceivingPageProps): React.ReactElement {
  const repo = useMemo(() => new ReceivingRepo(client), [client]);
  const [tab, setTab] = useState<TabKey>('receiving');
  const [keyword, setKeyword] = useState('');
  const [orders, setOrders] = useState<ReceivingOrder[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draftQty, setDraftQty] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await repo.list(keyword);
      setOrders(res.items);
      if (res.items.length > 0 && !selectedId) {
        setSelectedId(res.items[0].orderId);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [repo, keyword, selectedId]);

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repo]);

  const selected = useMemo(
    () => orders.find((o) => o.orderId === selectedId) ?? null,
    [orders, selectedId],
  );

  const effectiveQty = useCallback(
    (line: ReceivingLine): number => {
      const v = draftQty[line.lineId];
      return typeof v === 'number' && Number.isFinite(v) ? v : line.receivedQty;
    },
    [draftQty],
  );

  const totalCents = useMemo(() => {
    if (!selected) return 0;
    return (selected.lines ?? []).reduce(
      (sum, line) => sum + computeLineAmountCents(effectiveQty(line), line.unitPriceCents),
      0,
    );
  }, [selected, effectiveQty]);

  const onQtyChange = (lineId: string, raw: string): void => {
    const n = Number(raw);
    setDraftQty((prev) => ({ ...prev, [lineId]: Number.isFinite(n) ? n : 0 }));
  };

  const onSubmit = async (): Promise<void> => {
    if (!selected) return;
    setError(null);
    setNotice(null);
    const lines = (selected.lines ?? []).map((l) => ({ lineId: l.lineId, receivedQty: effectiveQty(l) }));
    const payload: ReceivingSubmitPayload = {
      orderId: selected.orderId,
      lines,
      idempotencyKey: buildIdempotencyKey(selected.orderId, lines),
    };
    try {
      const res = await repo.submit(payload);
      setNotice(`提交成功：${res.orderId} 状态 ${res.status}，合计 ${formatCents(res.totalAmountCents)}`);
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="receiving-page" data-testid="receiving-page">
      <ProtoPage
        eyebrow="WH-02 / 收货管理"
        title="收货管理"
        hint={
          <>
            <strong>暂收是「我收到了」，不是「我认了」。</strong> 货到了先点数、看外观、等检验；选错采购单会让后面检验、入库、结算全串。
            三种视图切换：收货（录入实收）/ 实收（只看数量）/ 计价（看金额）。
          </>
        }
        tabs={[
          { label: '收货管理（本步骤）', path: '/page/receiving', current: true },
          { label: '来料收货与检验', path: '/page/warehouse-receiving' },
          { label: '库位主数据', path: '/page/location-master' },
          { label: '材料入库台账', path: '/stock/receipts' },
        ]}
        steps={[
          { title: '到货暂收', owner: '收货岗', state: 'current' },
          { title: '检验判定', owner: '质检' },
          { title: '上架入库', owner: '仓库' },
          { title: '领用出库', owner: '仓库' },
          { title: '发货出库', owner: '仓库' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '收货单', value: `${orders.length} 张` },
              { label: '当前视图', value: TABS.find((t) => t.key === tab)?.label ?? '—' },
              {
                label: '本单合计',
                value: selected ? formatCents(totalCents) : '未选单',
                tone: selected ? 'green' : 'plain',
              },
            ]}
          />
        }
      >
        <div className="toolbar">
          <input
            aria-label="搜索收货单"
            placeholder="订单号 / 供应商"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <button onClick={() => void load()} disabled={loading}>
            {loading ? '加载中…' : '查询'}
          </button>
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              aria-pressed={tab === t.key}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>

      {error ? (
        <div className="notice" role="alert">
          <span>{error}</span>
        </div>
      ) : null}
      {notice ? <div className="notice"><span>{notice}</span></div> : null}

        <ProtoSection
          title={selected ? `收货明细 · ${selected.orderNo}` : '收货明细'}
          meta={selected ? selected.supplier : '请先选单'}
          lead="应收是采购单承诺的量，实收是这一车实际点到的量。两者不等就是到货差异，要在差异页定性，不能在这里凑数。"
          aside={
            <div className="receiving-list">
              <h3>收货单</h3>
              {orders.length === 0 && !loading ? <p>暂无收货单</p> : null}
              <ul>
                {orders.map((o) => (
                  <li
                    key={o.orderId}
                    className={o.orderId === selectedId ? 'selected' : ''}
                    onClick={() => setSelectedId(o.orderId)}
                  >
                    <strong>{o.orderNo}</strong>
                    <span>{o.supplier}</span>
                    <em>{statusLabel(o.status)}</em>
                  </li>
                ))}
              </ul>
            </div>
          }
        >
          {selected ? (
            <>
              <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>名称</th>
                    <th>应收</th>
                    <th>实收</th>
                    <th>单价</th>
                    <th>金额</th>
                  </tr>
                </thead>
                <tbody>
                  {(selected.lines ?? []).map((line) => {
                    const qty = effectiveQty(line);
                    const amount = computeLineAmountCents(qty, line.unitPriceCents);
                    return (
                      <tr key={line.lineId}>
                        <td>{line.sku}</td>
                        <td>{line.skuName || '来源缺失'}</td>
                        <td>{line.expectedQty}</td>
                        <td>
                          {tab === 'receiving' || tab === 'actual' ? (
                            <input
                              aria-label={`实收-${line.sku}`}
                              type="number"
                              min={0}
                              value={qty}
                              onChange={(e) => onQtyChange(line.lineId, e.target.value)}
                            />
                          ) : (
                            qty
                          )}
                        </td>
                        <td>{formatCents(line.unitPriceCents)}</td>
                        <td>{formatCents(amount)}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={5}>合计</td>
                    <td data-testid="receiving-total">{formatCents(totalCents)}</td>
                  </tr>
                </tfoot>
              </table>
              </div>
              <button className="receiving-submit" onClick={() => void onSubmit()}>
                提交收货
              </button>
            </>
          ) : (
            <p>请在右侧选择收货单</p>
          )}
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>实收按点到的数填，不按应收倒填。</strong> 倒填等于把短收藏起来，到货差异页就再也发现不了。少一车就是少一车，先记下再定性。
          </p>
          <p>
            <strong>暂收不等于入库可用。</strong> 收货只是「收到了」，检验合格后才转可用库存。把暂收当可用，会提前把料派给工单，最后等检验结果时停工待料。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default ReceivingPage;
