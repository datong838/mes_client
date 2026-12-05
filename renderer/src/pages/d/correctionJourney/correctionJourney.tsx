import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * T-D-correctionJourney
 * 生产记录差异跟进页面（模块 TNET / 域 page）
 * 接真 API：通过 T-D2-api-client 提供的类型化 HTTP 客户端访问后端。
 */

export interface CorrectionJourneyRecord {
  id: string;
  productionOrderNo: string;
  productName: string;
  batchNo: string;
  plannedQty: number;
  actualQty: number;
  diffQty: number;
  diffReason: string;
  status: 'OPEN' | 'FOLLOWING' | 'CLOSED';
  owner: string;
  updatedAt: string;
}

export interface CorrectionJourneyListResponse {
  items: CorrectionJourneyRecord[];
  total: number;
}

export interface CorrectionJourneyQuery {
  keyword?: string;
  status?: CorrectionJourneyRecord['status'] | 'ALL';
  page: number;
  pageSize: number;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export class CorrectionJourneyApiError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'CorrectionJourneyApiError';
    this.code = code;
  }
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现） */
export interface TypedHttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export const CORRECTION_JOURNEY_ENDPOINT = '/api/tnet/page/correction-journey';

export function validateQuery(input: unknown): CorrectionJourneyQuery {
  if (typeof input !== 'object' || input === null) {
    throw new CorrectionJourneyApiError('E_INVALID_QUERY', '查询参数必须是对象');
  }
  const raw = input as Record<string, unknown>;
  const page = raw.page === undefined ? 1 : Number(raw.page);
  const pageSize = raw.pageSize === undefined ? 20 : Number(raw.pageSize);
  if (!Number.isInteger(page) || page < 1) {
    throw new CorrectionJourneyApiError('E_INVALID_PAGE', 'page 必须为 >=1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new CorrectionJourneyApiError('E_INVALID_PAGE_SIZE', 'pageSize 必须为 1..200 的整数');
  }
  const statusRaw = raw.status === undefined ? 'ALL' : String(raw.status);
  const allowed = ['ALL', 'OPEN', 'FOLLOWING', 'CLOSED'];
  if (!allowed.includes(statusRaw)) {
    throw new CorrectionJourneyApiError('E_INVALID_STATUS', `status 非法: ${statusRaw}`);
  }
  const keyword = raw.keyword === undefined ? undefined : String(raw.keyword).trim();
  return {
    keyword: keyword && keyword.length > 0 ? keyword : undefined,
    status: statusRaw as CorrectionJourneyQuery['status'],
    page,
    pageSize,
  };
}

export function validateRecord(input: unknown): CorrectionJourneyRecord {
  if (typeof input !== 'object' || input === null) {
    throw new CorrectionJourneyApiError('E_INVALID_RECORD', '记录必须是对象');
  }
  const r = input as Record<string, unknown>;
  const required = ['id', 'productionOrderNo', 'productName', 'batchNo', 'diffReason', 'owner', 'updatedAt'];
  for (const key of required) {
    if (typeof r[key] !== 'string' || (r[key] as string).length === 0) {
      throw new CorrectionJourneyApiError('E_INVALID_RECORD', `字段 ${key} 缺失或非法`);
    }
  }
  const status = String(r.status);
  if (!['OPEN', 'FOLLOWING', 'CLOSED'].includes(status)) {
    throw new CorrectionJourneyApiError('E_INVALID_RECORD', `status 非法: ${status}`);
  }
  const nums = ['plannedQty', 'actualQty', 'diffQty'] as const;
  for (const key of nums) {
    if (typeof r[key] !== 'number' || !Number.isFinite(r[key] as number)) {
      throw new CorrectionJourneyApiError('E_INVALID_RECORD', `字段 ${key} 必须为数字`);
    }
  }
  return {
    id: r.id as string,
    productionOrderNo: r.productionOrderNo as string,
    productName: r.productName as string,
    batchNo: r.batchNo as string,
    plannedQty: r.plannedQty as number,
    actualQty: r.actualQty as number,
    diffQty: r.diffQty as number,
    diffReason: r.diffReason as string,
    status: status as CorrectionJourneyRecord['status'],
    owner: r.owner as string,
    updatedAt: r.updatedAt as string,
  };
}

export function validateListResponse(input: unknown): CorrectionJourneyListResponse {
  if (typeof input !== 'object' || input === null) {
    throw new CorrectionJourneyApiError('E_INVALID_RESPONSE', '响应必须是对象');
  }
  const r = input as Record<string, unknown>;
  if (!Array.isArray(r.items)) {
    throw new CorrectionJourneyApiError('E_INVALID_RESPONSE', 'items 必须为数组');
  }
  if (typeof r.total !== 'number' || !Number.isInteger(r.total) || r.total < 0) {
    throw new CorrectionJourneyApiError('E_INVALID_RESPONSE', 'total 必须为非负整数');
  }
  return { items: r.items.map(validateRecord), total: r.total };
}

export async function fetchCorrectionJourney(
  client: TypedHttpClient,
  query: CorrectionJourneyQuery,
): Promise<CorrectionJourneyListResponse> {
  const q = validateQuery(query);
  const raw = await client.get<unknown>(CORRECTION_JOURNEY_ENDPOINT, {
    keyword: q.keyword,
    status: q.status,
    page: q.page,
    pageSize: q.pageSize,
  });
  return validateListResponse(raw);
}

export async function submitFollowUp(
  client: TypedHttpClient,
  recordId: string,
  note: string,
): Promise<{ ok: true; id: string }> {
  if (typeof recordId !== 'string' || recordId.trim().length === 0) {
    throw new CorrectionJourneyApiError('E_INVALID_ID', 'recordId 不能为空');
  }
  if (typeof note !== 'string' || note.trim().length === 0) {
    throw new CorrectionJourneyApiError('E_INVALID_NOTE', '跟进说明不能为空');
  }
  const raw = await client.post<unknown>(`${CORRECTION_JOURNEY_ENDPOINT}/${encodeURIComponent(recordId)}/follow-up`, {
    note: note.trim(),
  });
  if (typeof raw !== 'object' || raw === null) {
    throw new CorrectionJourneyApiError('E_INVALID_RESPONSE', '提交响应非法');
  }
  const r = raw as Record<string, unknown>;
  if (r.ok !== true || typeof r.id !== 'string') {
    throw new CorrectionJourneyApiError('E_INVALID_RESPONSE', '提交响应缺少 ok/id');
  }
  return { ok: true, id: r.id };
}

export interface CorrectionJourneyPageProps {
  client: TypedHttpClient;
}

export function CorrectionJourneyPage({ client }: CorrectionJourneyPageProps): JSX.Element {
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<CorrectionJourneyQuery['status']>('ALL');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<CorrectionJourneyListResponse>({ items: [], total: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState<Record<string, string>>({});

  const pageSize = 20;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchCorrectionJourney(client, { keyword, status, page, pageSize });
      setData(res);
    } catch (e) {
      const msg = e instanceof CorrectionJourneyApiError ? `${e.code}: ${e.message}` : String(e);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [client, keyword, status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(data.total / pageSize)), [data.total]);

  const onFollowUp = useCallback(
    async (record: CorrectionJourneyRecord) => {
      const note = (noteDraft[record.id] ?? '').trim();
      if (note.length === 0) {
        setError('E_INVALID_NOTE: 跟进说明不能为空');
        return;
      }
      setSubmittingId(record.id);
      setError(null);
      try {
        await submitFollowUp(client, record.id, note);
        setNoteDraft((prev) => ({ ...prev, [record.id]: '' }));
        await load();
      } catch (e) {
        const msg = e instanceof CorrectionJourneyApiError ? `${e.code}: ${e.message}` : String(e);
        setError(msg);
      } finally {
        setSubmittingId(null);
      }
    },
    [client, noteDraft, load],
  );

  return (
    <div className="correction-journey-page" data-testid="correction-journey-page">
      <header className="correction-journey-header">
        <h1>生产记录差异跟进</h1>
        <div className="correction-journey-filters">
          <input
            aria-label="关键字"
            placeholder="生产单号 / 产品 / 批次"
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
              setStatus(e.target.value as CorrectionJourneyQuery['status']);
              setPage(1);
            }}
          >
            <option value="ALL">全部</option>
            <option value="OPEN">待跟进</option>
            <option value="FOLLOWING">跟进中</option>
            <option value="CLOSED">已关闭</option>
          </select>
          <button type="button" onClick={() => void load()} disabled={loading}>
            {loading ? '加载中…' : '刷新'}
          </button>
        </div>
      </header>

      {error ? (
        <div className="correction-journey-error" role="alert">
          {error}
        </div>
      ) : null}

      <div className="table-scroll">
      <table className="correction-journey-table">
        <thead>
          <tr>
            <th>生产单号</th>
            <th>产品</th>
            <th>批次</th>
            <th>计划数</th>
            <th>实际数</th>
            <th>差异</th>
            <th>差异原因</th>
            <th>状态</th>
            <th>负责人</th>
            <th>更新时间</th>
            <th>跟进</th>
          </tr>
        </thead>
        <tbody>
          {data.items.length === 0 && !loading ? (
            <tr>
              <td colSpan={11}>暂无差异记录</td>
            </tr>
          ) : (
            data.items.map((record) => (
              <tr key={record.id} data-testid={`row-${record.id}`}>
                <td>{record.productionOrderNo}</td>
                <td>{record.productName}</td>
                <td>{record.batchNo}</td>
                <td>{record.plannedQty}</td>
                <td>{record.actualQty}</td>
                <td>{record.diffQty}</td>
                <td>{record.diffReason}</td>
                <td>{statusLabel(record.status)}</td>
                <td>{record.owner}</td>
                <td>{record.updatedAt}</td>
                <td>
                  <input
                    aria-label={`跟进说明-${record.id}`}
                    placeholder="填写跟进说明"
                    value={noteDraft[record.id] ?? ''}
                    onChange={(e) =>
                      setNoteDraft((prev) => ({ ...prev, [record.id]: e.target.value }))
                    }
                  />
                  <button
                    type="button"
                    disabled={submittingId === record.id}
                    onClick={() => void onFollowUp(record)}
                  >
                    {submittingId === record.id ? '提交中…' : '提交跟进'}
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>

      <footer className="correction-journey-pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {data.total} 条
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default CorrectionJourneyPage;
