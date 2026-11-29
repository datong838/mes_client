import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.customerConfirm — 查看客户工程资料
 * 模块 TNET / 域 page
 *
 * 通过 T-D2-api-client 提供的类型化 HTTP 客户端访问真实 API（不 mock）。
 * 页面结构：查询条件区 + 客户工程资料列表 + 详情抽屉。
 */

export interface CustomerProjectDoc {
  id: string;
  customerCode: string;
  customerName: string;
  projectCode: string;
  projectName: string;
  docType: string;
  docNo: string;
  version: string;
  status: 'DRAFT' | 'CONFIRMED' | 'ARCHIVED';
  confirmedBy: string | null;
  confirmedAt: string | null;
  updatedAt: string;
}

export interface CustomerConfirmQuery {
  customerCode?: string;
  projectCode?: string;
  docType?: string;
  status?: CustomerProjectDoc['status'] | '';
  page: number;
  pageSize: number;
}

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ConfirmRequest {
  docId: string;
  requestId: string;
  remark?: string;
}

export interface ConfirmResponse {
  docId: string;
  status: CustomerProjectDoc['status'];
  confirmedAt: string;
  idempotent: boolean;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 实现并注入）。 */
export interface TypedHttpClient {
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export const API_BASE = '/api/tnet/page/customerConfirm';

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

/** 入参校验：查询条件。 */
export function validateQuery(input: Partial<CustomerConfirmQuery>): CustomerConfirmQuery {
  const page = Number(input.page ?? 1);
  const pageSize = Number(input.pageSize ?? 20);
  if (!Number.isInteger(page) || page < 1) {
    throw new ApiError('E_INVALID_PAGE', 'page 必须为 >=1 的整数', 400);
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new ApiError('E_INVALID_PAGE_SIZE', 'pageSize 必须为 1..200 的整数', 400);
  }
  const customerCode = (input.customerCode ?? '').trim();
  const projectCode = (input.projectCode ?? '').trim();
  const docType = (input.docType ?? '').trim();
  if (customerCode.length > 64) {
    throw new ApiError('E_INVALID_CUSTOMER_CODE', 'customerCode 长度不能超过 64', 400);
  }
  if (projectCode.length > 64) {
    throw new ApiError('E_INVALID_PROJECT_CODE', 'projectCode 长度不能超过 64', 400);
  }
  const status = input.status ?? '';
  const allowed: Array<CustomerProjectDoc['status'] | ''> = ['', 'DRAFT', 'CONFIRMED', 'ARCHIVED'];
  if (!allowed.includes(status)) {
    throw new ApiError('E_INVALID_STATUS', 'status 取值非法', 400);
  }
  return { customerCode, projectCode, docType, status, page, pageSize };
}

/** 入参校验：确认提交（含幂等 requestId）。 */
export function validateConfirm(input: Partial<ConfirmRequest>): ConfirmRequest {
  const docId = (input.docId ?? '').trim();
  const requestId = (input.requestId ?? '').trim();
  if (!docId) {
    throw new ApiError('E_INVALID_DOC_ID', 'docId 不能为空', 400);
  }
  if (!requestId) {
    throw new ApiError('E_INVALID_REQUEST_ID', 'requestId 不能为空（幂等键）', 400);
  }
  if (requestId.length > 128) {
    throw new ApiError('E_INVALID_REQUEST_ID', 'requestId 长度不能超过 128', 400);
  }
  const remark = (input.remark ?? '').trim();
  if (remark.length > 500) {
    throw new ApiError('E_INVALID_REMARK', 'remark 长度不能超过 500', 400);
  }
  return { docId, requestId, remark: remark || undefined };
}

/** service：查询客户工程资料。 */
export async function fetchCustomerDocs(
  client: TypedHttpClient,
  query: Partial<CustomerConfirmQuery>,
): Promise<PageResult<CustomerProjectDoc>> {
  const q = validateQuery(query);
  const res = await client.get<PageResult<CustomerProjectDoc>>(`${API_BASE}/list`, {
    customerCode: q.customerCode || undefined,
    projectCode: q.projectCode || undefined,
    docType: q.docType || undefined,
    status: q.status || undefined,
    page: q.page,
    pageSize: q.pageSize,
  });
  if (!res || !Array.isArray(res.items)) {
    throw new ApiError('E_BAD_RESPONSE', '服务端返回格式非法', 502);
  }
  return res;
}

/** service：确认客户工程资料（幂等）。 */
export async function confirmCustomerDoc(
  client: TypedHttpClient,
  input: Partial<ConfirmRequest>,
): Promise<ConfirmResponse> {
  const body = validateConfirm(input);
  const res = await client.post<ConfirmResponse>(`${API_BASE}/confirm`, body);
  if (!res || !res.docId) {
    throw new ApiError('E_BAD_RESPONSE', '服务端返回格式非法', 502);
  }
  return res;
}

/** 生成幂等键（同一页面会话内对同一单据复用）。 */
export function makeRequestId(docId: string, seq: number): string {
  return `cc-${docId}-${seq}`;
}

export interface CustomerConfirmPageProps {
  client: TypedHttpClient;
}

const STATUS_LABEL: Record<CustomerProjectDoc['status'], string> = {
  DRAFT: '草稿',
  CONFIRMED: '已确认',
  ARCHIVED: '已归档',
};

export function CustomerConfirmPage({ client }: CustomerConfirmPageProps): JSX.Element {
  const [customerCode, setCustomerCode] = useState('');
  const [projectCode, setProjectCode] = useState('');
  const [status, setStatus] = useState<CustomerProjectDoc['status'] | ''>('');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const [items, setItems] = useState<CustomerProjectDoc[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<CustomerProjectDoc | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [seq, setSeq] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchCustomerDocs(client, {
        customerCode,
        projectCode,
        status,
        page,
        pageSize,
      });
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      const err = e as ApiError;
      setError(err.message || '加载失败');
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [client, customerCode, projectCode, status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total]);

  const onSearch = useCallback(() => {
    setPage(1);
    void load();
  }, [load]);

  const onConfirm = useCallback(
    async (doc: CustomerProjectDoc) => {
      setSubmitting(true);
      setError(null);
      setNotice(null);
      try {
        const nextSeq = seq + 1;
        setSeq(nextSeq);
        const res = await confirmCustomerDoc(client, {
          docId: doc.id,
          requestId: makeRequestId(doc.id, nextSeq),
        });
        setNotice(res.idempotent ? '该资料已确认（幂等命中）' : '确认成功');
        await load();
      } catch (e) {
        const err = e as ApiError;
        setError(err.message || '确认失败');
      } finally {
        setSubmitting(false);
      }
    },
    [client, seq, load],
  );

  return (
    <div className="page-customer-confirm" data-testid="page-customer-confirm">
      <header className="page-header">
        <h1>查看客户工程资料</h1>
        <p className="page-subtitle">TNET / page / customerConfirm</p>
      </header>

      <section className="query-bar" aria-label="查询条件">
        <label>
          客户编码
          <input
            data-testid="input-customer-code"
            value={customerCode}
            onChange={(e) => setCustomerCode(e.target.value)}
            placeholder="请输入客户编码"
          />
        </label>
        <label>
          工程编码
          <input
            data-testid="input-project-code"
            value={projectCode}
            onChange={(e) => setProjectCode(e.target.value)}
            placeholder="请输入工程编码"
          />
        </label>
        <label>
          状态
          <select
            data-testid="select-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as CustomerProjectDoc['status'] | '')}
          >
            <option value="">全部</option>
            <option value="DRAFT">草稿</option>
            <option value="CONFIRMED">已确认</option>
            <option value="ARCHIVED">已归档</option>
          </select>
        </label>
        <button type="button" data-testid="btn-search" onClick={onSearch} disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </section>

      {error ? (
        <div className="alert alert-error" role="alert" data-testid="error-banner">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="alert alert-info" role="status" data-testid="notice-banner">
          {notice}
        </div>
      ) : null}

      <section className="table-wrap">
        <table data-testid="doc-table">
          <thead>
            <tr>
              <th>客户</th>
              <th>工程</th>
              <th>资料类型</th>
              <th>资料编号</th>
              <th>版本</th>
              <th>状态</th>
              <th>更新时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && !loading ? (
              <tr>
                <td colSpan={8} className="empty">
                  暂无数据
                </td>
              </tr>
            ) : null}
            {items.map((doc) => (
              <tr key={doc.id} data-testid={`row-${doc.id}`}>
                <td>
                  {doc.customerName}（{doc.customerCode}）
                </td>
                <td>
                  {doc.projectName}（{doc.projectCode}）
                </td>
                <td>{doc.docType}</td>
                <td>{doc.docNo}</td>
                <td>{doc.version}</td>
                <td>{STATUS_LABEL[doc.status]}</td>
                <td>{doc.updatedAt}</td>
                <td>
                  <button type="button" onClick={() => setSelected(doc)} data-testid={`btn-view-${doc.id}`}>
                    查看
                  </button>
                  <button
                    type="button"
                    onClick={() => void onConfirm(doc)}
                    disabled={submitting || doc.status === 'CONFIRMED' || doc.status === 'ARCHIVED'}
                    data-testid={`btn-confirm-${doc.id}`}
                  >
                    确认
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <footer className="pager">
        <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1 || loading}>
          上一页
        </button>
        <span data-testid="pager-info">
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button
          type="button"
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={page >= totalPages || loading}
        >
          下一页
        </button>
      </footer>

      {selected ? (
        <aside className="detail-drawer" data-testid="detail-drawer" aria-label="资料详情">
          <h2>资料详情</h2>
          <dl>
            <dt>客户</dt>
            <dd>
              {selected.customerName}（{selected.customerCode}）
            </dd>
            <dt>工程</dt>
            <dd>
              {selected.projectName}（{selected.projectCode}）
            </dd>
            <dt>资料类型</dt>
            <dd>{selected.docType}</dd>
            <dt>资料编号</dt>
            <dd>{selected.docNo}</dd>
            <dt>版本</dt>
            <dd>{selected.version}</dd>
            <dt>状态</dt>
            <dd>{STATUS_LABEL[selected.status]}</dd>
            <dt>确认人</dt>
            <dd>{selected.confirmedBy ?? '-'}</dd>
            <dt>确认时间</dt>
            <dd>{selected.confirmedAt ?? '-'}</dd>
          </dl>
          <button type="button" onClick={() => setSelected(null)} data-testid="btn-close-detail">
            关闭
          </button>
        </aside>
      ) : null}
    </div>
  );
}

export default CustomerConfirmPage;
