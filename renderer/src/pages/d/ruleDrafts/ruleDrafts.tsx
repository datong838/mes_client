import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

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
    <div data-testid="rule-drafts-page">
      <ProtoPage
        eyebrow="SYS-04 / 企业规则草稿"
        title="企业规则草稿"
        hint={
          <>
            规则的草稿层：规则键、标题、表达式。草稿不是生效规则——
            保存只是留个底，要经过对照、审核、生效，才会真的影响计算。
          </>
        }
        tabs={[
          { label: '规则草稿（本步骤）', path: '/page/rule-drafts', current: true },
          { label: '规则对照', path: '/page/rule-comparison' },
          { label: '规则与验证能力', path: '/page/configuration-governance' },
          { label: '全部页面', path: '/pages' },
        ]}
        stepLabel={{ title: '规则链', note: '草稿 → 对照 → 审核 → 生效 → 验证' }}
        steps={[
          { title: '规则草稿', owner: '配置岗', state: 'current' },
          { title: '前后对照', owner: '主管 / 审核' },
          { title: '审核', owner: '主管' },
          { title: '生效', owner: '配置岗' },
          { title: '能力验证', owner: '质量 / IT' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '草稿', value: `${total} 条` },
              {
                label: '已提交',
                value: `${items.filter((i) => i.status !== 'draft').length} 条`,
                tone: 'blue',
              },
            ]}
          />
        }
      >
      {error ? (
        <div className="notice" role="alert" data-testid="rule-drafts-error">
          <span>{error}</span>
        </div>
      ) : null}

      <ProtoSection
        title="新建规则草稿"
        bleed={false}
        lead="规则键是唯一标识（如 order.amount.limit），表达式决定判定。草稿保存后不生效——真正生效要在对照页审核通过。"
      >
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
      </ProtoSection>

      <ProtoSection title="草稿清单" meta={`共 ${total} 条`} lead="按规则键看草稿、状态与版本。同一规则键的多个版本并存时，只有「已生效」的那一版影响计算。">
      <div className="table-scroll">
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
      </div>
      </ProtoSection>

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

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <p>
          <strong>草稿不生效。</strong> 保存草稿只是留底，不影响任何计算。要生效必须走对照与审核，别把「存了」当成「改了」。
        </p>
        <p>
          <strong>同键多版本只有一版生效。</strong> 同一规则键可能有多个草稿版本；只有状态为「已生效」的那一版参与判定。看版本号不能判断哪版在跑。
        </p>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default RuleDraftsPage;
