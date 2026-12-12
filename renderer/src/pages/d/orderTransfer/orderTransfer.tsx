import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.orderTransfer —— 订单转移（单号变更 / 预订单关联）痕迹页
 *
 * 2026-12-04 按后端真实能力重写（原页面按「调拨单」建模：调出仓 / 调入仓 / 申请人 / 明细，
 * 后端从来没有这四样，导致表格七列里五列恒空白，用户看到的是 4 行空壳）。
 *
 * 后端口径（page-aggregates.page.ts:504）：
 *   老系统没有独立「订单转移」表。本页取 khddml 上两个真实痕迹字段：
 *     · lastEditKhddbhDate  ≠ ''  → 客户单号被改过（改单，不是仓间搬货）
 *     · relationAdvanceWfddbh ≠ '' → 关联了预订单（这才算「已转」）
 *   筛选只支持 keyword（wl 单号 / 客户单号）；没有状态筛选，所以本页不放状态下拉。
 */

export type OrderTransferState = 'TRANSFERRED' | 'NOT_TRANSFERRED';

export interface OrderTransferRow {
  /** 我方订单号（khddml.wfddbh） */
  orderNo: string;
  /** 客户单号（khddml.khddbh），被改过时 lastEditKhddbhDate 有值 */
  customerOrderNo: string;
  customerCode: string;
  /** 关联预订单号（khddml.relationAdvanceWfddbh），非空即「已转」 */
  relatedAdvanceOrderNo: string;
  transferred: boolean;
  lastEditedAt: string;
}

export interface OrderTransferPageResult {
  items: OrderTransferRow[];
  total: number;
  page: number;
  pageSize: number;
  /** 后端给的口径说明，原样展示，避免前端自己编 */
  note?: string;
}

export interface OrderTransferQuery {
  keyword?: string;
  /** 前端侧过滤：后端只支持 keyword，转移状态用当前页过滤 */
  transferState?: OrderTransferState | '';
  page: number;
  pageSize: number;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class OrderTransferApiError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'OrderTransferApiError';
    this.code = code;
  }
}

export interface HttpClientLike {
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
}

export const ORDER_TRANSFER_API_PATH = '/api/tnet/page/orderTransfer';

export function validateQuery(input: unknown): OrderTransferQuery {
  if (typeof input !== 'object' || input === null) {
    throw new OrderTransferApiError('E_INVALID_PARAM', '查询参数必须为对象');
  }
  const raw = input as Record<string, unknown>;
  const page = raw.page === undefined ? 1 : Number(raw.page);
  const pageSize = raw.pageSize === undefined ? 20 : Number(raw.pageSize);
  if (!Number.isInteger(page) || page < 1) {
    throw new OrderTransferApiError('E_INVALID_PARAM', 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new OrderTransferApiError('E_INVALID_PARAM', 'pageSize 必须为 1..200 的整数');
  }
  const keyword = typeof raw.keyword === 'string' ? raw.keyword.trim() : '';
  const stateRaw = typeof raw.transferState === 'string' ? raw.transferState.trim() : '';
  const allowed: OrderTransferState[] = ['TRANSFERRED', 'NOT_TRANSFERRED'];
  if (stateRaw !== '' && !allowed.includes(stateRaw as OrderTransferState)) {
    throw new OrderTransferApiError('E_INVALID_PARAM', `transferState 非法: ${stateRaw}`);
  }
  return {
    keyword,
    transferState: stateRaw === '' ? '' : (stateRaw as OrderTransferState),
    page,
    pageSize,
  };
}

export function normalizePageResult(input: unknown): OrderTransferPageResult {
  if (typeof input !== 'object' || input === null) {
    throw new OrderTransferApiError('E_BAD_RESPONSE', '接口返回非对象');
  }
  const raw = input as Record<string, unknown>;
  const itemsRaw = Array.isArray(raw.items) ? raw.items : [];
  const items: OrderTransferRow[] = itemsRaw.map((it, idx) => {
    if (typeof it !== 'object' || it === null) {
      throw new OrderTransferApiError('E_BAD_RESPONSE', `items[${idx}] 非对象`);
    }
    const o = it as Record<string, unknown>;
    const related = String(o.relatedAdvanceOrderNo ?? '');
    return {
      orderNo: String(o.orderNo ?? ''),
      customerOrderNo: String(o.customerOrderNo ?? ''),
      customerCode: String(o.customerCode ?? ''),
      relatedAdvanceOrderNo: related,
      // 后端给 transferred 就用它，没给则按「有没有关联预订单」判
      transferred: o.transferred === undefined ? related !== '' : o.transferred === true,
      lastEditedAt: String(o.lastEditedAt ?? ''),
    };
  });
  return {
    items,
    total: Number(raw.total ?? items.length),
    page: Number(raw.page ?? 1),
    pageSize: Number(raw.pageSize ?? items.length),
    note: typeof raw.note === 'string' ? raw.note : undefined,
  };
}

export async function fetchOrderTransferPage(
  client: HttpClientLike,
  query: OrderTransferQuery,
): Promise<OrderTransferPageResult> {
  const validated = validateQuery(query);
  const params: Record<string, string | number | undefined> = {
    page: validated.page,
    pageSize: validated.pageSize,
  };
  if (validated.keyword) params.keyword = validated.keyword;
  // 后端没有状态筛选参数，transferState 只在页面内过滤，不发请求
  const data = await client.get<unknown>(ORDER_TRANSFER_API_PATH, params);
  return normalizePageResult(data);
}

export interface OrderTransferPageProps {
  client: HttpClientLike;
}

const STATE_LABEL: Record<OrderTransferState, string> = {
  TRANSFERRED: '已关联预订单',
  NOT_TRANSFERRED: '仅改过单号',
};

export function OrderTransferPage(props: OrderTransferPageProps): React.ReactElement {
  const { client } = props;
  const [keyword, setKeyword] = useState<string>('');
  const [transferState, setTransferState] = useState<OrderTransferState | ''>('');
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(20);
  const [data, setData] = useState<OrderTransferPageResult | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchOrderTransferPage(client, { keyword, page, pageSize });
      setData(result);
    } catch (e) {
      if (e instanceof OrderTransferApiError) {
        setError({ code: e.code, message: e.message });
      } else {
        setError({ code: 'E_NETWORK', message: e instanceof Error ? e.message : '未知错误' });
      }
    } finally {
      setLoading(false);
    }
  }, [client, keyword, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo<number>(() => {
    if (!data || data.pageSize <= 0) return 1;
    return Math.max(1, Math.ceil(data.total / data.pageSize));
  }, [data]);

  const rows = useMemo<OrderTransferRow[]>(() => {
    const all = data?.items ?? [];
    if (transferState === '') return all;
    return all.filter((r) => (transferState === 'TRANSFERRED' ? r.transferred : !r.transferred));
  }, [data, transferState]);

  const transferredCount = useMemo(
    () => (data?.items ?? []).filter((r) => r.transferred).length,
    [data],
  );

  const onSubmitSearch = useCallback(
    (e: React.FormEvent<HTMLFormElement>): void => {
      e.preventDefault();
      setPage(1);
      void load();
    },
    [load],
  );

  return (
    <div className="page-order-transfer" data-testid="page-order-transfer">

      <ProtoPage
        eyebrow="WH-12 / 订单转移痕迹"
        title="订单转移痕迹"
        hint={
          <>
            老系统没有独立的「调拨单」表。这页列出的是订单上<strong>真实存在的两种痕迹</strong>：
            客户单号被改过、或者挂了预订单。后者才算「已经转过」，前者只是改单。
          </>
        }
        tabs={[
          { label: '订单转移（本步骤）', path: '/page/order-transfer', current: true },
          { label: '分批结算来源', path: '/page/settlement-source' },
          { label: '库位主数据', path: '/page/location-master' },
          { label: '收货管理', path: '/page/receiving' },
        ]}
        steps={[
          { title: '接单', owner: '销售' },
          { title: '改单 / 关联', owner: '销售', state: 'current' },
          { title: '排产', owner: '计划' },
          { title: '发货', owner: '仓库' },
          { title: '结算', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '转移候选订单', value: `${data?.total ?? 0} 张` },
              { label: '本页已关联预订单', value: `${transferredCount} 张`, tone: 'green' },
              {
                label: '本页仅改单号',
                value: `${(data?.items ?? []).length - transferredCount} 张`,
                tone: 'amber',
              },
            ]}
          />
        }
      >
        <form className="toolbar" onSubmit={onSubmitSearch}>
          <input
            type="text"
            placeholder="订单号 / 客户单号"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            data-testid="filter-keyword"
          />
          <select
            value={transferState}
            onChange={(e) => setTransferState(e.target.value as OrderTransferState | '')}
            data-testid="filter-status"
          >
            <option value="">全部痕迹</option>
            <option value="TRANSFERRED">已关联预订单</option>
            <option value="NOT_TRANSFERRED">仅改过单号</option>
          </select>
          <button type="submit" data-testid="filter-submit">
            查询
          </button>
        </form>

        {error ? (
          <div className="notice" data-testid="page-error">
            <span>[{error.code}] {error.message}</span>
          </div>
        ) : null}

        {loading ? <div data-testid="page-loading">加载中…</div> : null}

        <ProtoSection
          title="转移痕迹清单"
          meta={`共 ${data?.total ?? 0} 张`}
          lead="「已关联预订单」是有预订单号的那一批，才算真的转过；「仅改过单号」是客户改单留下的痕迹，业务上不等于转移。筛选状态只作用于当前页——后端只支持按单号搜。"
        >
          {data?.note ? (
            <p className="source-missing-note" data-testid="api-note">
              后端口径：{data.note}
            </p>
          ) : null}
          <div className="table-scroll">
            <table className="page-order-transfer__table" data-testid="page-table">
              <thead>
                <tr>
                  <th>订单号</th>
                  <th>客户单号</th>
                  <th>客户编码</th>
                  <th>关联预订单（字段老库未启用）</th>
                  <th>转移状态</th>
                  <th>最后编辑</th>
                </tr>
              </thead>
              <tbody>
                {rows.length > 0 ? (
                  rows.map((row) => (
                    <tr key={row.orderNo} data-testid={`row-${row.orderNo}`}>
                      <td>{row.orderNo || '来源缺失'}</td>
                      <td>{row.customerOrderNo || '来源缺失'}</td>
                      <td>{row.customerCode || '来源缺失'}</td>
                      <td>{row.relatedAdvanceOrderNo || '—'}</td>
                      <td>{STATE_LABEL[row.transferred ? 'TRANSFERRED' : 'NOT_TRANSFERRED']}</td>
                      <td>{row.lastEditedAt || '—'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} data-testid="page-empty">
                      {loading ? '' : '当前页没有符合条件的数据'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <footer className="page-order-transfer__pager">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              data-testid="pager-prev"
            >
              上一页
            </button>
            <span data-testid="pager-info">
              第 {page} / {totalPages} 页，共 {data ? data.total : 0} 条
            </span>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              data-testid="pager-next"
            >
              下一页
            </button>
          </footer>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="3 条">
          <p>
            <strong>没有「调拨单」这张表，所以没有调出仓/调入仓。</strong>
            老系统只有订单主表 khddml；仓间搬货在库存流水里，不在订单上。硬造调拨单维度只会给出假数据。
          </p>
          <p>
            <strong>改单号 ≠ 转移。</strong>
            <code>lastEditKhddbhDate</code> 只说明客户单号被改过（客户改单或重新对账），
            不代表货换了个仓。
          </p>
          <p>
            <strong>只有挂了预订单才算转。</strong>
            <code>relationAdvanceWfddbh</code> 非空 = 这张订单关联了预订单，是被转过的那一批。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default OrderTransferPage;
