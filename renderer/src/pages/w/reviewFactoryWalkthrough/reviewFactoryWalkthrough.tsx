import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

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
  /** 路由挂载时不传，缺省 ALL */
  readonly factoryId?: string;
  readonly initialStage?: WalkthroughStage;
}

export interface PageState {
  readonly loading: boolean;
  readonly error: string | null;
  readonly items: readonly WalkthroughItem[];
  readonly submittingId: string | null;
}

/**
 * 2026-12-04：真实接口 `walkthrough/items` 返回的阶段是 ORDER/TECH/PROD
 * （订单确认/技术评审/产能确认），与前端 4 值枚举完全不同 → 阶段列 4 行全空白。
 * 放开成字符串键，后端值直接给中文，前端值保留。
 */
const STAGE_LABEL: Record<string, string> = {
  incoming: '来料',
  in_process: '制程',
  on_site: '现场',
  delivery: '交付',
  ORDER: '订单确认',
  TECH: '技术评审',
  PROD: '产能确认',
};

const STATUS_LABEL: Record<WalkthroughStatus, string> = {
  pending: '待评审',
  passed: '通过',
  failed: '不通过',
  blocked: '阻塞',
};

export function ReviewFactoryWalkthrough(props: ReviewFactoryWalkthroughProps): React.ReactElement {
  const { http, initialStage } = props;
  // 路由挂载时不传 factoryId；后端该接口按工厂维度返回同一套走查项，缺省用 ALL 兜底
  const factoryId = props.factoryId !== undefined && props.factoryId.trim() !== '' ? props.factoryId.trim() : 'ALL';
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
      <ProtoPage
        eyebrow="REV-01 / 工厂走查评审"
        title="从来料到现场与交付 · 工厂走查评审"
        hint={
          <>
            工厂：<strong>{factoryId}</strong>。按四个阶段走查从来料到交付的落地情况。
            「阻塞」不是「不通过」——阻塞是缺条件做不下去，不通过是做完了但不合格，处置方式不同。
          </>
        }
        tabs={[
          { label: '工厂走查评审（本步骤）', path: '/page/review-factory-walkthrough', current: true },
          { label: '生产执行记录审核', path: '/page/review-production-index' },
          { label: '现场观察事项', path: '/page/shop-observation' },
          { label: '本班工序卡', path: '/page/shop-floor' },
        ]}
        steps={[
          { title: '来料走查', owner: '评审组' },
          { title: '现场走查', owner: '评审组', state: 'current' },
          { title: '交付走查', owner: '评审组' },
          { title: '出结论', owner: '评审组' },
          { title: '整改闭环', owner: '责任人' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '检查项', value: `${summary.total} 项` },
              { label: '通过', value: `${summary.passed} 项`, tone: 'green' },
              { label: '不通过', value: `${summary.failed} 项`, tone: 'amber' },
              { label: '阻塞', value: `${summary.blocked} 项`, tone: 'amber' },
              { label: '通过率', value: `${summary.passRate}%` },
            ]}
          />
        }
      >
        <div className="toolbar">
          <button
            type="button"
            aria-pressed={stage === undefined}
            onClick={() => setStage(undefined)}
          >
            全部
          </button>
          {STAGES.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={stage === s}
              onClick={() => setStage(s)}
            >
              {STAGE_LABEL[s]}
            </button>
          ))}
        </div>

      {state.error !== null ? (
        <div className="notice" role="alert" data-testid="walkthrough-error">
          <span>{state.error}</span>
          <button type="button" onClick={() => void load()}>
            重试
          </button>
        </div>
      ) : null}

        <ProtoSection
          title="走查项"
          meta={`共 ${state.items.length} 项`}
          lead="三项结论的口径：通过=达标；不通过=做完了但不达标（要整改）；阻塞=缺条件没做成（要补资源）。混着记就分不清该找谁。"
        >
          <div className="table-scroll">
      {state.loading ? (
        <div data-testid="walkthrough-loading">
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
              <th>更新时间（评审后才有）</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {state.items.map((item) => (
              <tr key={item.id} data-testid={`walkthrough-row-${item.id}`}>
                <td>{STAGE_LABEL[item.stage] ?? item.stage}</td>
                <td>{item.title}</td>
                <td>{item.owner || '—'}</td>
                <td>{STATUS_LABEL[item.status]}</td>
                <td>{item.updatedAt || '—'}</td>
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
          </div>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>阻塞与不通过要分开。</strong> 阻塞是「没条件做」，要补资源（人、料、设备）；不通过是「做了不达标」，要改做法。处置错方向就白忙。
          </p>
          <p>
            <strong>走查结论要有依据。</strong> 每条检查项结论背后都要有现场证据（照片、实测值、单据）。只有结论没有证据的走查，等于没走。
          </p>
        </ProtoSection>
      </ProtoPage>
    </section>
  );
}

export default ReviewFactoryWalkthrough;
