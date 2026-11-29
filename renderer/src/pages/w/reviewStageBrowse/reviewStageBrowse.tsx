import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * W.page.reviewStageBrowse
 * 按业务阶段浏览评审（TNET / page 域）。
 *
 * 该页面通过类型化 HTTP 客户端（T-D2-api-client）访问真实 API，
 * 不进行任何 mock。页面挂载在 W1 shell 内，可被 workbench-home 路由访问。
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export interface ReviewStage {
  /** 阶段编码，例如 DRAFT / REVIEWING / APPROVED / ARCHIVED */
  code: string;
  /** 阶段展示名 */
  name: string;
  /** 该阶段下的评审数量 */
  count: number;
}

export interface ReviewItem {
  id: string;
  title: string;
  stageCode: string;
  owner: string;
  updatedAt: string;
}

export interface ReviewStageBrowseResponse {
  stages: ReviewStage[];
  items: ReviewItem[];
  total: number;
}

/** 类型化 HTTP 客户端的最小契约（由 T-D2-api-client 提供）。 */
export interface ApiClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
}

/** 页面错误码。 */
export type ReviewStageBrowseErrorCode =
  | 'INVALID_STAGE'
  | 'INVALID_PAGE'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export interface ReviewStageBrowseError {
  code: ReviewStageBrowseErrorCode;
  message: string;
}

// ---------------------------------------------------------------------------
// 输入校验（handler 层职责）
// ---------------------------------------------------------------------------

export const PAGE_SIZE = 20;

const STAGE_CODE_PATTERN = /^[A-Z][A-Z0-9_]{0,31}$/;

export interface BrowseQuery {
  stageCode: string;
  page: number;
  pageSize: number;
}

export type ValidationResult =
  | { ok: true; value: BrowseQuery }
  | { ok: false; error: ReviewStageBrowseError };

/**
 * 校验浏览入参。stageCode 必须符合阶段编码规则，page 必须为正整数。
 */
export function validateBrowseQuery(input: {
  stageCode: string;
  page: number;
}): ValidationResult {
  const stageCode = typeof input.stageCode === 'string' ? input.stageCode.trim() : '';
  if (!STAGE_CODE_PATTERN.test(stageCode)) {
    return {
      ok: false,
      error: {
        code: 'INVALID_STAGE',
        message: `非法的阶段编码: ${String(input.stageCode)}`,
      },
    };
  }
  const page = input.page;
  if (!Number.isInteger(page) || page < 1) {
    return {
      ok: false,
      error: {
        code: 'INVALID_PAGE',
        message: `非法的页码: ${String(input.page)}`,
      },
    };
  }
  return { ok: true, value: { stageCode, page, pageSize: PAGE_SIZE } };
}

// ---------------------------------------------------------------------------
// service 层：调用真实 API
// ---------------------------------------------------------------------------

export const REVIEW_STAGE_BROWSE_PATH = '/api/tnet/review-stage/browse';

export async function fetchReviewStageBrowse(
  client: ApiClient,
  query: BrowseQuery,
): Promise<ReviewStageBrowseResponse> {
  const raw = await client.get<ReviewStageBrowseResponse>(REVIEW_STAGE_BROWSE_PATH, {
    stageCode: query.stageCode,
    page: query.page,
    pageSize: query.pageSize,
  });
  if (!raw || !Array.isArray(raw.stages) || !Array.isArray(raw.items)) {
    throw new Error('服务端返回结构非法');
  }
  return raw;
}

// ---------------------------------------------------------------------------
// 幂等：同一 (stageCode, page) 的并发请求合并
// ---------------------------------------------------------------------------

export class BrowseRequestDeduper {
  private readonly inflight = new Map<string, Promise<ReviewStageBrowseResponse>>();

  run(
    key: string,
    task: () => Promise<ReviewStageBrowseResponse>,
  ): Promise<ReviewStageBrowseResponse> {
    const existing = this.inflight.get(key);
    if (existing) {
      return existing;
    }
    const promise = task().finally(() => {
      this.inflight.delete(key);
    });
    this.inflight.set(key, promise);
    return promise;
  }

  get size(): number {
    return this.inflight.size;
  }
}

// ---------------------------------------------------------------------------
// React 组件
// ---------------------------------------------------------------------------

export interface ReviewStageBrowseProps {
  client: ApiClient;
  initialStageCode?: string;
}

export function ReviewStageBrowse(props: ReviewStageBrowseProps): React.ReactElement {
  const { client, initialStageCode = 'DRAFT' } = props;

  const [stageCode, setStageCode] = useState<string>(initialStageCode);
  const [page, setPage] = useState<number>(1);
  const [data, setData] = useState<ReviewStageBrowseResponse | null>(null);
  const [error, setError] = useState<ReviewStageBrowseError | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const deduper = useMemo(() => new BrowseRequestDeduper(), []);

  const load = useCallback(
    async (nextStageCode: string, nextPage: number): Promise<void> => {
      const validation = validateBrowseQuery({ stageCode: nextStageCode, page: nextPage });
      if (!validation.ok) {
        setError(validation.error);
        return;
      }
      setLoading(true);
      setError(null);
      const key = `${validation.value.stageCode}#${validation.value.page}`;
      try {
        const result = await deduper.run(key, () =>
          fetchReviewStageBrowse(client, validation.value),
        );
        setData(result);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setError({ code: 'NETWORK_ERROR', message });
      } finally {
        setLoading(false);
      }
    },
    [client, deduper],
  );

  useEffect(() => {
    void load(stageCode, page);
  }, [load, stageCode, page]);

  const stages = data?.stages ?? [];
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="review-stage-browse" data-testid="review-stage-browse">
      <header className="review-stage-browse__header">
        <h1>按业务阶段浏览评审</h1>
        <span className="review-stage-browse__total" data-testid="total">
          共 {total} 条
        </span>
      </header>

      <nav className="review-stage-browse__stages" aria-label="业务阶段">
        {stages.map((stage) => (
          <button
            key={stage.code}
            type="button"
            data-testid={`stage-${stage.code}`}
            aria-pressed={stage.code === stageCode}
            className={
              stage.code === stageCode
                ? 'review-stage-browse__stage review-stage-browse__stage--active'
                : 'review-stage-browse__stage'
            }
            onClick={() => {
              setStageCode(stage.code);
              setPage(1);
            }}
          >
            {stage.name} ({stage.count})
          </button>
        ))}
      </nav>

      {error ? (
        <div className="review-stage-browse__error" role="alert" data-testid="error">
          [{error.code}] {error.message}
        </div>
      ) : null}

      {loading ? (
        <div className="review-stage-browse__loading" data-testid="loading">
          加载中…
        </div>
      ) : null}

      <ul className="review-stage-browse__list" data-testid="review-list">
        {items.map((item) => (
          <li key={item.id} className="review-stage-browse__item" data-testid={`review-${item.id}`}>
            <span className="review-stage-browse__title">{item.title}</span>
            <span className="review-stage-browse__owner">{item.owner}</span>
            <span className="review-stage-browse__updated">{item.updatedAt}</span>
          </li>
        ))}
        {!loading && items.length === 0 && !error ? (
          <li className="review-stage-browse__empty" data-testid="empty">
            该阶段暂无评审
          </li>
        ) : null}
      </ul>

      <footer className="review-stage-browse__pager">
        <button
          type="button"
          data-testid="prev-page"
          disabled={page <= 1 || loading}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          上一页
        </button>
        <span data-testid="page-indicator">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          data-testid="next-page"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default ReviewStageBrowse;
