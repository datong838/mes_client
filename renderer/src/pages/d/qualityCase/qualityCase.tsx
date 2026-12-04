import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * D.page.qualityCase (模块 TNET, 域 page)
 *
 * 客诉质量案例页面。
 * - 通过类型化 HTTP 客户端 (T-D2-api-client) 接真 API，不 mock。
 * - 页面结构对齐原型对应域：列表 + 详情 + 关闭动作。
 * - 关闭动作调用 T-qualityCase.close 后端接口。
 */

export interface QualityCaseItem {
  id: string;
  caseNo: string;
  title: string;
  consumerName: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'CLOSED';
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  createdAt: string;
  closedAt?: string | null;
}

export interface QualityCaseListResponse {
  items: QualityCaseItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CloseQualityCaseRequest {
  caseId: string;
  closeReason: string;
}

export interface CloseQualityCaseResponse {
  caseId: string;
  status: 'CLOSED';
  closedAt: string;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现）。 */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export interface QualityCasePageProps {
  /** 注入的类型化 HTTP 客户端，接真 API。 */
  http: HttpClient;
  /** 列表接口路径，默认 /api/quality/cases */
  listPath?: string;
  /** 关闭接口路径，默认 /api/qualityCase/close */
  closePath?: string;
  /** 每页条数，默认 20 */
  pageSize?: number;
}

export type PageErrorCode =
  | 'INVALID_QUERY'
  | 'INVALID_CLOSE_INPUT'
  | 'DUPLICATE_CLOSE'
  | 'NETWORK_ERROR';

export interface PageError {
  code: PageErrorCode;
  message: string;
}

const DEFAULT_LIST_PATH = '/api/quality/cases';
const DEFAULT_CLOSE_PATH = '/api/qualityCase/close';
const DEFAULT_PAGE_SIZE = 20;

function validateQuery(page: number, pageSize: number): PageError | null {
  if (!Number.isInteger(page) || page < 1) {
    return { code: 'INVALID_QUERY', message: '页码必须为大于等于 1 的整数' };
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    return { code: 'INVALID_QUERY', message: '每页条数必须为 1-200 的整数' };
  }
  return null;
}

export function validateCloseInput(input: CloseQualityCaseRequest): PageError | null {
  if (!input || typeof input.caseId !== 'string' || input.caseId.trim().length === 0) {
    return { code: 'INVALID_CLOSE_INPUT', message: '案例 ID 不能为空' };
  }
  if (typeof input.closeReason !== 'string' || input.closeReason.trim().length < 2) {
    return { code: 'INVALID_CLOSE_INPUT', message: '关闭原因至少 2 个字符' };
  }
  return null;
}

function toPageError(err: unknown): PageError {
  if (err && typeof err === 'object' && 'code' in err && 'message' in err) {
    const e = err as { code: unknown; message: unknown };
    if (typeof e.code === 'string' && typeof e.message === 'string') {
      return { code: e.code as PageErrorCode, message: e.message };
    }
  }
  return { code: 'NETWORK_ERROR', message: err instanceof Error ? err.message : '网络请求失败' };
}

export const QualityCasePage: React.FC<QualityCasePageProps> = ({
  http,
  listPath = DEFAULT_LIST_PATH,
  closePath = DEFAULT_CLOSE_PATH,
  pageSize = DEFAULT_PAGE_SIZE,
}) => {
  const [items, setItems] = useState<QualityCaseItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<PageError | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [closeReason, setCloseReason] = useState<string>('');
  const [closing, setClosing] = useState<boolean>(false);
  const [closedIds, setClosedIds] = useState<Record<string, true>>({});

  const load = useCallback(
    async (targetPage: number) => {
      const invalid = validateQuery(targetPage, pageSize);
      if (invalid) {
        setError(invalid);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const res = await http.get<QualityCaseListResponse>(listPath, {
          page: targetPage,
          pageSize,
        });
        setItems(Array.isArray(res.items) ? res.items : []);
        setTotal(typeof res.total === 'number' ? res.total : 0);
      } catch (err) {
        setError(toPageError(err));
      } finally {
        setLoading(false);
      }
    },
    [http, listPath, pageSize],
  );

  useEffect(() => {
    void load(page);
  }, [load, page]);

  const selected = useMemo(
    () => items.find((it) => it.id === selectedId) ?? null,
    [items, selectedId],
  );

  const handleClose = useCallback(async () => {
    if (!selected) {
      setError({ code: 'INVALID_CLOSE_INPUT', message: '请先选择要关闭的案例' });
      return;
    }
    const input: CloseQualityCaseRequest = { caseId: selected.id, closeReason };
    const invalid = validateCloseInput(input);
    if (invalid) {
      setError(invalid);
      return;
    }
    if (closedIds[selected.id] || selected.status === 'CLOSED') {
      setError({ code: 'DUPLICATE_CLOSE', message: '该案例已关闭，请勿重复提交' });
      return;
    }
    setClosing(true);
    setError(null);
    try {
      const res = await http.post<CloseQualityCaseResponse>(closePath, input);
      setClosedIds((prev) => ({ ...prev, [res.caseId]: true }));
      setItems((prev) =>
        prev.map((it) =>
          it.id === res.caseId ? { ...it, status: 'CLOSED', closedAt: res.closedAt } : it,
        ),
      );
      setCloseReason('');
    } catch (err) {
      setError(toPageError(err));
    } finally {
      setClosing(false);
    }
  }, [selected, closeReason, closedIds, http, closePath]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="page-quality-case" data-testid="page-quality-case">
      <header className="page-quality-case__header">
        <h1>客诉质量案例</h1>
        <span className="page-quality-case__total" data-testid="qc-total">
          共 {total} 条
        </span>
      </header>

      {error ? (
        <div className="page-quality-case__error" role="alert" data-testid="qc-error">
          [{error.code}] {error.message}
        </div>
      ) : null}

      <section className="page-quality-case__list">
        {loading ? (
          <div data-testid="qc-loading">加载中…</div>
        ) : items.length === 0 ? (
          <div data-testid="qc-empty">暂无客诉案例</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>案例编号</th>
                <th>标题</th>
                <th>客户</th>
                <th>严重度</th>
                <th>状态</th>
                <th>创建时间</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr
                  key={it.id}
                  data-testid={`qc-row-${it.id}`}
                  className={it.id === selectedId ? 'is-selected' : undefined}
                  onClick={() => setSelectedId(it.id)}
                >
                  <td>{it.caseNo}</td>
                  <td>{it.title}</td>
                  <td>{it.consumerName}</td>
                  <td>{it.severity}</td>
                  <td>{statusLabel(it.status)}</td>
                  <td>{it.createdAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <nav className="page-quality-case__pager">
        <button
          type="button"
          disabled={page <= 1 || loading}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          上一页
        </button>
        <span data-testid="qc-page">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </nav>

      <section className="page-quality-case__detail">
        <h2>案例详情</h2>
        {selected ? (
          <div data-testid="qc-detail">
            <p>编号：{selected.caseNo}</p>
            <p>标题：{selected.title}</p>
            <p>客户：{selected.consumerName}</p>
            <p>状态：{statusLabel(selected.status)}</p>
            <p>创建时间：{selected.createdAt}</p>
            {selected.closedAt ? <p>关闭时间：{selected.closedAt}</p> : null}
            <label>
              关闭原因
              <textarea
                data-testid="qc-close-reason"
                value={closeReason}
                onChange={(e) => setCloseReason(e.target.value)}
                disabled={selected.status === 'CLOSED' || closing}
              />
            </label>
            <button
              type="button"
              data-testid="qc-close-btn"
              disabled={selected.status === 'CLOSED' || closing}
              onClick={() => void handleClose()}
            >
              {closing ? '提交中…' : '关闭案例'}
            </button>
          </div>
        ) : (
          <div data-testid="qc-detail-empty">请选择左侧案例查看详情</div>
        )}
      </section>
    </div>
  );
};

export default QualityCasePage;
