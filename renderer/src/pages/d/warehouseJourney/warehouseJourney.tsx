import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

export interface WarehouseJourneyRow {
  id: string;
  warehouseCode: string;
  warehouseName: string;
  sku: string;
  productName: string;
  finishedStock: number;
  pendingDelivery: number;
  deliveredQty: number;
  unit: string;
  status: 'IN_STOCK' | 'PARTIAL_DELIVERED' | 'DELIVERED' | 'PENDING';
  updatedAt: string;
}

export interface WarehouseJourneyQuery {
  keyword?: string;
  status?: WarehouseJourneyRow['status'] | 'ALL';
  page?: number;
  pageSize?: number;
}

export interface WarehouseJourneyPage {
  rows: WarehouseJourneyRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export interface HttpClientLike {
  get<T>(path: string, params?: Record<string, unknown>): Promise<T>;
}

export const WAREHOUSE_JOURNEY_API = '/api/tnet/page/warehouseJourney';

export const ERROR_CODES = {
  INVALID_QUERY: 'E_INVALID_QUERY',
  NETWORK: 'E_NETWORK',
  SERVER: 'E_SERVER',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export class WarehouseJourneyError extends Error {
  public readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'WarehouseJourneyError';
    this.code = code;
  }
}

const STATUS_VALUES: ReadonlyArray<WarehouseJourneyRow['status'] | 'ALL'> = [
  'ALL',
  'IN_STOCK',
  'PARTIAL_DELIVERED',
  'DELIVERED',
  'PENDING',
];

export function validateQuery(input: WarehouseJourneyQuery): Required<WarehouseJourneyQuery> {
  const keyword = typeof input.keyword === 'string' ? input.keyword.trim() : '';
  if (keyword.length > 64) {
    throw new WarehouseJourneyError(ERROR_CODES.INVALID_QUERY, 'keyword 长度不能超过 64');
  }
  const status = input.status ?? 'ALL';
  if (!STATUS_VALUES.includes(status)) {
    throw new WarehouseJourneyError(ERROR_CODES.INVALID_QUERY, `status 非法: ${String(status)}`);
  }
  const page = input.page ?? 1;
  if (!Number.isInteger(page) || page < 1) {
    throw new WarehouseJourneyError(ERROR_CODES.INVALID_QUERY, 'page 必须为 >=1 的整数');
  }
  const pageSize = input.pageSize ?? 20;
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new WarehouseJourneyError(ERROR_CODES.INVALID_QUERY, 'pageSize 必须在 1..200 之间');
  }
  return { keyword, status, page, pageSize };
}

export function normalizePage(raw: unknown): WarehouseJourneyPage {
  if (typeof raw !== 'object' || raw === null) {
    throw new WarehouseJourneyError(ERROR_CODES.SERVER, '响应体不是对象');
  }
  const obj = raw as Record<string, unknown>;
  const rowsRaw = obj.rows;
  if (!Array.isArray(rowsRaw)) {
    throw new WarehouseJourneyError(ERROR_CODES.SERVER, '响应缺少 rows 数组');
  }
  const rows: WarehouseJourneyRow[] = rowsRaw.map((item, idx) => {
    if (typeof item !== 'object' || item === null) {
      throw new WarehouseJourneyError(ERROR_CODES.SERVER, `rows[${idx}] 非法`);
    }
    const r = item as Record<string, unknown>;
    const status = r.status;
    if (typeof status !== 'string' || !STATUS_VALUES.includes(status as WarehouseJourneyRow['status'])) {
      throw new WarehouseJourneyError(ERROR_CODES.SERVER, `rows[${idx}].status 非法`);
    }
    return {
      id: String(r.id ?? ''),
      warehouseCode: String(r.warehouseCode ?? ''),
      warehouseName: String(r.warehouseName ?? ''),
      sku: String(r.sku ?? ''),
      productName: String(r.productName ?? ''),
      finishedStock: Number(r.finishedStock ?? 0),
      pendingDelivery: Number(r.pendingDelivery ?? 0),
      deliveredQty: Number(r.deliveredQty ?? 0),
      unit: String(r.unit ?? ''),
      status: status as WarehouseJourneyRow['status'],
      updatedAt: String(r.updatedAt ?? ''),
    };
  });
  return {
    rows,
    total: Number(obj.total ?? rows.length),
    page: Number(obj.page ?? 1),
    pageSize: Number(obj.pageSize ?? rows.length),
  };
}

export async function fetchWarehouseJourney(
  client: HttpClientLike,
  query: WarehouseJourneyQuery,
): Promise<WarehouseJourneyPage> {
  const valid = validateQuery(query);
  let raw: unknown;
  try {
    raw = await client.get<unknown>(WAREHOUSE_JOURNEY_API, {
      keyword: valid.keyword,
      status: valid.status,
      page: valid.page,
      pageSize: valid.pageSize,
    });
  } catch (err) {
    if (err instanceof WarehouseJourneyError) {
      throw err;
    }
    const message = err instanceof Error ? err.message : String(err);
    throw new WarehouseJourneyError(ERROR_CODES.NETWORK, `请求失败: ${message}`);
  }
  return normalizePage(raw);
}

export interface WarehouseJourneyProps {
  client: HttpClientLike;
  initialQuery?: WarehouseJourneyQuery;
}

const STATUS_LABEL: Record<WarehouseJourneyRow['status'], string> = {
  IN_STOCK: '成品在库',
  PARTIAL_DELIVERED: '部分交付',
  DELIVERED: '已交付',
  PENDING: '待跟进',
};

export function WarehouseJourney({ client, initialQuery }: WarehouseJourneyProps): JSX.Element {
  const [keyword, setKeyword] = useState<string>(initialQuery?.keyword ?? '');
  const [status, setStatus] = useState<WarehouseJourneyRow['status'] | 'ALL'>(
    initialQuery?.status ?? 'ALL',
  );
  const [page, setPage] = useState<number>(initialQuery?.page ?? 1);
  const pageSize = initialQuery?.pageSize ?? 20;
  const [data, setData] = useState<WarehouseJourneyPage | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchWarehouseJourney(client, { keyword, status, page, pageSize });
      setData(result);
    } catch (err) {
      if (err instanceof WarehouseJourneyError) {
        setError({ code: err.code, message: err.message });
      } else {
        setError({ code: ERROR_CODES.SERVER, message: err instanceof Error ? err.message : String(err) });
      }
    } finally {
      setLoading(false);
    }
  }, [client, keyword, status, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => {
    if (!data || data.pageSize <= 0) {
      return 1;
    }
    return Math.max(1, Math.ceil(data.total / data.pageSize));
  }, [data]);

  return (
    <div className="warehouse-journey-page" data-testid="warehouse-journey-page">
      <ProtoPage
        eyebrow="WH-09 / 成品库存与交付跟进"
        title="成品库存与交付跟进"
        hint={
          <>
            成品库存、待交付、已交付三个数要能对上：<strong>库存够但未交付 = 有货没发</strong>，<strong>待交付大于库存 = 要排产</strong>。
            这一页是「货在厂里」与「货已出厂」的交界。
          </>
        }
        tabs={[
          { label: '成品库存跟进（本步骤）', path: '/page/warehouse-journey', current: true },
          { label: '在制结存与现货估值', path: '/page/spot-balance' },
          { label: '仓储任务路由', path: '/page/warehouse-task-route' },
          { label: '发货台账', path: '/delivery/shipping' },
        ]}
        steps={[
          { title: '到货暂收', owner: '收货岗' },
          { title: '检验判定', owner: '质检' },
          { title: '上架入库', owner: '仓库' },
          { title: '领用出库', owner: '仓库' },
          { title: '发货出库', owner: '仓库', state: 'current' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '成品记录', value: `${data?.total ?? 0} 条` },
              {
                label: '本页待交付',
                value: `${(data?.rows ?? []).reduce((sum, r) => sum + (r.pendingDelivery ?? 0), 0)}`,
                tone: 'amber',
              },
              {
                label: '本页已交付',
                value: `${(data?.rows ?? []).reduce((sum, r) => sum + (r.deliveredQty ?? 0), 0)}`,
                tone: 'green',
              },
            ]}
          />
        }
      >
        <div className="toolbar">
        <input
          aria-label="关键字"
          placeholder="仓库 / SKU / 品名"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="状态"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as WarehouseJourneyRow['status'] | 'ALL');
            setPage(1);
          }}
        >
          {STATUS_VALUES.map((s) => (
            <option key={s} value={s}>
              {s === 'ALL' ? '全部' : STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '查询'}
        </button>
        </div>
      {error ? (
        <div className="notice" role="alert" data-testid="warehouse-journey-error">
          <span>[{error.code}] {error.message}</span>
        </div>
      ) : null}

        <ProtoSection
          title="成品库存与交付"
          meta={`共 ${data?.total ?? 0} 条`}
          lead="成品库存是「厂里还有多少」，待交付是「已承诺还没发」。有货没发就去发货，没货要发就得排产——别用同一个数看两件事。"
        >
          <div className="table-scroll">
      <table className="warehouse-journey-table">
        <thead>
          <tr>
            <th>仓库</th>
            <th>SKU</th>
            <th>品名</th>
            <th>成品库存</th>
            <th>待交付</th>
            <th>已交付</th>
            <th>状态</th>
            <th>更新时间（现有数据没有）</th>
          </tr>
        </thead>
        <tbody>
          {data && data.rows.length > 0 ? (
            data.rows.map((row) => (
              <tr key={row.id} data-testid={`row-${row.id}`}>
                <td>{row.warehouseName || row.warehouseCode}</td>
                <td>{row.sku}</td>
                <td>{row.productName || '—'}</td>
                <td>
                  {row.finishedStock} {row.unit}
                </td>
                <td>{row.pendingDelivery}</td>
                <td>{row.deliveredQty}</td>
                <td>{STATUS_LABEL[row.status]}</td>
                <td>{row.updatedAt || '—'}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={8}>{loading ? '加载中…' : '暂无数据'}</td>
            </tr>
          )}
        </tbody>
      </table>
          </div>
      <footer className="warehouse-journey-pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span data-testid="pager-info">
          第 {page} / {totalPages} 页，共 {data?.total ?? 0} 条
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>库存与待交付是两个方向。</strong> 库存是「有」，待交付是「欠」。有货没发是物流问题，欠得多是产能问题，看错方向就会用错办法。
          </p>
          <p>
            <strong>已交付才算扣账。</strong> 待交付的量还挂在账上，不能因为「已经安排了车」就当成已发——车没出厂，货还是我们的。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default WarehouseJourney;
