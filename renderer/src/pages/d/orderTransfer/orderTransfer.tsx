import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

export type OrderTransferStatus = 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED';

export interface OrderTransferLine {
  lineId: string;
  skuCode: string;
  skuName: string;
  fromWarehouse: string;
  toWarehouse: string;
  quantity: number;
  unit: string;
}

export interface OrderTransfer {
  transferId: string;
  transferNo: string;
  status: OrderTransferStatus;
  fromWarehouse: string;
  toWarehouse: string;
  applicant: string;
  createdAt: string;
  lines: OrderTransferLine[];
}

export interface OrderTransferPageResult {
  items: OrderTransfer[];
  total: number;
  page: number;
  pageSize: number;
}

export interface OrderTransferQuery {
  keyword?: string;
  status?: OrderTransferStatus | '';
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
  const statusRaw = typeof raw.status === 'string' ? raw.status.trim() : '';
  const allowed: OrderTransferStatus[] = ['DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'COMPLETED'];
  if (statusRaw !== '' && !allowed.includes(statusRaw as OrderTransferStatus)) {
    throw new OrderTransferApiError('E_INVALID_PARAM', `status 非法: ${statusRaw}`);
  }
  return {
    keyword,
    status: statusRaw === '' ? '' : (statusRaw as OrderTransferStatus),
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
  const items: OrderTransfer[] = itemsRaw.map((it, idx) => {
    if (typeof it !== 'object' || it === null) {
      throw new OrderTransferApiError('E_BAD_RESPONSE', `items[${idx}] 非对象`);
    }
    const o = it as Record<string, unknown>;
    const linesRaw = Array.isArray(o.lines) ? o.lines : [];
    const lines: OrderTransferLine[] = linesRaw.map((ln, li) => {
      if (typeof ln !== 'object' || ln === null) {
        throw new OrderTransferApiError('E_BAD_RESPONSE', `lines[${li}] 非对象`);
      }
      const l = ln as Record<string, unknown>;
      return {
        lineId: String(l.lineId ?? ''),
        skuCode: String(l.skuCode ?? ''),
        skuName: String(l.skuName ?? ''),
        fromWarehouse: String(l.fromWarehouse ?? ''),
        toWarehouse: String(l.toWarehouse ?? ''),
        quantity: Number(l.quantity ?? 0),
        unit: String(l.unit ?? ''),
      };
    });
    return {
      transferId: String(o.transferId ?? ''),
      transferNo: String(o.transferNo ?? ''),
      status: String(o.status ?? 'DRAFT') as OrderTransferStatus,
      fromWarehouse: String(o.fromWarehouse ?? ''),
      toWarehouse: String(o.toWarehouse ?? ''),
      applicant: String(o.applicant ?? ''),
      createdAt: String(o.createdAt ?? ''),
      lines,
    };
  });
  return {
    items,
    total: Number(raw.total ?? items.length),
    page: Number(raw.page ?? 1),
    pageSize: Number(raw.pageSize ?? items.length),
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
  if (validated.status) params.status = validated.status;
  const data = await client.get<unknown>(ORDER_TRANSFER_API_PATH, params);
  return normalizePageResult(data);
}

export interface OrderTransferPageProps {
  client: HttpClientLike;
}

const STATUS_LABEL: Record<OrderTransferStatus, string> = {
  DRAFT: '草稿',
  PENDING: '待审批',
  APPROVED: '已审批',
  REJECTED: '已驳回',
  COMPLETED: '已完成',
};

export function OrderTransferPage(props: OrderTransferPageProps): React.ReactElement {
  const { client } = props;
  const [keyword, setKeyword] = useState<string>('');
  const [status, setStatus] = useState<OrderTransferStatus | ''>('');
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(20);
  const [data, setData] = useState<OrderTransferPageResult | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchOrderTransferPage(client, { keyword, status, page, pageSize });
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
  }, [client, keyword, status, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo<number>(() => {
    if (!data || data.pageSize <= 0) return 1;
    return Math.max(1, Math.ceil(data.total / data.pageSize));
  }, [data]);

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
        eyebrow="WH-12 / 调拨订单"
        title="调拨订单"
        hint={
          <>
            仓与仓之间搬货：调出仓减、调入仓加，<strong>总量不变</strong>。
            调拨单走审批，是因为它决定「哪个仓少了一批料」——不审批就搬，盘点是查不出来的。
          </>
        }
        tabs={[
          { label: '调拨订单（本步骤）', path: '/page/order-transfer', current: true },
          { label: '分批结算来源', path: '/page/settlement-source' },
          { label: '库位主数据', path: '/page/location-master' },
          { label: '收货管理', path: '/page/receiving' },
        ]}
        steps={[
          { title: '到货暂收', owner: '收货岗' },
          { title: '检验判定', owner: '质检' },
          { title: '上架入库', owner: '仓库', state: 'current' },
          { title: '领用出库', owner: '仓库' },
          { title: '发货出库', owner: '仓库' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '调拨单', value: `${data?.total ?? 0} 张` },
              {
                label: '待审批',
                value: `${(data?.items ?? []).filter((i) => i.status === 'PENDING').length} 张`,
                tone: 'amber',
              },
              {
                label: '已完成',
                value: `${(data?.items ?? []).filter((i) => i.status === 'COMPLETED').length} 张`,
                tone: 'green',
              },
            ]}
          />
        }
      >
        <form className="toolbar" onSubmit={onSubmitSearch}>
        <input
          type="text"
          placeholder="单号 / 申请人"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          data-testid="filter-keyword"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as OrderTransferStatus | '')}
          data-testid="filter-status"
        >
          <option value="">全部状态</option>
          <option value="DRAFT">草稿</option>
          <option value="PENDING">待审批</option>
          <option value="APPROVED">已审批</option>
          <option value="REJECTED">已驳回</option>
          <option value="COMPLETED">已完成</option>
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
          title="调拨单清单"
          meta={`共 ${data?.total ?? 0} 张`}
          lead="看调出仓与调入仓两端。「明细数」是这张单搬了几种料——明细为 0 的单要么是空单，要么明细没录进来。"
        >
          <div className="table-scroll">
      <table className="page-order-transfer__table" data-testid="page-table">
        <thead>
          <tr>
            <th>调拨单号</th>
            <th>状态</th>
            <th>调出仓</th>
            <th>调入仓</th>
            <th>申请人</th>
            <th>创建时间</th>
            <th>明细数</th>
          </tr>
        </thead>
        <tbody>
          {data && data.items.length > 0 ? (
            data.items.map((row) => (
              <tr key={row.transferId} data-testid={`row-${row.transferId}`}>
                <td>{row.transferNo}</td>
                <td>{STATUS_LABEL[row.status] ?? row.status}</td>
                <td>{row.fromWarehouse}</td>
                <td>{row.toWarehouse}</td>
                <td>{row.applicant}</td>
                <td>{row.createdAt}</td>
                <td>{row.lines.length}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={7} data-testid="page-empty">
                {loading ? '' : '暂无数据'}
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

        <ProtoSection title="这页的口径" bleed={false} meta="2 条">
          <p>
            <strong>调拨不改变总量。</strong> 一个仓减、一个仓加，全公司库存不变。把调拨当成「新增入库」会让库存虚增。
          </p>
          <p>
            <strong>审批前不动库存。</strong> 草稿与待审批的调拨单只是意向。货没搬、账就不该动——提前扣减会让调出仓出现假缺料。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default OrderTransferPage;
