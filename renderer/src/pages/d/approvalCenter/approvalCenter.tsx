import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-approvalCenter —— 待我审阅 页面
 *
 * 依赖约定：
 *  - T-D2-api-client: 类型化 HTTP 客户端接真 API（通过注入的 apiClient 使用，不 mock）
 *  - T-D1-shell: desktop shell（main/preload）
 *  - T-F1-workbench-home: workbench-home 框架入口
 *
 * 本文件同时包含：
 *  - 输入校验（validateQuery / validateDecision）
 *  - 业务编排（service 层：loadPendingApprovals / submitDecision）
 *  - 数据访问（repo 层：通过注入的 ApiClient 发起真实 HTTP 请求）
 *  - 视图组件（ApprovalCenterPage）
 */

/* ------------------------------------------------------------------ */
/* 类型定义                                                            */
/* ------------------------------------------------------------------ */

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface ApprovalItem {
  id: string;
  title: string;
  applicant: string;
  submittedAt: string;
  amount?: number;
  status: ApprovalStatus;
}

export interface ApprovalPageQuery {
  page: number;
  pageSize: number;
  keyword?: string;
}

export interface ApprovalPageResult {
  items: ApprovalItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApprovalDecision {
  id: string;
  action: 'approve' | 'reject';
  comment?: string;
}

export interface ApprovalDecisionResult {
  id: string;
  status: ApprovalStatus;
  decidedAt: string;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现）。 */
export interface ApiClient {
  get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

/* ------------------------------------------------------------------ */
/* 错误码                                                              */
/* ------------------------------------------------------------------ */

export const ApprovalErrorCode = {
  INVALID_QUERY: 'E_INVALID_QUERY',
  INVALID_DECISION: 'E_INVALID_DECISION',
  DUPLICATE_DECISION: 'E_DUPLICATE_DECISION',
  NETWORK: 'E_NETWORK',
} as const;

export type ApprovalErrorCodeType =
  (typeof ApprovalErrorCode)[keyof typeof ApprovalErrorCode];

export class ApprovalError extends Error {
  public readonly code: ApprovalErrorCodeType;

  constructor(code: ApprovalErrorCodeType, message: string) {
    super(message);
    this.name = 'ApprovalError';
    this.code = code;
  }
}

/* ------------------------------------------------------------------ */
/* 输入校验                                                            */
/* ------------------------------------------------------------------ */

export function validateQuery(input: unknown): ApprovalPageQuery {
  if (typeof input !== 'object' || input === null) {
    throw new ApprovalError(ApprovalErrorCode.INVALID_QUERY, '查询参数必须是对象');
  }
  const raw = input as Record<string, unknown>;
  const page = raw.page;
  const pageSize = raw.pageSize;
  if (typeof page !== 'number' || !Number.isInteger(page) || page < 1) {
    throw new ApprovalError(ApprovalErrorCode.INVALID_QUERY, 'page 必须是 >=1 的整数');
  }
  if (typeof pageSize !== 'number' || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new ApprovalError(ApprovalErrorCode.INVALID_QUERY, 'pageSize 必须是 1..200 的整数');
  }
  let keyword: string | undefined;
  if (raw.keyword !== undefined && raw.keyword !== null) {
    if (typeof raw.keyword !== 'string') {
      throw new ApprovalError(ApprovalErrorCode.INVALID_QUERY, 'keyword 必须是字符串');
    }
    const trimmed = raw.keyword.trim();
    keyword = trimmed.length > 0 ? trimmed : undefined;
  }
  return keyword === undefined ? { page, pageSize } : { page, pageSize, keyword };
}

export function validateDecision(input: unknown): ApprovalDecision {
  if (typeof input !== 'object' || input === null) {
    throw new ApprovalError(ApprovalErrorCode.INVALID_DECISION, '审批参数必须是对象');
  }
  const raw = input as Record<string, unknown>;
  if (typeof raw.id !== 'string' || raw.id.trim().length === 0) {
    throw new ApprovalError(ApprovalErrorCode.INVALID_DECISION, 'id 不能为空');
  }
  if (raw.action !== 'approve' && raw.action !== 'reject') {
    throw new ApprovalError(ApprovalErrorCode.INVALID_DECISION, 'action 必须是 approve 或 reject');
  }
  let comment: string | undefined;
  if (raw.comment !== undefined && raw.comment !== null) {
    if (typeof raw.comment !== 'string') {
      throw new ApprovalError(ApprovalErrorCode.INVALID_DECISION, 'comment 必须是字符串');
    }
    const trimmed = raw.comment.trim();
    if (trimmed.length > 500) {
      throw new ApprovalError(ApprovalErrorCode.INVALID_DECISION, 'comment 长度不能超过 500');
    }
    comment = trimmed.length > 0 ? trimmed : undefined;
  }
  return comment === undefined
    ? { id: raw.id.trim(), action: raw.action }
    : { id: raw.id.trim(), action: raw.action, comment };
}

/* ------------------------------------------------------------------ */
/* repo 层：真实 HTTP 数据访问                                          */
/* ------------------------------------------------------------------ */

export interface ApprovalRepo {
  fetchPage(query: ApprovalPageQuery): Promise<ApprovalPageResult>;
  submitDecision(decision: ApprovalDecision): Promise<ApprovalDecisionResult>;
}

export function createApprovalRepo(api: ApiClient): ApprovalRepo {
  return {
    async fetchPage(query: ApprovalPageQuery): Promise<ApprovalPageResult> {
      const params: Record<string, string | number | undefined> = {
        page: query.page,
        pageSize: query.pageSize,
      };
      if (query.keyword !== undefined) {
        params.keyword = query.keyword;
      }
      const res = await api.get<ApprovalPageResult>('/tnet/page/approvalCenter/pending', params);
      return res;
    },
    async submitDecision(decision: ApprovalDecision): Promise<ApprovalDecisionResult> {
      const res = await api.post<ApprovalDecisionResult>('/tnet/page/approvalCenter/decision', decision);
      return res;
    },
  };
}

/* ------------------------------------------------------------------ */
/* service 层：业务编排 + 幂等保护                                      */
/* ------------------------------------------------------------------ */

export interface ApprovalService {
  loadPendingApprovals(input: unknown): Promise<ApprovalPageResult>;
  decide(input: unknown): Promise<ApprovalDecisionResult>;
}

export function createApprovalService(repo: ApprovalRepo): ApprovalService {
  const decided = new Set<string>();

  return {
    async loadPendingApprovals(input: unknown): Promise<ApprovalPageResult> {
      const query = validateQuery(input);
      try {
        return await repo.fetchPage(query);
      } catch (err) {
        if (err instanceof ApprovalError) {
          throw err;
        }
        const message = err instanceof Error ? err.message : '网络请求失败';
        throw new ApprovalError(ApprovalErrorCode.NETWORK, message);
      }
    },

    async decide(input: unknown): Promise<ApprovalDecisionResult> {
      const decision = validateDecision(input);
      const key = `${decision.id}:${decision.action}`;
      if (decided.has(key)) {
        throw new ApprovalError(
          ApprovalErrorCode.DUPLICATE_DECISION,
          `单据 ${decision.id} 已提交过 ${decision.action} 操作`,
        );
      }
      try {
        const result = await repo.submitDecision(decision);
        decided.add(key);
        return result;
      } catch (err) {
        if (err instanceof ApprovalError) {
          throw err;
        }
        const message = err instanceof Error ? err.message : '网络请求失败';
        throw new ApprovalError(ApprovalErrorCode.NETWORK, message);
      }
    },
  };
}

/* ------------------------------------------------------------------ */
/* 视图组件                                                            */
/* ------------------------------------------------------------------ */

export interface ApprovalCenterPageProps {
  apiClient: ApiClient;
}

export function ApprovalCenterPage(props: ApprovalCenterPageProps): JSX.Element {
  const service = useMemo(() => createApprovalService(createApprovalRepo(props.apiClient)), [props.apiClient]);

  const [items, setItems] = useState<ApprovalItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(20);
  const [keyword, setKeyword] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [notice, setNotice] = useState<string>('');

  const load = useCallback(
    async (targetPage: number, targetKeyword: string): Promise<void> => {
      setLoading(true);
      setError('');
      try {
        const result = await service.loadPendingApprovals({
          page: targetPage,
          pageSize,
          keyword: targetKeyword,
        });
        setItems(result.items);
        setTotal(result.total);
      } catch (err) {
        const message = err instanceof Error ? err.message : '加载失败';
        setError(message);
      } finally {
        setLoading(false);
      }
    },
    [pageSize, service],
  );

  useEffect(() => {
    void load(page, keyword);
  }, [load, page, keyword]);

  const handleDecide = useCallback(
    async (id: string, action: 'approve' | 'reject'): Promise<void> => {
      setError('');
      setNotice('');
      try {
        await service.decide({ id, action });
        setNotice(`单据 ${id} 已${action === 'approve' ? '通过' : '驳回'}`);
        await load(page, keyword);
      } catch (err) {
        const message = err instanceof Error ? err.message : '操作失败';
        setError(message);
      }
    },
    [keyword, load, page, service],
  );

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="approval-center" data-testid="approval-center-page">
      <header className="approval-center__header">
        <h1>待我审阅</h1>
        <div className="approval-center__search">
          <input
            type="text"
            placeholder="搜索标题 / 申请人"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
            data-testid="approval-search-input"
          />
        </div>
      </header>

      {error !== '' && (
        <div className="approval-center__error" role="alert" data-testid="approval-error">
          {error}
        </div>
      )}
      {notice !== '' && (
        <div className="approval-center__notice" data-testid="approval-notice">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="approval-center__loading" data-testid="approval-loading">
          加载中…
        </div>
      ) : items.length === 0 ? (
        <div className="approval-center__empty" data-testid="approval-empty">
          暂无待审阅单据
        </div>
      ) : (
        <table className="approval-center__table" data-testid="approval-table">
          <thead>
            <tr>
              <th>标题</th>
              <th>申请人</th>
              <th>提交时间</th>
              <th>金额</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} data-testid={`approval-row-${item.id}`}>
                <td>{item.title}</td>
                <td>{item.applicant}</td>
                <td>{item.submittedAt}</td>
                <td>{item.amount === undefined ? '-' : item.amount.toFixed(2)}</td>
                <td>
                  <button
                    type="button"
                    onClick={() => {
                      void handleDecide(item.id, 'approve');
                    }}
                    data-testid={`approve-${item.id}`}
                  >
                    通过
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void handleDecide(item.id, 'reject');
                    }}
                    data-testid={`reject-${item.id}`}
                  >
                    驳回
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <footer className="approval-center__pager">
        <button
          type="button"
          disabled={page <= 1 || loading}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          data-testid="approval-prev"
        >
          上一页
        </button>
        <span data-testid="approval-page-info">
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
          data-testid="approval-next"
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default ApprovalCenterPage;
