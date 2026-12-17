import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

export interface TheoreticalStockRow {
  id: string;
  materialCode: string;
  materialName: string;
  warehouseCode: string;
  warehouseName: string;
  unit: string;
  theoreticalQty: number;
  actualQty: number;
  diffQty: number;
  updatedAt: string;
}

export interface TheoreticalStockQuery {
  keyword?: string;
  warehouseCode?: string;
  page?: number;
  pageSize?: number;
}

/** 真实接口：按物料的出入库与理论库存（净额） */
export interface MaterialFlowRow {
  materialCode: string;
  materialName: string;
  inboundQty: number;
  outboundQty: number;
  theoreticalStock: number;
}

/** 真实接口：按 SKU 的账面库存 */
export interface StockBySkuRow {
  sku: string;
  skuName: string;
  bookStock: number;
  negative: boolean;
}

export interface TheoreticalStockPage {
  rows: TheoreticalStockRow[];
  total: number;
  page: number;
  pageSize: number;
  /** 真实接口的两组数据（老 mock 形状没有） */
  materials?: MaterialFlowRow[];
  stockBySku?: StockBySkuRow[];
}

/** 判断是否为真实接口形状（materials + stockBySku，无 rows） */
export function isRealShape(raw: unknown): boolean {
  if (raw === null || typeof raw !== 'object') {
    return false;
  }
  const record = raw as Record<string, unknown>;
  return !Array.isArray(record.rows) && Array.isArray(record.materials);
}

function toNumber(value: unknown): number {
  if (typeof value === 'number') {
    return value;
  }
  if (typeof value === 'string') {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

function toText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class ApiError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

export interface HttpClientLike {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
}

export const THEORETICAL_STOCK_API_PATH = '/api/tnet/page/theoreticalStock';

export const ERROR_CODES = {
  INVALID_QUERY: 'E_INVALID_QUERY',
  NETWORK: 'E_NETWORK',
  SERVER: 'E_SERVER',
} as const;

export function validateQuery(input: TheoreticalStockQuery): { ok: true; value: Required<Pick<TheoreticalStockQuery, 'page' | 'pageSize'>> & TheoreticalStockQuery } | { ok: false; error: ApiErrorShape } {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    return { ok: false, error: { code: ERROR_CODES.INVALID_QUERY, message: 'page 必须为 >=1 的整数' } };
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    return { ok: false, error: { code: ERROR_CODES.INVALID_QUERY, message: 'pageSize 必须为 1-200 的整数' } };
  }
  if (input.keyword !== undefined && input.keyword.length > 64) {
    return { ok: false, error: { code: ERROR_CODES.INVALID_QUERY, message: 'keyword 长度不能超过 64' } };
  }
  if (input.warehouseCode !== undefined && !/^[A-Za-z0-9_-]{0,32}$/.test(input.warehouseCode)) {
    return { ok: false, error: { code: ERROR_CODES.INVALID_QUERY, message: 'warehouseCode 格式非法' } };
  }
  return { ok: true, value: { ...input, page, pageSize } };
}

export async function fetchTheoreticalStock(client: HttpClientLike, query: TheoreticalStockQuery): Promise<TheoreticalStockPage> {
  const checked = validateQuery(query);
  if (!checked.ok) {
    throw new ApiError(checked.error.code, checked.error.message);
  }
  const q = checked.value;
  try {
    const res = await client.get<TheoreticalStockPage>(THEORETICAL_STOCK_API_PATH, {
      keyword: q.keyword,
      warehouseCode: q.warehouseCode,
      page: q.page,
      pageSize: q.pageSize,
    });
    if (isRealShape(res)) {
      const record = res as unknown as Record<string, unknown>;
      const rawMaterials = Array.isArray(record.materials) ? record.materials : [];
      const rawSku = Array.isArray(record.stockBySku) ? record.stockBySku : [];
      const materials: MaterialFlowRow[] = rawMaterials.map((m) => {
        const row = (m ?? {}) as Record<string, unknown>;
        return {
          materialCode: toText(row.materialCode),
          materialName: toText(row.materialName),
          inboundQty: toNumber(row.inboundQty),
          outboundQty: toNumber(row.outboundQty),
          theoreticalStock: toNumber(row.theoreticalStock),
        };
      });
      const stockBySku: StockBySkuRow[] = rawSku.map((m) => {
        const row = (m ?? {}) as Record<string, unknown>;
        return {
          sku: toText(row.sku),
          skuName: toText(row.skuName),
          bookStock: toNumber(row.bookStock),
          negative: row.negative === true,
        };
      });
      return {
        rows: [],
        total: toNumber(record.totalMaterials) || materials.length,
        page: q.page,
        pageSize: q.pageSize,
        materials,
        stockBySku,
      };
    }
    if (!res || !Array.isArray(res.rows)) {
      throw new ApiError(ERROR_CODES.SERVER, '服务端返回数据格式非法');
    }
    return res;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    const message = err instanceof Error ? err.message : '网络请求失败';
    throw new ApiError(ERROR_CODES.NETWORK, message);
  }
}

export interface TheoreticalStockProps {
  client: HttpClientLike;
  initialQuery?: TheoreticalStockQuery;
}

export function TheoreticalStockPage(props: TheoreticalStockProps): JSX.Element {
  const { client, initialQuery } = props;
  const [keyword, setKeyword] = useState<string>(initialQuery?.keyword ?? '');
  const [warehouseCode, setWarehouseCode] = useState<string>(initialQuery?.warehouseCode ?? '');
  const [page, setPage] = useState<number>(initialQuery?.page ?? 1);
  const [pageSize] = useState<number>(initialQuery?.pageSize ?? 20);
  const [data, setData] = useState<TheoreticalStockPage | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ApiErrorShape | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchTheoreticalStock(client, {
        keyword: keyword.trim() === '' ? undefined : keyword.trim(),
        warehouseCode: warehouseCode.trim() === '' ? undefined : warehouseCode.trim(),
        page,
        pageSize,
      });
      setData(res);
    } catch (err) {
      if (err instanceof ApiError) {
        setError({ code: err.code, message: err.message });
      } else {
        setError({ code: ERROR_CODES.NETWORK, message: '未知错误' });
      }
    } finally {
      setLoading(false);
    }
  }, [client, keyword, warehouseCode, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo<number>(() => {
    if (!data || data.pageSize <= 0) {
      return 1;
    }
    return Math.max(1, Math.ceil(data.total / data.pageSize));
  }, [data]);

  const onSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>): void => {
      e.preventDefault();
      setPage(1);
      void load();
    },
    [load],
  );

  return (
    <div className="page-theoretical-stock" data-testid="page-theoretical-stock">
      <ProtoPage
        eyebrow="WH-04 / 理论订单库存"
        title="理论订单库存"
        hint={
          <>
            理论库存是<strong>按订单与 BOM 推出来的应存量</strong>，实际库存是账实相符的在库量。
            两者的差不是差错本身——先看是漏记领用、还是到货没入账，差额只是线索。
          </>
        }
        tabs={[
          { label: '理论订单库存（本步骤）', path: '/page/theoretical-stock', current: true },
          { label: '收货管理', path: '/page/receiving' },
          { label: '库位主数据', path: '/page/location-master' },
          { label: '物料收发平衡', path: '/stock/flow-balance' },
        ]}
        steps={[
          { title: '到货暂收', owner: '收货岗' },
          { title: '检验判定', owner: '质检' },
          { title: '上架入库', owner: '仓库' },
          { title: '领用出库', owner: '仓库', state: 'current' },
          { title: '发货出库', owner: '仓库' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '记录', value: `${data?.total ?? 0} 条` },
              {
                // 2026-12-04：真实接口只有「理论库存（净额）」，没有实际库存 → 算不出差异，
                // 原来恒显示 0 条，等于宣称「全部无差异」，是假的。这里如实标来源缺失。
                label: '本页有差异',
                value:
                  (data?.rows.length ?? 0) > 0
                    ? `${(data?.rows ?? []).filter((r) => r.diffQty !== 0).length} 条`
                    : '来源缺失',
                tone: 'amber',
              },
              {
                // 原来只数 data.rows，真实形状把数据放在 materials 里 → 恒显示 0 行（表格其实有 20 行）
                label: '本页显示',
                value: `${data?.materials?.length ?? data?.rows.length ?? 0} 行`,
              },
            ]}
          />
        }
      >
      <form className="toolbar" onSubmit={onSubmit}>
        <label>
          物料关键字
          <input
            type="text"
            value={keyword}
            placeholder="物料编码/名称"
            onChange={(e) => setKeyword(e.target.value)}
          />
        </label>
        <label>
          仓库编码
          <input
            type="text"
            value={warehouseCode}
            placeholder="如 WH01"
            onChange={(e) => setWarehouseCode(e.target.value)}
          />
        </label>
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </form>
      {error ? (
        <div className="notice" role="alert" data-testid="error-banner">
          <span>[{error.code}] {error.message}</span>
        </div>
      ) : null}

        {data && (data.materials?.length ?? 0) > 0 ? (
          <ProtoSection
            title="按物料的出入库与理论库存"
            meta={`共 ${data.total} 种物料`}
            lead="理论库存 = 累计入库 − 累计出库。负数说明出库超过了入库——要么到货没入账，要么出库重复记了，这是必须先查的口径问题。"
          >
            <div className="table-scroll">
              <table data-testid="theoretical-table">
                <thead>
                  <tr>
                    <th>物料编码</th>
                    <th>物料名称</th>
                    <th className="number">累计入库</th>
                    <th className="number">累计出库</th>
                    <th className="number">理论库存（净额）</th>
                    <th>状态</th>
                  </tr>
                </thead>
                <tbody>
                  {(data.materials ?? []).map((row) => (
                    <tr key={row.materialCode} data-testid={`material-${row.materialCode}`}>
                      <td>{row.materialCode}</td>
                      <td>{row.materialName}</td>
                      <td className="number">{row.inboundQty.toFixed(2)}</td>
                      <td className="number">{row.outboundQty.toFixed(2)}</td>
                      <td className="number">{row.theoreticalStock.toFixed(2)}</td>
                      <td>{row.theoreticalStock < 0 ? '负库存' : '正常'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ProtoSection>
        ) : null}

        {data && (data.stockBySku?.length ?? 0) > 0 ? (
          <ProtoSection
            title="按 SKU 的账面库存"
            meta={`${data.stockBySku?.length ?? 0} 个 SKU`}
            lead="这是账面在库量。标「负库存」的说明发出去了但没入账，必须先补单再盘。"
          >
            <div className="table-scroll">
              <table data-testid="sku-table">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>名称</th>
                    <th className="number">账面库存</th>
                    <th>标记</th>
                  </tr>
                </thead>
                <tbody>
                  {(data.stockBySku ?? []).map((row) => (
                    <tr key={row.sku} data-testid={`sku-${row.sku}`}>
                      <td>{row.sku}</td>
                      <td>{row.skuName}</td>
                      <td className="number">{row.bookStock}</td>
                      <td>{row.negative ? '负库存' : '正常'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ProtoSection>
        ) : null}


        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>理论库存是推算值，不是实物。</strong> 它按订单需求与 BOM 算出「应该还剩多少」。不能拿它当可用库存派工，也不能拿它当盘点结论。
          </p>
          <p>
            <strong>差异方向决定原因。</strong> 理论 &gt; 实际：可能有到货没入账、或损耗没记；理论 &lt; 实际：可能有领用没登记、或退货入库漏记。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default TheoreticalStockPage;
