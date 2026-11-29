import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-ruleDrafts — 企业规则草稿页面
 * 模块 TNET / 域 page / API D.page.ruleDrafts
 *
 * 分层说明（同文件内实现）：
 *  - handler: 入参校验 + 编排（validateXxx / loadDrafts / submitDraft）
 *  - service: 业务规则（草稿状态机、去重、幂等键）
 *  - repo:    数据访问（通过类型化 HTTP 客户端接真 API，不 mock）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type RuleDraftStatus = 'draft' | 'pending' | 'published' | 'rejected';

export interface RuleDraft {
  id: string;
  ruleKey: string;
  title: string;
  expression: string;
  status: RuleDraftStatus;
  version: number;
  updatedAt: string;
}

export interface RuleDraftListResult {
  items: RuleDraft[];
  total: number;
}

export interface CreateRuleDraftInput {
  ruleKey: string;
  title: string;
  expression: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

/** 类型化 HTTP 客户端（由 T-D2-api-client 提供，此处仅依赖其最小接口） */
export interface TypedHttpClient {
  get<T>(path: string, query?: Record<string, string | number | boolean>): Promise<T>;
  post<T>(path: string, body: unknown, headers?: Record<string, string>): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const ErrorCodes = {
  INVALID_RULE_KEY: 'E_INVALID_RULE_KEY',
  INVALID_TITLE: 'E_INVALID_TITLE',
  INVALID_EXPRESSION: 'E_INVALID_EXPRESSION',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  NETWORK: 'E_NETWORK',
  UNKNOWN: 'E_UNKNOWN',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

export class RuleDraftError extends Error {
  public readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'RuleDraftError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// handler: 入参校验
// ---------------------------------------------------------------------------

const RULE_KEY_RE = /^[A-Za-z][A-Za-z0-9_.-]{2,63}$/;
const MAX_TITLE = 120;
const MAX_EXPRESSION = 4000;

export function validateCreateInput(input: unknown): CreateRuleDraftInput {
  if (typeof input !== 'object' || input === null) {
    throw new RuleDraftError(ErrorCodes.INVALID_RULE_KEY, '入参必须为对象');
  }
  const raw = input as Record<string, unknown>;

  const ruleKey = typeof raw.ruleKey === 'string' ? raw.ruleKey.trim() : '';
  if (!RULE_KEY_RE.test(ruleKey)) {
    throw new RuleDraftError(
      ErrorCodes.INVALID_RULE_KEY,
      'ruleKey 需以字母开头，长度 3-64，仅允许字母数字 _ . -',
    );
  }

  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  if (title.length === 0 || title.length > MAX_TITLE) {
    throw new RuleDraftError(ErrorCodes.INVALID_TITLE, `title 长度需在 1-${MAX_TITLE} 之间`);
  }

  const expression = typeof raw.expression === 'string' ? raw.expression.trim() : '';
  if (expression.length === 0 || expression.length > MAX_EXPRESSION) {
    throw new RuleDraftError(
      ErrorCodes.INVALID_EXPRESSION,
      `expression 长度需在 1-${MAX_EXPRESSION} 之间`,
    );
  }

  return { ruleKey, title, expression };
}

// ---------------------------------------------------------------------------
// service: 业务规则
// ---------------------------------------------------------------------------

/** 幂等键：同一 ruleKey + title + expression 视为同一提交 */
export function buildIdempotencyKey(input: CreateRuleDraftInput): string {
  return `${input.ruleKey}::${input.title}::${input.expression}`;
}

/** 已提交幂等键集合（进程内，用于重复提交拦截） */
export class IdempotencyRegistry {
  private readonly seen = new Set<string>();

  public has(key: string): boolean {
    return this.seen.has(key);
  }

  public add(key: string): void {
    this.seen.add(key);
  }

  public clear(): void {
    this.seen.clear();
  }
}

/** 草稿状态机：仅 draft / rejected 可再次提交 */
export function canSubmit(status: RuleDraftStatus): boolean {
  return status === 'draft' || status === 'rejected';
}

// ---------------------------------------------------------------------------
// repo: 数据访问（真 API）
// ---------------------------------------------------------------------------

export const RULE_DRAFTS_API = {
  list: '/api/tnet/page/ruleDrafts',
  create: '/api/tnet/page/ruleDrafts',
} as const;

export async function fetchRuleDrafts(
  client: TypedHttpClient,
  page: number,
  pageSize: number,
): Promise<RuleDraftListResult> {
  try {
    const res = await client.get<RuleDraftListResult>(RULE_DRAFTS_API.list, {
      page,
      pageSize,
    });
    if (!res || !Array.isArray(res.items)) {
      throw new RuleDraftError(ErrorCodes.UNKNOWN, '接口返回结构非法');
    }
    return res;
  } catch (err) {
    if (err instanceof RuleDraftError) throw err;
    throw new RuleDraftError(ErrorCodes.NETWORK, '加载规则草稿失败');
  }
}

export async function createRuleDraft(
  client: TypedHttpClient,
  input: CreateRuleDraftInput,
  idempotencyKey: string,
): Promise<RuleDraft> {
  try {
    return await client.post<RuleDraft>(RULE_DRAFTS_API.create, input, {
      'Idempotency-Key': idempotencyKey,
    });
  } catch (err) {
    if (err instanceof RuleDraftError) throw err;
    throw new RuleDraftError(ErrorCodes.NETWORK, '创建规则草稿失败');
  }
}

// ---------------------------------------------------------------------------
// handler: 编排
// ---------------------------------------------------------------------------

export interface SubmitDeps {
  client: TypedHttpClient;
  registry: IdempotencyRegistry;
}

export async function submitDraft(
  deps: SubmitDeps,
  rawInput: unknown,
): Promise<RuleDraft> {
  const input = validateCreateInput(rawInput);
  const key = buildIdempotencyKey(input);
  if (deps.registry.has(key)) {
    throw new RuleDraftError(ErrorCodes.DUPLICATE_SUBMIT, '重复提交：该草稿已提交');
  }
  const created = await createRuleDraft(deps.client, input, key);
  deps.registry.add(key);
  return created;
}

// ---------------------------------------------------------------------------
// UI 组件
// ---------------------------------------------------------------------------

export interface RuleDraftsPageProps {
  client: TypedHttpClient;
  pageSize?: number;
}

const STATUS_LABEL: Record<RuleDraftStatus, string> = {
  draft: '草稿',
  pending: '待审',
  published: '已发布',
  rejected: '已驳回',
};

export function RuleDraftsPage(props: RuleDraftsPageProps): React.ReactElement {
  const { client, pageSize = 20 } = props;
  const [items, setItems] = useState<RuleDraft[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [form, setForm] = useState<CreateRuleDraftInput>({
    ruleKey: '',
    title: '',
    expression: '',
  });
  const [submitting, setSubmitting] = useState<boolean>(false);

  const registry = useMemo(() => new IdempotencyRegistry(), []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchRuleDrafts(client, page, pageSize);
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      const e = err as RuleDraftError;
      setError(`${e.code ?? ErrorCodes.UNKNOWN}: ${e.message ?? '未知错误'}`);
    } finally {
      setLoading(false);
    }
  }, [client, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const onSubmit = useCallback(async () => {
    setSubmitting(true);
    setError('');
    try {
      await submitDraft({ client, registry }, form);
      setForm({ ruleKey: '', title: '', expression: '' });
      await load();
    } catch (err) {
      const e = err as RuleDraftError;
      setError(`${e.code ?? ErrorCodes.UNKNOWN}: ${e.message ?? '未知错误'}`);
    } finally {
      setSubmitting(false);
    }
  }, [client, registry, form, load]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="tnet-page tnet-rule-drafts" data-testid="rule-drafts-page">
      <header className="tnet-page__header">
        <h1>企业规则草稿</h1>
        <span className="tnet-page__count" data-testid="rule-drafts-total">
          共 {total} 条
        </span>
      </header>

      {error ? (
        <div className="tnet-alert tnet-alert--error" role="alert" data-testid="rule-drafts-error">
          {error}
        </div>
      ) : null}

      <section className="tnet-rule-drafts__form" aria-label="新建规则草稿">
        <label>
          规则键
          <input
            data-testid="input-rule-key"
            value={form.ruleKey}
            onChange={(e) => setForm({ ...form, ruleKey: e.target.value })}
            placeholder="例如 order.amount.limit"
          />
        </label>
        <label>
          标题
          <input
            data-testid="input-title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="规则标题"
          />
        </label>
        <label>
          表达式
          <textarea
            data-testid="input-expression"
            value={form.expression}
            onChange={(e) => setForm({ ...form, expression: e.target.value })}
            placeholder="amount <= 10000"
          />
        </label>
        <button
          type="button"
          data-testid="btn-submit"
          disabled={submitting}
          onClick={() => void onSubmit()}
        >
          {submitting ? '提交中…' : '保存草稿'}
        </button>
      </section>

      <table className="tnet-table" data-testid="rule-drafts-table">
        <thead>
          <tr>
            <th>规则键</th>
            <th>标题</th>
            <th>状态</th>
            <th>版本</th>
            <th>更新时间</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={5} data-testid="rule-drafts-loading">
                加载中…
              </td>
            </tr>
          ) : items.length === 0 ? (
            <tr>
              <td colSpan={5} data-testid="rule-drafts-empty">
                暂无规则草稿
              </td>
            </tr>
          ) : (
            items.map((it) => (
              <tr key={it.id} data-testid={`rule-draft-row-${it.id}`}>
                <td>{it.ruleKey}</td>
                <td>{it.title}</td>
                <td>{STATUS_LABEL[it.status] ?? it.status}</td>
                <td>{it.version}</td>
                <td>{it.updatedAt}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <footer className="tnet-pager">
        <button
          type="button"
          data-testid="btn-prev"
          disabled={page <= 1 || loading}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          上一页
        </button>
        <span data-testid="pager-info">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          data-testid="btn-next"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          下一页
        </button>
      </footer>
    </div>
  );
}

export default RuleDraftsPage;
