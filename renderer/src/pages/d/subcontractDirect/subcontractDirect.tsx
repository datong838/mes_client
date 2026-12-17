import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * T-D-subcontractDirect
 * 页面：供应商直交加工方（TNET / page 域）
 *
 * 依赖约定：
 *  - T-D2-api-client：类型化 HTTP 客户端接真 API（不 mock）
 *  - T-D1-shell：desktop shell（main/preload）
 *  - T-F1-workbench-home：workbench-home 框架入口
 *  - T-subcontract.dispatch：服务端 dispatch handler
 *
 * 本文件只做渲染层：入参校验 + 编排 + 展示。
 * 数据访问通过注入的 apiClient（类型化 HTTP 客户端）完成，接真 API。
 */

/* ------------------------------------------------------------------ */
/* 类型定义                                                            */
/* ------------------------------------------------------------------ */

export interface SubcontractDirectRow {
  id: string;
  dispatchNo: string;
  supplierCode: string;
  supplierName: string;
  processorCode: string;
  processorName: string;
  materialCode: string;
  materialName: string;
  qty: number;
  unit: string;
  status: 'DRAFT' | 'DISPATCHED' | 'RECEIVED' | 'CLOSED';
  dispatchedAt: string | null;
}

export interface SubcontractDirectQuery {
  keyword?: string;
  status?: SubcontractDirectRow['status'] | 'ALL';
  page: number;
  pageSize: number;
}

export interface SubcontractDirectPageResult {
  rows: SubcontractDirectRow[];
  total: number;
  page: number;
  pageSize: number;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现） */
export interface TypedHttpClient {
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

/* ------------------------------------------------------------------ */
/* 错误码                                                              */
/* ------------------------------------------------------------------ */

export const SubcontractDirectErrorCode = {
  INVALID_QUERY: 'E_INVALID_QUERY',
  INVALID_PAGE: 'E_INVALID_PAGE',
  INVALID_PAGE_SIZE: 'E_INVALID_PAGE_SIZE',
  INVALID_STATUS: 'E_INVALID_STATUS',
  INVALID_IDEMPOTENCY_KEY: 'E_INVALID_IDEMPOTENCY_KEY',
  API_FAILED: 'E_API_FAILED',
} as const;

export type SubcontractDirectErrorCodeType =
  (typeof SubcontractDirectErrorCode)[keyof typeof SubcontractDirectErrorCode];

export class SubcontractDirectError extends Error {
  public readonly code: SubcontractDirectErrorCodeType;
  constructor(code: SubcontractDirectErrorCodeType, message: string) {
    super(message);
    this.name = 'SubcontractDirectError';
    this.code = code;
  }
}

/* ------------------------------------------------------------------ */
/* 常量                                                                */
/* ------------------------------------------------------------------ */

export const SUBCONTRACT_DIRECT_API_BASE = '/api/tnet/subcontract/direct';

export const VALID_STATUSES: ReadonlyArray<SubcontractDirectRow['status']> = [
  'DRAFT',
  'DISPATCHED',
  'RECEIVED',
  'CLOSED',
];

export const STATUS_LABEL: Record<SubcontractDirectRow['status'], string> = {
  DRAFT: '草稿',
  DISPATCHED: '已直交',
  RECEIVED: '加工方已收',
  CLOSED: '已关闭',
};

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 200;

/* ------------------------------------------------------------------ */
/* 入参校验（handler 层职责）                                          */
/* ------------------------------------------------------------------ */

export function validateQuery(input: SubcontractDirectQuery): SubcontractDirectQuery {
  if (input === null || typeof input !== 'object') {
    throw new SubcontractDirectError(
      SubcontractDirectErrorCode.INVALID_QUERY,
      '查询参数必须为对象',
    );
  }
  const page = input.page;
  if (!Number.isInteger(page) || page < 1) {
    throw new SubcontractDirectError(
      SubcontractDirectErrorCode.INVALID_PAGE,
      `page 必须为 >=1 的整数，收到: ${String(page)}`,
    );
  }
  const pageSize = input.pageSize;
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new SubcontractDirectError(
      SubcontractDirectErrorCode.INVALID_PAGE_SIZE,
      `pageSize 必须为 1..${MAX_PAGE_SIZE} 的整数，收到: ${String(pageSize)}`,
    );
  }
  const status = input.status ?? 'ALL';
  if (status !== 'ALL' && !VALID_STATUSES.includes(status)) {
    throw new SubcontractDirectError(
      SubcontractDirectErrorCode.INVALID_STATUS,
      `status 非法: ${String(status)}`,
    );
  }
  const keyword = (input.keyword ?? '').trim();
  return { keyword, status, page, pageSize };
}

export function validateIdempotencyKey(key: string): string {
  const trimmed = (key ?? '').trim();
  if (trimmed.length < 8 || trimmed.length > 128) {
    throw new SubcontractDirectError(
      SubcontractDirectErrorCode.INVALID_IDEMPOTENCY_KEY,
      '幂等键长度必须为 8..128',
    );
  }
  return trimmed;
}

/* ------------------------------------------------------------------ */
/* service 层：接真 API                                                */
/* ------------------------------------------------------------------ */

export async function fetchSubcontractDirectPage(
  client: TypedHttpClient,
  rawQuery: SubcontractDirectQuery,
): Promise<SubcontractDirectPageResult> {
  const query = validateQuery(rawQuery);
  try {
    const result = await client.get<SubcontractDirectPageResult>(
      `${SUBCONTRACT_DIRECT_API_BASE}/page`,
      {
        keyword: query.keyword ? query.keyword : undefined,
        status: query.status === 'ALL' ? undefined : query.status,
        page: query.page,
        pageSize: query.pageSize,
      },
    );
    if (!result || !Array.isArray(result.rows)) {
      throw new SubcontractDirectError(
        SubcontractDirectErrorCode.API_FAILED,
        '接口返回结构非法：缺少 rows',
      );
    }
    return result;
  } catch (err) {
    if (err instanceof SubcontractDirectError) {
      throw err;
    }
    throw new SubcontractDirectError(
      SubcontractDirectErrorCode.API_FAILED,
      `查询供应商直交加工方失败: ${(err as Error).message}`,
    );
  }
}

export async function dispatchSubcontractDirect(
  client: TypedHttpClient,
  id: string,
  idempotencyKey: string,
): Promise<SubcontractDirectRow> {
  const trimmedId = (id ?? '').trim();
  if (trimmedId.length === 0) {
    throw new SubcontractDirectError(
      SubcontractDirectErrorCode.INVALID_QUERY,
      'id 不能为空',
    );
  }
  const key = validateIdempotencyKey(idempotencyKey);
  try {
    return await client.post<SubcontractDirectRow>(
      `${SUBCONTRACT_DIRECT_API_BASE}/${encodeURIComponent(trimmedId)}/dispatch`,
      { idempotencyKey: key },
    );
  } catch (err) {
    if (err instanceof SubcontractDirectError) {
      throw err;
    }
    throw new SubcontractDirectError(
      SubcontractDirectErrorCode.API_FAILED,
      `直交下发失败: ${(err as Error).message}`,
    );
  }
}

/* ------------------------------------------------------------------ */
/* 组件                                                                */
/* ------------------------------------------------------------------ */

export interface SubcontractDirectPageProps {
  /** 由 T-D2-api-client 注入的类型化 HTTP 客户端（接真 API） */
  apiClient: TypedHttpClient;
  /** 初始页码，默认 1 */
  initialPage?: number;
  /** 初始每页条数，默认 20 */
  initialPageSize?: number;
}

export function SubcontractDirectPage(props: SubcontractDirectPageProps): JSX.Element {
  const { apiClient } = props;
  const [keyword, setKeyword] = useState<string>('');
  const [status, setStatus] = useState<SubcontractDirectRow['status'] | 'ALL'>('ALL');
  const [page, setPage] = useState<number>(props.initialPage ?? 1);
  const [pageSize] = useState<number>(props.initialPageSize ?? DEFAULT_PAGE_SIZE);
  const [rows, setRows] = useState<SubcontractDirectRow[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchSubcontractDirectPage(apiClient, {
        keyword,
        status,
        page,
        pageSize,
      });
      setRows(result.rows);
      setTotal(result.total);
    } catch (err) {
      setError((err as Error).message);
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [apiClient, keyword, status, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo<number>(() => {
    if (pageSize <= 0) return 1;
    return Math.max(1, Math.ceil(total / pageSize));
  }, [total, pageSize]);

  const handleDispatch = useCallback(
    async (row: SubcontractDirectRow): Promise<void> => {
      setDispatchingId(row.id);
      setError(null);
      try {
        const idempotencyKey = `${row.id}-${Date.now()}`;
        await dispatchSubcontractDirect(apiClient, row.id, idempotencyKey);
        await load();
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setDispatchingId(null);
      }
    },
    [apiClient, load],
  );

  return (
    <div className="subcontract-direct-page" data-testid="subcontract-direct-page">
      <ProtoPage
        eyebrow="SUB-05 / 供应商直交加工方"
        title="供应商直交加工方"
        hint={
          <>
            供应商把料直接送到加工方、不进我们厂——<strong>货没进厂，责任还在我们账上</strong>。
            直交是最容易被漏记的一环：不登记就等于这批料凭空消失。
          </>
        }
        tabs={[
          { label: '委外加工跟进', path: '/page/subcontract-journey' },
          { label: '委外加工回收', path: '/page/subcontract-return' },
          { label: '回收重量差异', path: '/page/subcontract-difference' },
          { label: '供应商直交（本步骤）', path: '/page/subcontract-direct', current: true },
        ]}
        steps={[
          { title: '委外派发', owner: '计划' },
          { title: '在外加工', owner: '供应商' },
          { title: '分次回收', owner: '收货岗', state: 'current' },
          { title: '差异核对', owner: '委外岗' },
          { title: '结算加工费', owner: '财务' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '直交单', value: `${total} 条` },
              {
                label: '待下发',
                value: `${rows.filter((r) => r.status === 'DRAFT').length} 条`,
                tone: 'amber',
              },
              {
                label: '已下发',
                value: `${rows.filter((r) => r.status !== 'DRAFT').length} 条`,
                tone: 'green',
              },
            ]}
          />
        }
      >
        <div className="toolbar">
          <input
            type="text"
            placeholder="搜索直交单号 / 供应商 / 物料"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
            data-testid="subcontract-direct-keyword"
          />
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as SubcontractDirectRow['status'] | 'ALL');
              setPage(1);
            }}
            data-testid="subcontract-direct-status"
          >
            <option value="ALL">全部状态</option>
            {VALID_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
          <button type="button" onClick={() => void load()} disabled={loading}>
            {loading ? '加载中…' : '刷新'}
          </button>
        </div>

      {error !== null ? (
        <div className="notice" role="alert" data-testid="subcontract-direct-error">
          <span>{error}</span>
        </div>
      ) : null}

        <ProtoSection
          title="直交清单"
          meta={`共 ${total} 条`}
          lead="只有「待下发」的能下发。下发之后责任就转到加工方——这一刻开始，料在外，但账在我们这边。"
        >
          <div className="table-scroll">
      <table className="subcontract-direct-page__table">
        <thead>
          <tr>
            <th>直交单号</th>
            <th>供应商</th>
            <th>加工方</th>
            <th>物料</th>
            <th>数量</th>
            <th>状态</th>
            <th>直交时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && !loading ? (
            <tr>
              <td colSpan={8} data-testid="subcontract-direct-empty">
                暂无数据
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.id} data-testid={`subcontract-direct-row-${row.id}`}>
                <td>{row.dispatchNo}</td>
                <td>{row.supplierName}</td>
                <td>{row.processorName || '来源缺失'}</td>
                <td>{`${row.materialCode} ${row.materialName}`.trim() || '来源缺失'}</td>
                <td>{`${row.qty} ${row.unit}`}</td>
                <td>{STATUS_LABEL[row.status] ?? (row.status || '来源缺失')}</td>
                <td>{row.dispatchedAt ?? '-'}</td>
                <td>
                  <button
                    type="button"
                    disabled={row.status !== 'DRAFT' || dispatchingId === row.id}
                    onClick={() => void handleDispatch(row)}
                  >
                    {dispatchingId === row.id ? '下发中…' : '直交下发'}
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
          </div>

      <footer className="subcontract-direct-page__pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span data-testid="subcontract-direct-pager-info">
          {`第 ${page} / ${totalPages} 页，共 ${total} 条`}
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          下一页
        </button>
      </footer>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>直交不等于不用管。</strong> 货没进我们厂，但责任在我们账上：材料成本、加工费、交期都在我们这边承担。所以结算和追责都要靠这张单。
          </p>
          <p>
            <strong>下发是责任转移点。</strong> 只有「待下发」能下发；下发后料在加工方手里，这期间的损耗要在回收环节核，不能只凭加工方口头说。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default SubcontractDirectPage;
