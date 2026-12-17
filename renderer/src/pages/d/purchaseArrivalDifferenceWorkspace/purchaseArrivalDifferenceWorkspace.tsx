import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.purchaseArrivalDifferenceWorkspace
 * 页面：采购到货差异核对工作台
 *
 * 业务位置：采购到货后，把「累计收货量 ≠ 订购量」的采购行挑出来逐行定性
 * （超收还是短收），并给出处理结论（接受 / 退货 / 补货 / 核销）。
 * 差异结论会作为后续对账与供应商评价的依据，所以每行只允许定一次性、可改判但要留痕。
 *
 * 数据来源：真实 HTTP API（不 mock），契约以服务端 purchase-flow.page.ts 为准：
 *  - GET  /api/tnet/purchase/arrival-difference
 *        参数 page / pageSize / status(ALL|OVER|SHORT|RESOLVED) / keyword(采购单号或规格)
 *        返回 items: diffId, batchNo(老库 ph = 牌号), purchaseOrderNo, materialCode,
 *                    materialName(规格), unit, expectedQty, arrivedQty, differenceQty,
 *                    differenceRate(百分比), supplierCode, status, resolution
 *  - POST /api/tnet/purchase/arrival-difference/resolve
 *        body: { diffId, resolution: accept|return|replenish|writeoff, remark? }
 *        幂等：以 diffId 为键，同结论重复提交返回 replayed
 *
 * 注意：服务端不按「批次号」过滤（差异是按采购行算的，老库 ph 是牌号不是到货批次），
 * 所以本页不设「批次号必填」，默认列出全部差异行，靠状态与关键字筛选。
 */

export type ArrivalDifferenceStatus = 'OVER' | 'SHORT' | 'RESOLVED';

export interface ArrivalDifferenceRow {
  readonly diffId: string;
  /** 老库 ph：牌号（不是到货批次） */
  readonly batchNo: string;
  readonly purchaseOrderNo: string;
  readonly materialCode: string;
  /** 老库 wlgg：规格 */
  readonly materialName: string;
  readonly unit: string;
  readonly expectedQty: number;
  readonly arrivedQty: number;
  readonly differenceQty: number;
  /** 差异率，百分数（12.5 表示 12.5%） */
  readonly differenceRate: number;
  readonly supplierCode: string;
  readonly status: ArrivalDifferenceStatus;
  readonly resolution: string | null;
}

export type ResolutionCode = 'accept' | 'return' | 'replenish' | 'writeoff';

export interface ResolveDifferencePayload {
  readonly diffId: string;
  readonly resolution: ResolutionCode;
  readonly remark?: string;
}

export interface ResolveDifferenceResult {
  readonly diffId: string;
  readonly resolution: string;
  readonly status: string;
  readonly resolvedAt?: string;
  readonly replayed?: boolean;
}

export interface DifferenceQuery {
  readonly status?: ArrivalDifferenceStatus | 'ALL';
  readonly keyword?: string;
  readonly page?: number;
  readonly pageSize?: number;
}

export interface DifferencePage {
  readonly items: readonly ArrivalDifferenceRow[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
}

export interface ApiErrorShape {
  readonly code: string;
  readonly message: string;
}

export class ApiError extends Error {
  public readonly code: string;
  public readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

export interface HttpClientLike {
  get<T>(path: string, query?: Record<string, string>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

/** 默认基于 fetch 的类型化客户端（接真 API）。 */
export function createFetchHttpClient(baseUrl = ''): HttpClientLike {
  const buildUrl = (path: string, query?: Record<string, string>): string => {
    const url = `${baseUrl}${path}`;
    if (!query) {
      return url;
    }
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== '') {
        params.set(k, v);
      }
    }
    const qs = params.toString();
    return qs.length > 0 ? `${url}?${qs}` : url;
  };

  const parse = async <T,>(res: Response): Promise<T> => {
    const text = await res.text();
    let body: unknown = undefined;
    if (text.length > 0) {
      try {
        body = JSON.parse(text) as unknown;
      } catch {
        body = text;
      }
    }
    if (!res.ok) {
      const err = body as Partial<ApiErrorShape> | undefined;
      throw new ApiError(
        typeof err?.code === 'string' ? err.code : `HTTP_${res.status}`,
        typeof err?.message === 'string' ? err.message : `请求失败(${res.status})`,
        res.status,
      );
    }
    return body as T;
  };

  return {
    async get<T,>(path: string, query?: Record<string, string>): Promise<T> {
      const res = await fetch(buildUrl(path, query), {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      return parse<T>(res);
    },
    async post<T,>(path: string, body: unknown): Promise<T> {
      const res = await fetch(buildUrl(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      return parse<T>(res);
    },
  };
}

/* ------------------------------ 校验层 ------------------------------ */

export interface ValidationResult {
  readonly ok: boolean;
  readonly code?: string;
  readonly message?: string;
}

const STATUS_SET: ReadonlySet<string> = new Set(['ALL', 'OVER', 'SHORT', 'RESOLVED']);
const RESOLUTION_SET: ReadonlySet<string> = new Set(['accept', 'return', 'replenish', 'writeoff']);

export function validateQuery(query: DifferenceQuery): ValidationResult {
  const status = query.status ?? 'ALL';
  if (!STATUS_SET.has(status)) {
    return { ok: false, code: 'INVALID_STATUS', message: `状态取值非法：${status}` };
  }
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) {
    return { ok: false, code: 'INVALID_PAGE', message: 'page 必须为正整数' };
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    return { ok: false, code: 'INVALID_PAGE_SIZE', message: 'pageSize 必须在 1-200 之间' };
  }
  return { ok: true };
}

export function validateResolvePayload(payload: ResolveDifferencePayload): ValidationResult {
  if (typeof payload.diffId !== 'string' || payload.diffId.trim().length === 0) {
    return { ok: false, code: 'INVALID_DIFF_ID', message: '差异ID不能为空' };
  }
  if (!RESOLUTION_SET.has(payload.resolution)) {
    return {
      ok: false,
      code: 'INVALID_RESOLUTION',
      message: '处理结论只能是 accept / return / replenish / writeoff',
    };
  }
  if (payload.remark !== undefined && payload.remark.length > 500) {
    return { ok: false, code: 'INVALID_REMARK', message: '备注长度不能超过500' };
  }
  return { ok: true };
}

/* ------------------------------ 服务层 ------------------------------ */

export interface ArrivalDifferenceService {
  fetchDifferences(query: DifferenceQuery): Promise<DifferencePage>;
  resolveDifference(payload: ResolveDifferencePayload): Promise<ResolveDifferenceResult>;
}

const API_DIFF = '/api/tnet/purchase/arrival-difference';
const API_RESOLVE = '/api/tnet/purchase/arrival-difference/resolve';

export function createArrivalDifferenceService(http: HttpClientLike): ArrivalDifferenceService {
  return {
    async fetchDifferences(query: DifferenceQuery): Promise<DifferencePage> {
      const check = validateQuery(query);
      if (!check.ok) {
        throw new ApiError(check.code ?? 'INVALID_ARG', check.message ?? '参数非法', 400);
      }
      const raw = await http.get<DifferencePage>(API_DIFF, {
        status: query.status ?? 'ALL',
        keyword: query.keyword?.trim() ?? '',
        page: String(query.page ?? 1),
        pageSize: String(query.pageSize ?? 20),
      });
      const items = Array.isArray(raw?.items) ? raw.items : [];
      return {
        items,
        total: typeof raw?.total === 'number' ? raw.total : items.length,
        page: typeof raw?.page === 'number' ? raw.page : (query.page ?? 1),
        pageSize: typeof raw?.pageSize === 'number' ? raw.pageSize : (query.pageSize ?? 20),
      };
    },
    async resolveDifference(payload: ResolveDifferencePayload): Promise<ResolveDifferenceResult> {
      const check = validateResolvePayload(payload);
      if (!check.ok) {
        throw new ApiError(check.code ?? 'INVALID_PAYLOAD', check.message ?? '参数非法', 400);
      }
      return http.post<ResolveDifferenceResult>(API_RESOLVE, {
        diffId: payload.diffId,
        resolution: payload.resolution,
        remark: payload.remark ?? '',
      });
    },
  };
}

export interface PurchaseArrivalDifferenceWorkspaceProps {
  readonly httpClient?: HttpClientLike;
  /** 兼容旧入参：作为初始关键字（采购单号），不是批次号 */
  readonly initialKeyword?: string;
}

const STATUS_LABEL: Record<ArrivalDifferenceStatus, string> = {
  OVER: '超收',
  SHORT: '短收',
  RESOLVED: '已处理',
};

const RESOLUTION_LABEL: Record<ResolutionCode, string> = {
  accept: '接受差异',
  return: '退货',
  replenish: '要求补货',
  writeoff: '核销',
};

export function PurchaseArrivalDifferenceWorkspace(
  props: PurchaseArrivalDifferenceWorkspaceProps,
): React.ReactElement {
  const http = useMemo<HttpClientLike>(
    () => props.httpClient ?? createFetchHttpClient(),
    [props.httpClient],
  );
  const service = useMemo<ArrivalDifferenceService>(
    () => createArrivalDifferenceService(http),
    [http],
  );

  const [keyword, setKeyword] = useState<string>(props.initialKeyword ?? '');
  const [status, setStatus] = useState<ArrivalDifferenceStatus | 'ALL'>('ALL');
  const [page, setPage] = useState<number>(1);
  const pageSize = 20;
  const [data, setData] = useState<DifferencePage>({ items: [], total: 0, page: 1, pageSize });
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [notice, setNotice] = useState<string>('');
  const [submittingId, setSubmittingId] = useState<string>('');

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const result = await service.fetchDifferences({ status, keyword, page, pageSize });
      setData(result);
    } catch (e) {
      setError((e as Error).message || '加载失败');
      setData({ items: [], total: 0, page, pageSize });
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, keyword, service, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleResolve = useCallback(
    async (row: ArrivalDifferenceRow, resolution: ResolutionCode): Promise<void> => {
      setSubmittingId(row.diffId);
      setError('');
      setNotice('');
      try {
        const result = await service.resolveDifference({ diffId: row.diffId, resolution });
        setNotice(
          `差异 ${result.diffId} 已处理为「${RESOLUTION_LABEL[resolution]}」${result.replayed ? '（幂等重放，未重复写入）' : ''}`,
        );
        // 处理完就地回填，不必整表重查（重查会让当前行跳走）
        setData((prev) => ({
          ...prev,
          items: prev.items.map((r) =>
            r.diffId === result.diffId ? { ...r, status: 'RESOLVED', resolution } : r,
          ),
        }));
      } catch (e) {
        setError((e as Error).message || '提交失败');
      } finally {
        setSubmittingId('');
      }
    },
    [service],
  );

  const pendingCount = data.items.filter((r) => r.status !== 'RESOLVED').length;
  const totalPages = Math.max(1, Math.ceil(data.total / Math.max(1, data.pageSize)));

  return (
    <div className="purchase-arrival-difference-workspace" data-testid="purchase-arrival-difference-workspace">
      <ProtoPage
        eyebrow="PUR-07 / 采购到货差异核对"
        title="采购到货差异核对"
        hint={
          <>
            列出「累计收货量 ≠ 订购量」的采购行，逐行定性为超收或短收，并给出处理结论。
            结论会随对账与供应商评价一起归档；同一行重复提交同一结论不会重复记账。
          </>
        }
        tabs={[
          { label: '采购需求分配', path: '/page/purchase-demand-allocation' },
          { label: '采购价格调整', path: '/page/purchase-revision' },
          { label: '采购到货差异（本步骤）', path: '/page/purchase-arrival-difference-workspace', current: true },
          { label: '应付款导入', path: '/page/payable-import' },
        ]}
        steps={[
          { title: '提需求', owner: '需求岗' },
          { title: '比价定标', owner: '采购' },
          { title: '签发下单', owner: '采购主管' },
          { title: '到货验收', owner: '收货岗', state: 'current' },
          { title: '结算付款', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '差异行', value: `${data.total} 行` },
              { label: '本页待处理', value: `${pendingCount} 行`, tone: 'amber' },
              { label: '本页已处理', value: `${data.items.length - pendingCount} 行`, tone: 'green' },
            ]}
          />
        }
      >
        <div className="toolbar">
          <select
          aria-label="差异状态"
          data-testid="status-select"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as ArrivalDifferenceStatus | 'ALL');
            setPage(1);
          }}
        >
          <option value="ALL">全部差异</option>
          <option value="OVER">超收</option>
          <option value="SHORT">短收</option>
          <option value="RESOLVED">已处理</option>
        </select>
        <input
          data-testid="keyword-input"
          type="text"
          aria-label="关键字"
          value={keyword}
          placeholder="采购单号 / 规格"
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <button
          type="button"
          data-testid="load-button"
          disabled={loading}
          onClick={() => {
            void load();
          }}
        >
          {loading ? '加载中…' : '查询'}
        </button>
        <span data-testid="pending-count">
          共 {data.total} 行 · 本页待处理 {pendingCount} 行
        </span>
        </div>

      {error.length > 0 ? (
        <div
          className="purchase-arrival-difference-workspace__error"
          role="alert"
          data-testid="error-banner"
        >
          {error}
        </div>
      ) : null}

      {notice.length > 0 ? (
        <div
          className="purchase-arrival-difference-workspace__notice"
          data-testid="notice-banner"
        >
          {notice}
        </div>
      ) : null}

        <ProtoSection
          title="到货差异清单"
          meta={`共 ${data.total} 行`}
          lead="差异不等于差错：超收要问是不是多发了，短收要问是不是还有一车在路上。定性之后再选接受/补货/退货/核销——这四个动作改的是账，不是纸面结论。"
        >
          <div className="table-scroll">
      <table className="purchase-arrival-difference-workspace__table">
        <thead>
          <tr>
            <th>采购单号</th>
            <th>牌号</th>
            <th>物料编码</th>
            <th>规格</th>
            <th>单位</th>
            <th className="number">订购量</th>
            <th className="number">累计收货</th>
            <th className="number">差异量</th>
            <th className="number">差异率</th>
            <th>供应商</th>
            <th>状态</th>
            <th>处理</th>
          </tr>
        </thead>
        <tbody>
          {data.items.length === 0 ? (
            <tr>
              <td colSpan={12} data-testid="empty-row">
                {loading ? '加载中…' : '暂无到货差异'}
              </td>
            </tr>
          ) : (
            data.items.map((row) => (
              <tr key={row.diffId} data-testid={`row-${row.diffId}`}>
                <td>{row.purchaseOrderNo || '—'}</td>
                <td>{row.batchNo || '—'}</td>
                <td>{row.materialCode || '—'}</td>
                <td>{row.materialName || '—'}</td>
                <td>{row.unit || '—'}</td>
                <td className="number">{row.expectedQty}</td>
                <td className="number">{row.arrivedQty}</td>
                <td className="number">
                  {row.differenceQty > 0 ? `+${row.differenceQty}` : row.differenceQty}
                </td>
                <td className="number">
                  {row.differenceRate > 0 ? `+${row.differenceRate}%` : `${row.differenceRate}%`}
                </td>
                <td>{row.supplierCode || '—'}</td>
                <td>
                  <span className={row.status === 'RESOLVED' ? 'tag-ok' : 'tag-warn'}>
                    {STATUS_LABEL[row.status] ?? row.status}
                  </span>
                  {row.resolution ? `（${RESOLUTION_LABEL[row.resolution as ResolutionCode] ?? row.resolution}）` : ''}
                </td>
                <td>
                  {row.status === 'RESOLVED' ? (
                    <span>—</span>
                  ) : (
                    <>
                      <button
                        type="button"
                        data-testid={`accept-${row.diffId}`}
                        disabled={submittingId === row.diffId}
                        onClick={() => {
                          void handleResolve(row, 'accept');
                        }}
                      >
                        接受
                      </button>
                      <button
                        type="button"
                        data-testid={`replenish-${row.diffId}`}
                        disabled={submittingId === row.diffId}
                        onClick={() => {
                          void handleResolve(row, 'replenish');
                        }}
                      >
                        补货
                      </button>
                      <button
                        type="button"
                        data-testid={`return-${row.diffId}`}
                        disabled={submittingId === row.diffId}
                        onClick={() => {
                          void handleResolve(row, 'return');
                        }}
                      >
                        退货
                      </button>
                      <button
                        type="button"
                        data-testid={`writeoff-${row.diffId}`}
                        disabled={submittingId === row.diffId}
                        onClick={() => {
                          void handleResolve(row, 'writeoff');
                        }}
                      >
                        核销
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
          </div>

      <footer className="pager">
        <button
          type="button"
          disabled={page <= 1 || loading}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {data.total} 行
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
            <strong>差异是事实，处置是决定。</strong> 超收/短收先把差异量算清，再选动作。接受就是认了这个量（数量入账）；补货是等下一车；退货是退回去（库存与应付同步减）；核销是不再追（要有审批依据）。
          </p>
          <p>
            <strong>同一行重复提交同一结论不重复记账。</strong> 反复点「接受」不会把数量加两遍——结论按差异行唯一，改结论才产生新记录。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default PurchaseArrivalDifferenceWorkspace;
