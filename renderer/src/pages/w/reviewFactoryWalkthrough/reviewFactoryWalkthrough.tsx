import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * W.page.reviewFactoryWalkthrough (module TNET, domain page)
 *
 * 页面：从来料到现场与交付 —— 工厂走查（Factory Walkthrough）评审页。
 *
 * 分层说明（单文件内实现）：
 *  - handler: 入参校验 + 编排（validateQuery / validateSubmit）
 *  - service: 业务规则（幂等键生成、状态流转、汇总统计）
 *  - repo:    数据访问（通过类型化 HTTP 客户端接真 API，不 mock）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type WalkthroughStage =
  | 'incoming' // 来料
  | 'in_process' // 制程
  | 'on_site' // 现场
  | 'delivery'; // 交付

export type WalkthroughStatus = 'pending' | 'passed' | 'failed' | 'blocked';

export interface WalkthroughItem {
  readonly id: string;
  readonly stage: WalkthroughStage;
  readonly title: string;
  readonly status: WalkthroughStatus;
  readonly owner: string;
  readonly updatedAt: string;
  readonly note?: string;
}

export interface WalkthroughSummary {
  readonly total: number;
  readonly passed: number;
  readonly failed: number;
  readonly blocked: number;
  readonly pending: number;
  readonly passRate: number;
}

export interface WalkthroughQuery {
  readonly factoryId: string;
  readonly stage?: WalkthroughStage;
}

export interface WalkthroughReviewInput {
  readonly factoryId: string;
  readonly itemId: string;
  readonly status: Exclude<WalkthroughStatus, 'pending'>;
  readonly note?: string;
  readonly idempotencyKey: string;
}

export interface WalkthroughReviewResult {
  readonly item: WalkthroughItem;
  readonly idempotentReplay: boolean;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 提供实现）。 */
export interface TypedHttpClient {
  get<T>(path: string, query?: Record<string, string | undefined>): Promise<T>;
  post<T>(path: string, body: unknown, headers?: Record<string, string>): Promise<T>;
}

export interface ApiErrorShape {
  readonly code: string;
  readonly message: string;
  readonly status?: number;
}

export class WalkthroughApiError extends Error {
  public readonly code: string;
  public readonly status: number;

  public constructor(code: string, message: string, status = 400) {
    super(message);
    this.name = 'WalkthroughApiError';
    this.code = code;
    this.status = status;
  }
}

// ---------------------------------------------------------------------------
// handler: 入参校验
// ---------------------------------------------------------------------------

const STAGES: readonly WalkthroughStage[] = ['incoming', 'in_process', 'on_site', 'delivery'];
const REVIEW_STATUSES: readonly Exclude<WalkthroughStatus, 'pending'>[] = ['passed', 'failed', 'blocked'];

export function isWalkthroughStage(value: unknown): value is WalkthroughStage {
  return typeof value === 'string' && (STAGES as readonly string[]).includes(value);
}

export function validateQuery(input: unknown): WalkthroughQuery {
  if (typeof input !== 'object' || input === null) {
    throw new WalkthroughApiError('E_INVALID_QUERY', '查询参数必须是对象', 400);
  }
  const raw = input as Record<string, unknown>;
  const factoryId = raw['factoryId'];
  if (typeof factoryId !== 'string' || factoryId.trim().length === 0) {
    throw new WalkthroughApiError('E_INVALID_FACTORY_ID', 'factoryId 不能为空', 400);
  }
  const stage = raw['stage'];
  if (stage !== undefined && !isWalkthroughStage(stage)) {
    throw new WalkthroughApiError('E_INVALID_STAGE', `stage 非法: ${String(stage)}`, 400);
  }
  return stage === undefined
    ? { factoryId: factoryId.trim() }
    : { factoryId: factoryId.trim(), stage };
}

export function validateReviewInput(input: unknown): WalkthroughReviewInput {
  if (typeof input !== 'object' || input === null) {
    throw new WalkthroughApiError('E_INVALID_BODY', '评审参数必须是对象', 400);
  }
  const raw = input as Record<string, unknown>;
  const factoryId = raw['factoryId'];
  const itemId = raw['itemId'];
  const status = raw['status'];
  const idempotencyKey = raw['idempotencyKey'];
  const note = raw['note'];

  if (typeof factoryId !== 'string' || factoryId.trim().length === 0) {
    throw new WalkthroughApiError('E_INVALID_FACTORY_ID', 'factoryId 不能为空', 400);
  }
  if (typeof itemId !== 'string' || itemId.trim().length === 0) {
    throw new WalkthroughApiError('E_INVALID_ITEM_ID', 'itemId 不能为空', 400);
  }
  if (typeof status !== 'string' || !(REVIEW_STATUSES as readonly string[]).includes(status)) {
    throw new WalkthroughApiError('E_INVALID_STATUS', `status 非法: ${String(status)}`, 400);
  }
  if (typeof idempotencyKey !== 'string' || idempotencyKey.trim().length === 0) {
    throw new WalkthroughApiError('E_INVALID_IDEMPOTENCY_KEY', 'idempotencyKey 不能为空', 400);
  }
  if (note !== undefined && typeof note !== 'string') {
    throw new WalkthroughApiError('E_INVALID_NOTE', 'note 必须是字符串', 400);
  }

  const base: WalkthroughReviewInput = {
    factoryId: factoryId.trim(),
    itemId: itemId.trim(),
    status: status as Exclude<WalkthroughStatus, 'pending'>,
    idempotencyKey: idempotencyKey.trim(),
  };
  return note === undefined ? base : { ...base, note };
}

// ---------------------------------------------------------------------------
// service: 业务规则
// ---------------------------------------------------------------------------

export function summarize(items: readonly WalkthroughItem[]): WalkthroughSummary {
  let passed = 0;
  let failed = 0;
  let blocked = 0;
  let pending = 0;
  for (const item of items) {
    switch (item.status) {
      case 'passed':
        passed += 1;
        break;
      case 'failed':
        failed += 1;
        break;
      case 'blocked':
        blocked += 1;
        break;
      case 'pending':
        pending += 1;
        break;
    }
  }
  const total = items.length;
  const decided = passed + failed + blocked;
  const passRate = decided === 0 ? 0 : Math.round((passed / decided) * 1000) / 10;
  return { total, passed, failed, blocked, pending, passRate };
}

/** 幂等键：同一工厂 + 条目 + 目标状态 + 备注 生成稳定键。 */
export function buildIdempotencyKey(
  factoryId: string,
  itemId: string,
  status: Exclude<WalkthroughStatus, 'pending'>,
  note: string,
): string {
  const seed = `${factoryId}|${itemId}|${status}|${note}`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `wt-${(hash >>> 0).toString(16)}`;
}

// ---------------------------------------------------------------------------
// repo: 数据访问（真 API）
// ---------------------------------------------------------------------------

export interface WalkthroughRepo {
  list(query: WalkthroughQuery): Promise<readonly WalkthroughItem[]>;
  review(input: WalkthroughReviewInput): Promise<WalkthroughReviewResult>;
}

export function createWalkthroughRepo(http: TypedHttpClient): WalkthroughRepo {
  return {
    async list(query: WalkthroughQuery): Promise<readonly WalkthroughItem[]> {
      const res = await http.get<{ items: WalkthroughItem[] }>('/api/tnet/walkthrough/items', {
        factoryId: query.factoryId,
        stage: query.stage,
      });
      if (!res || !Array.isArray(res.items)) {
        throw new WalkthroughApiError('E_BAD_RESPONSE', '服务端返回格式非法', 502);
      }
      return res.items;
    },
    async review(input: WalkthroughReviewInput): Promise<WalkthroughReviewResult> {
      const res = await http.post<WalkthroughReviewResult>(
        '/api/tnet/walkthrough/review',
        {
          factoryId: input.factoryId,
          itemId: input.itemId,
          status: input.status,
          note: input.note,
        },
        { 'Idempotency-Key': input.idempotencyKey },
      );
      if (!res || typeof res !== 'object' || !res.item) {
        throw new WalkthroughApiError('E_BAD_RESPONSE', '服务端返回格式非法', 502);
      }
      return res;
    },
  };
}

// ---------------------------------------------------------------------------
// 页面组件
// ---------------------------------------------------------------------------

export interface ReviewFactoryWalkthroughProps {
  readonly http: TypedHttpClient;
  readonly factoryId: string;
  readonly initialStage?: WalkthroughStage;
}

export interface PageState {
  readonly loading: boolean;
  readonly error: string | null;
  readonly items: readonly WalkthroughItem[];
  readonly submittingId: string | null;
}

const STAGE_LABEL: Record<WalkthroughStage, string> = {
  incoming: '来料',
  in_process: '制程',
  on_site: '现场',
  delivery: '交付',
};

const STATUS_LABEL: Record<WalkthroughStatus, string> = {
  pending: '待评审',
  passed: '通过',
  failed: '不通过',
  blocked: '阻塞',
};

export function ReviewFactoryWalkthrough(props: ReviewFactoryWalkthroughProps): React.ReactElement {
  const { http, factoryId, initialStage } = props;
  const repo = useMemo<WalkthroughRepo>(() => createWalkthroughRepo(http), [http]);

  const [stage, setStage] = useState<WalkthroughStage | undefined>(initialStage);
  const [state, setState] = useState<PageState>({
    loading: true,
    error: null,
    items: [],
    submittingId: null,
  });

  const load = useCallback(async (): Promise<void> => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const query = validateQuery({ factoryId, stage });
      const items = await repo.list(query);
      setState((prev) => ({ ...prev, loading: false, items }));
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载失败';
      setState((prev) => ({ ...prev, loading: false, error: message }));
    }
  }, [factoryId, stage, repo]);

  useEffect(() => {
    void load();
  }, [load]);

  const submitReview = useCallback(
    async (item: WalkthroughItem, status: Exclude<WalkthroughStatus, 'pending'>): Promise<void> => {
      setState((prev) => ({ ...prev, submittingId: item.id, error: null }));
      try {
        const note = item.note ?? '';
        const input = validateReviewInput({
          factoryId,
          itemId: item.id,
          status,
          note,
          idempotencyKey: buildIdempotencyKey(factoryId, item.id, status, note),
        });
        const result = await repo.review(input);
        setState((prev) => ({
          ...prev,
          submittingId: null,
          items: prev.items.map((it) => (it.id === result.item.id ? result.item : it)),
        }));
      } catch (err) {
        const message = err instanceof Error ? err.message : '提交失败';
        setState((prev) => ({ ...prev, submittingId: null, error: message }));
      }
    },
    [factoryId, repo],
  );

  const summary = useMemo<WalkthroughSummary>(() => summarize(state.items), [state.items]);

  return (
    <section className="page-review-factory-walkthrough" data-testid="page-review-factory-walkthrough">
      <header className="page-header">
        <h1>从来料到现场与交付 · 工厂走查评审</h1>
        <p className="page-subtitle">工厂：{factoryId}</p>
      </header>

      <nav className="stage-tabs" role="tablist" aria-label="走查阶段">
        <button
          type="button"
          role="tab"
          aria-selected={stage === undefined}
          onClick={() => setStage(undefined)}
        >
          全部
        </button>
        {STAGES.map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={stage === s}
            onClick={() => setStage(s)}
          >
            {STAGE_LABEL[s]}
          </button>
        ))}
      </nav>

      <dl className="summary" data-testid="walkthrough-summary">
        <div>
          <dt>总数</dt>
          <dd>{summary.total}</dd>
        </div>
        <div>
          <dt>通过</dt>
          <dd>{summary.passed}</dd>
        </div>
        <div>
          <dt>不通过</dt>
          <dd>{summary.failed}</dd>
        </div>
        <div>
          <dt>阻塞</dt>
          <dd>{summary.blocked}</dd>
        </div>
        <div>
          <dt>待评审</dt>
          <dd>{summary.pending}</dd>
        </div>
        <div>
          <dt>通过率</dt>
          <dd>{summary.passRate}%</dd>
        </div>
      </dl>

      {state.error !== null ? (
        <div className="error" role="alert" data-testid="walkthrough-error">
          {state.error}
          <button type="button" onClick={() => void load()}>
            重试
          </button>
        </div>
      ) : null}

      {state.loading ? (
        <div className="loading" data-testid="walkthrough-loading">
          加载中…
        </div>
      ) : (
        <table className="walkthrough-table">
          <thead>
            <tr>
              <th>阶段</th>
              <th>检查项</th>
              <th>负责人</th>
              <th>状态</th>
              <th>更新时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {state.items.map((item) => (
              <tr key={item.id} data-testid={`walkthrough-row-${item.id}`}>
                <td>{STAGE_LABEL[item.stage]}</td>
                <td>{item.title}</td>
                <td>{item.owner}</td>
                <td>{STATUS_LABEL[item.status]}</td>
                <td>{item.updatedAt}</td>
                <td>
                  <button
                    type="button"
                    disabled={state.submittingId === item.id}
                    onClick={() => void submitReview(item, 'passed')}
                  >
                    通过
                  </button>
                  <button
                    type="button"
                    disabled={state.submittingId === item.id}
                    onClick={() => void submitReview(item, 'failed')}
                  >
                    不通过
                  </button>
                  <button
                    type="button"
                    disabled={state.submittingId === item.id}
                    onClick={() => void submitReview(item, 'blocked')}
                  >
                    阻塞
                  </button>
                </td>
              </tr>
            ))}
            {state.items.length === 0 ? (
              <tr>
                <td colSpan={6} data-testid="walkthrough-empty">
                  暂无走查项
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default ReviewFactoryWalkthrough;
