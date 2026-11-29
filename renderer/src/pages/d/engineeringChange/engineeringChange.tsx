import React, { useCallback, useEffect, useMemo, useState } from 'react';

export type EngineeringChangeStatus = 'draft' | 'reviewing' | 'approved' | 'released' | 'rejected';

export interface EngineeringChangeItem {
  id: string;
  changeNo: string;
  title: string;
  status: EngineeringChangeStatus;
  bomRevisionId: string;
  substitutePartNo: string | null;
  applicableScope: string;
  effectiveDate: string | null;
  updatedAt: string;
}

export interface EngineeringChangeListQuery {
  keyword?: string;
  status?: EngineeringChangeStatus | 'all';
  page?: number;
  pageSize?: number;
}

export interface EngineeringChangeListResult {
  items: EngineeringChangeItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface EngineeringChangeApi {
  list(query: EngineeringChangeListQuery): Promise<EngineeringChangeListResult>;
  submit(payload: { changeNo: string; title: string; bomRevisionId: string }): Promise<EngineeringChangeItem>;
}

export interface EngineeringChangePageProps {
  api: EngineeringChangeApi;
  initialQuery?: EngineeringChangeListQuery;
}

export const ENGINEERING_CHANGE_ERROR_CODES = {
  INVALID_QUERY: 'E_INVALID_QUERY',
  INVALID_PAYLOAD: 'E_INVALID_PAYLOAD',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  API_FAILURE: 'E_API_FAILURE',
} as const;

export type EngineeringChangeErrorCode =
  (typeof ENGINEERING_CHANGE_ERROR_CODES)[keyof typeof ENGINEERING_CHANGE_ERROR_CODES];

export class EngineeringChangeError extends Error {
  readonly code: EngineeringChangeErrorCode;

  constructor(code: EngineeringChangeErrorCode, message: string) {
    super(message);
    this.name = 'EngineeringChangeError';
    this.code = code;
  }
}

const STATUS_VALUES: readonly EngineeringChangeStatus[] = [
  'draft',
  'reviewing',
  'approved',
  'released',
  'rejected',
];

const STATUS_LABELS: Record<EngineeringChangeStatus, string> = {
  draft: '草稿',
  reviewing: '评审中',
  approved: '已批准',
  released: '已发布',
  rejected: '已驳回',
};

const DEFAULT_PAGE_SIZE = 20;

export function validateListQuery(query: EngineeringChangeListQuery): EngineeringChangeListQuery {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
  if (!Number.isInteger(page) || page < 1) {
    throw new EngineeringChangeError(ENGINEERING_CHANGE_ERROR_CODES.INVALID_QUERY, 'page 必须为正整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new EngineeringChangeError(
      ENGINEERING_CHANGE_ERROR_CODES.INVALID_QUERY,
      'pageSize 必须为 1-200 的整数',
    );
  }
  if (query.status !== undefined && query.status !== 'all' && !STATUS_VALUES.includes(query.status)) {
    throw new EngineeringChangeError(ENGINEERING_CHANGE_ERROR_CODES.INVALID_QUERY, 'status 非法');
  }
  const keyword = query.keyword?.trim();
  return {
    keyword: keyword && keyword.length > 0 ? keyword : undefined,
    status: query.status ?? 'all',
    page,
    pageSize,
  };
}

export function validateSubmitPayload(payload: {
  changeNo: string;
  title: string;
  bomRevisionId: string;
}): { changeNo: string; title: string; bomRevisionId: string } {
  const changeNo = payload.changeNo?.trim() ?? '';
  const title = payload.title?.trim() ?? '';
  const bomRevisionId = payload.bomRevisionId?.trim() ?? '';
  if (changeNo.length === 0) {
    throw new EngineeringChangeError(ENGINEERING_CHANGE_ERROR_CODES.INVALID_PAYLOAD, 'changeNo 不能为空');
  }
  if (title.length === 0) {
    throw new EngineeringChangeError(ENGINEERING_CHANGE_ERROR_CODES.INVALID_PAYLOAD, 'title 不能为空');
  }
  if (bomRevisionId.length === 0) {
    throw new EngineeringChangeError(
      ENGINEERING_CHANGE_ERROR_CODES.INVALID_PAYLOAD,
      'bomRevisionId 不能为空',
    );
  }
  return { changeNo, title, bomRevisionId };
}

export function EngineeringChangePage(props: EngineeringChangePageProps): JSX.Element {
  const { api, initialQuery } = props;
  const [keyword, setKeyword] = useState<string>(initialQuery?.keyword ?? '');
  const [status, setStatus] = useState<EngineeringChangeStatus | 'all'>(initialQuery?.status ?? 'all');
  const [page, setPage] = useState<number>(initialQuery?.page ?? 1);
  const [items, setItems] = useState<EngineeringChangeItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);

  const pageSize = initialQuery?.pageSize ?? DEFAULT_PAGE_SIZE;

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const query = validateListQuery({ keyword, status, page, pageSize });
      const result = await api.list(query);
      setItems(result.items);
      setTotal(result.total);
    } catch (err) {
      if (err instanceof EngineeringChangeError) {
        setError(`${err.code}: ${err.message}`);
      } else {
        setError(`${ENGINEERING_CHANGE_ERROR_CODES.API_FAILURE}: ${(err as Error).message}`);
      }
    } finally {
      setLoading(false);
    }
  }, [api, keyword, status, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = useCallback(async (): Promise<void> => {
    if (submitting) {
      setSubmitMessage(`${ENGINEERING_CHANGE_ERROR_CODES.DUPLICATE_SUBMIT}: 提交进行中，请勿重复提交`);
      return;
    }
    setSubmitting(true);
    setSubmitMessage(null);
    try {
      const payload = validateSubmitPayload({
        changeNo: `EC-${Date.now()}`,
        title: keyword.trim().length > 0 ? keyword.trim() : '新建工程变更',
        bomRevisionId: 'BOM-REV-DEFAULT',
      });
      const created = await api.submit(payload);
      setSubmitMessage(`已提交：${created.changeNo}`);
      await load();
    } catch (err) {
      if (err instanceof EngineeringChangeError) {
        setSubmitMessage(`${err.code}: ${err.message}`);
      } else {
        setSubmitMessage(`${ENGINEERING_CHANGE_ERROR_CODES.API_FAILURE}: ${(err as Error).message}`);
      }
    } finally {
      setSubmitting(false);
    }
  }, [api, keyword, load, submitting]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  return (
    <div className="engineering-change-page" data-testid="engineering-change-page">
      <header className="engineering-change-page__header">
        <h1>工程变更、替代与适用范围</h1>
        <p className="engineering-change-page__subtitle">
          管理工程变更单、替代料关系与 BOM 修订适用范围
        </p>
      </header>

      <section className="engineering-change-page__filters" aria-label="筛选">
        <label>
          关键字
          <input
            type="text"
            value={keyword}
            placeholder="变更单号 / 标题"
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label>
          状态
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as EngineeringChangeStatus | 'all');
              setPage(1);
            }}
          >
            <option value="all">全部</option>
            {STATUS_VALUES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
        <button type="button" onClick={() => void handleSubmit()} disabled={submitting}>
          {submitting ? '提交中…' : '新建变更'}
        </button>
      </section>

      {error !== null ? (
        <div className="engineering-change-page__error" role="alert">
          {error}
        </div>
      ) : null}
      {submitMessage !== null ? (
        <div className="engineering-change-page__notice" role="status">
          {submitMessage}
        </div>
      ) : null}

      <table className="engineering-change-page__table">
        <thead>
          <tr>
            <th>变更单号</th>
            <th>标题</th>
            <th>状态</th>
            <th>BOM 修订</th>
            <th>替代料</th>
            <th>适用范围</th>
            <th>生效日期</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={8} className="engineering-change-page__empty">
                {loading ? '加载中…' : '暂无工程变更数据'}
              </td>
            </tr>
          ) : (
            items.map((item) => (
              <tr key={item.id} data-testid={`ec-row-${item.id}`}>
                <td>{item.changeNo}</td>
                <td>{item.title}</td>
                <td>{STATUS_LABELS[item.status] ?? item.status}</td>
                <td>{item.bomRevisionId}</td>
                <td>{item.substitutePartNo ?? '-'}</td>
                <td>{item.applicableScope}</td>
                <td>{item.effectiveDate ?? '-'}</td>
                <td>{item.updatedAt}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <footer className="engineering-change-page__pager">
        <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {total} 条
        </span>
        <button
          type="button"
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={page >= totalPages}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default EngineeringChangePage;
