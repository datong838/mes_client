import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

export interface ReceivingLine {
  id: string;
  materialCode: string;
  materialName: string;
  batchNo: string;
  quantity: number;
  unit: string;
  supplier: string;
  receivedAt: string;
  inspectionStatus: 'PENDING' | 'PASSED' | 'FAILED';
}

export interface ReceivingPageResult {
  items: ReceivingLine[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ReceivingQuery {
  keyword?: string;
  inspectionStatus?: 'PENDING' | 'PASSED' | 'FAILED';
  page: number;
  pageSize: number;
}

export interface HttpClientLike {
  get<T>(url: string, params?: Record<string, unknown>): Promise<T>;
  post<T>(url: string, body?: unknown): Promise<T>;
}

export const WAREHOUSE_RECEIVING_API = '/api/tnet/page/warehouseReceiving';

export class ReceivingValidationError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'ReceivingValidationError';
    this.code = code;
  }
}

export function validateQuery(input: Partial<ReceivingQuery> | null | undefined): ReceivingQuery {
  if (!input || typeof input !== 'object') {
    throw new ReceivingValidationError('INVALID_QUERY', 'query must be an object');
  }
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    throw new ReceivingValidationError('INVALID_PAGE', 'page must be a positive integer');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new ReceivingValidationError('INVALID_PAGE_SIZE', 'pageSize must be between 1 and 200');
  }
  const status = input.inspectionStatus;
  if (status !== undefined && status !== 'PENDING' && status !== 'PASSED' && status !== 'FAILED') {
    throw new ReceivingValidationError('INVALID_STATUS', 'inspectionStatus is invalid');
  }
  const keyword = typeof input.keyword === 'string' ? input.keyword.trim() : undefined;
  return { keyword: keyword || undefined, inspectionStatus: status, page, pageSize };
}

export function validatePrepareInspection(input: { lineId?: string; operator?: string } | null | undefined): { lineId: string; operator: string } {
  if (!input || typeof input !== 'object') {
    throw new ReceivingValidationError('INVALID_BODY', 'body must be an object');
  }
  const lineId = typeof input.lineId === 'string' ? input.lineId.trim() : '';
  if (!lineId) {
    throw new ReceivingValidationError('MISSING_LINE_ID', 'lineId is required');
  }
  const operator = typeof input.operator === 'string' ? input.operator.trim() : '';
  if (!operator) {
    throw new ReceivingValidationError('MISSING_OPERATOR', 'operator is required');
  }
  return { lineId, operator };
}

export async function fetchReceivingPage(client: HttpClientLike, rawQuery: Partial<ReceivingQuery>): Promise<ReceivingPageResult> {
  const query = validateQuery(rawQuery);
  const params: Record<string, unknown> = { page: query.page, pageSize: query.pageSize };
  if (query.keyword) params.keyword = query.keyword;
  if (query.inspectionStatus) params.inspectionStatus = query.inspectionStatus;
  const result = await client.get<ReceivingPageResult>(WAREHOUSE_RECEIVING_API, params);
  if (!result || !Array.isArray(result.items)) {
    throw new ReceivingValidationError('INVALID_RESPONSE', 'server response missing items');
  }
  return result;
}

export async function prepareInspection(client: HttpClientLike, rawBody: { lineId?: string; operator?: string }): Promise<{ ok: boolean; lineId: string }> {
  const body = validatePrepareInspection(rawBody);
  const result = await client.post<{ ok: boolean; lineId: string }>(`${WAREHOUSE_RECEIVING_API}/prepareInspection`, body);
  if (!result || typeof result.ok !== 'boolean') {
    throw new ReceivingValidationError('INVALID_RESPONSE', 'server response missing ok flag');
  }
  return result;
}

export interface WarehouseReceivingPageProps {
  client: HttpClientLike;
  operator: string;
}

export function WarehouseReceivingPage({ client, operator }: WarehouseReceivingPageProps): JSX.Element {
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<'' | 'PENDING' | 'PASSED' | 'FAILED'>('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ReceivingPageResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchReceivingPage(client, {
        keyword,
        inspectionStatus: status === '' ? undefined : status,
        page,
        pageSize: 20,
      });
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'load failed');
    } finally {
      setLoading(false);
    }
  }, [client, keyword, status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const onPrepare = useCallback(
    async (lineId: string) => {
      if (submitting) return;
      setSubmitting(lineId);
      setError(null);
      try {
        await prepareInspection(client, { lineId, operator });
        await load();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'prepare failed');
      } finally {
        setSubmitting(null);
      }
    },
    [client, operator, submitting, load],
  );

  const totalPages = useMemo(() => {
    if (!data) return 1;
    return Math.max(1, Math.ceil(data.total / data.pageSize));
  }, [data]);

  return (
    <div className="warehouse-receiving-page" data-testid="warehouse-receiving-page">
      <ProtoPage
        eyebrow="WH-03 / 来料收货与检验准备"
        title="来料收货与检验准备"
        hint={
          <>
            收货之后、入库之前还有一道检验。<strong>待检验的料不能算可用库存</strong>——它是「收到了但还没认」的状态。
            「准备检验」只是把待检清单交出去，判定结果由质检登记。
          </>
        }
        tabs={[
          { label: '来料收货与检验（本步骤）', path: '/page/warehouse-receiving', current: true },
          { label: '收货管理', path: '/page/receiving' },
          { label: '库位主数据', path: '/page/location-master' },
          { label: '材料入库台账', path: '/stock/receipts' },
        ]}
        steps={[
          { title: '到货暂收', owner: '收货岗' },
          { title: '检验判定', owner: '质检', state: 'current' },
          { title: '上架入库', owner: '仓库' },
          { title: '领用出库', owner: '仓库' },
          { title: '发货出库', owner: '仓库' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '收货记录', value: `${data?.total ?? 0} 条` },
              {
                label: '本页待检验',
                value: `${(data?.items ?? []).filter((i) => i.inspectionStatus === 'PENDING').length} 条`,
                tone: 'amber',
              },
              {
                label: '本页已合格',
                value: `${(data?.items ?? []).filter((i) => i.inspectionStatus === 'PASSED').length} 条`,
                tone: 'green',
              },
            ]}
          />
        }
      >
        <div className="toolbar">
          <input
            aria-label="keyword"
            placeholder="物料编码 / 名称 / 批次"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
          />
          <select
            aria-label="inspectionStatus"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as '' | 'PENDING' | 'PASSED' | 'FAILED');
              setPage(1);
            }}
          >
            <option value="">全部状态</option>
            <option value="PENDING">待检验</option>
            <option value="PASSED">检验合格</option>
            <option value="FAILED">检验不合格</option>
          </select>
          <button type="button" onClick={() => void load()} disabled={loading}>
            {loading ? '加载中…' : '刷新'}
          </button>
        </div>

      {error ? (
        <div className="notice" role="alert">
          <span>{error}</span>
        </div>
      ) : null}

        <ProtoSection
          title="待检收货清单"
          meta={`共 ${data?.total ?? 0} 条`}
          lead="只有「待检验」能准备检验。已合格的不用再交，不合格的要走退货或让步接收——状态别手改。"
        >
          <div className="table-scroll">
      <table className="warehouse-receiving-table">
        <thead>
          <tr>
            <th>物料编码</th>
            <th>物料名称</th>
            <th>批次号</th>
            <th>数量</th>
            <th>供应商</th>
            <th>收货时间</th>
            <th>检验状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {data && data.items.length > 0 ? (
            data.items.map((line) => (
              <tr key={line.id}>
                <td>{line.materialCode}</td>
                <td>{line.materialName}</td>
                <td>{line.batchNo}</td>
                <td>
                  {line.quantity} {line.unit}
                </td>
                <td>{line.supplier}</td>
                <td>{line.receivedAt}</td>
                <td>{line.inspectionStatus}</td>
                <td>
                  <button
                    type="button"
                    disabled={line.inspectionStatus !== 'PENDING' || submitting === line.id}
                    onClick={() => void onPrepare(line.id)}
                  >
                    {submitting === line.id ? '提交中…' : '准备检验'}
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={8}>{loading ? '加载中…' : '暂无收货记录'}</td>
            </tr>
          )}
        </tbody>
      </table>
          </div>

      <footer className="warehouse-receiving-pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页
        </span>
        <button type="button" disabled={page >= totalPages || loading} onClick={() => setPage((p) => p + 1)}>
          下一页
        </button>
      </footer>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>待检 ≠ 可用。</strong> 待检的料已经进了厂，但还不能派给工单。把它算成可用，会出现「有料却做不出来」——因为料卡在检验。
          </p>
          <p>
            <strong>检验判定要有实测值。</strong> 合格/不合格是结论，结论背后要有实测数据（尺寸、成分、外观）。没有实测值的「合格」等于没检。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default WarehouseReceivingPage;
