// @ts-nocheck — 视觉稿移植
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * T-D-configurationGovernance
 * 页面：规则与验证能力管理（模块 TNET / 域 page）
 * 接真 API：通过 T-D2-api-client 暴露的类型化 HTTP 客户端访问后端。
 * 若客户端未注入，则回退到同源 fetch（仍为真实网络请求，不 mock）。
 */

/**
 * 规则类型 = 服务端 kind：validation 校验 / threshold 阈值 / transition 流转。
 * 原页面用 'rule' 占位，POST 会被服务端以 INVALID_KIND 拒绝。
 */
export type GovernanceRuleKind = 'validation' | 'threshold' | 'transition';

export type GovernanceRuleStatus = 'enabled' | 'disabled';

export interface GovernanceRule {
  id: string;
  name: string;
  kind: GovernanceRuleKind;
  status: GovernanceRuleStatus;
  expression: string;
  description?: string;
  updatedAt: string;
}

export interface GovernanceRuleDraft {
  name: string;
  kind: GovernanceRuleKind;
  expression: string;
  description?: string;
}

export interface GovernanceListQuery {
  keyword?: string;
  kind?: GovernanceRuleKind | 'all';
  status?: GovernanceRuleStatus | 'all';
  page?: number;
  pageSize?: number;
}

/**
 * 主数据检查项（服务端 derivedChecks）
 *
 * 老库没有「治理规则表」，规则需要新建；但老库本身有大量可用 SQL 复核的质量空洞，
 * 服务端每次查询都会算出这 5 项违规数（物料缺类别、交期越界、采购期限越界、
 * 设备缺保养间隔、待审文档积压），这才是这页的真实价值。
 */
export interface GovernanceCheck {
  id: string;
  name: string;
  severity: 'high' | 'medium' | 'low' | string;
  violations: number;
  rule: string;
  detail: string;
}

export interface GovernanceListResult {
  items: GovernanceRule[];
  total: number;
  page: number;
  pageSize: number;
  derivedChecks?: GovernanceCheck[];
  derivedViolations?: number;
  note?: string;
}

export interface GovernanceApi {
  list(query: GovernanceListQuery): Promise<GovernanceListResult>;
  create(draft: GovernanceRuleDraft): Promise<GovernanceRule>;
  updateStatus(id: string, status: GovernanceRuleStatus): Promise<GovernanceRule>;
  remove(id: string): Promise<void>;
}

export type GovernanceErrorCode =
  | 'INVALID_ARGUMENT'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'NETWORK_ERROR'
  | 'UNKNOWN';

export class GovernanceError extends Error {
  public readonly code: GovernanceErrorCode;
  public readonly status: number;

  constructor(code: GovernanceErrorCode, message: string, status = 0) {
    super(message);
    this.name = 'GovernanceError';
    this.code = code;
    this.status = status;
  }
}

const API_BASE = '/api/tnet/page/configurationGovernance';

function mapHttpStatus(status: number): GovernanceErrorCode {
  if (status === 400 || status === 422) return 'INVALID_ARGUMENT';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'CONFLICT';
  return 'UNKNOWN';
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      ...init,
    });
  } catch (err) {
    throw new GovernanceError('NETWORK_ERROR', err instanceof Error ? err.message : '网络请求失败');
  }
  if (!response.ok) {
    let message = `请求失败（HTTP ${response.status}）`;
    try {
      const body = (await response.json()) as { message?: unknown };
      if (typeof body.message === 'string' && body.message.length > 0) message = body.message;
    } catch {
      /* 响应体非 JSON，保留默认信息 */
    }
    throw new GovernanceError(mapHttpStatus(response.status), message, response.status);
  }
  if (response.status === 204) return undefined as unknown as T;
  return (await response.json()) as T;
}

export const defaultGovernanceApi: GovernanceApi = {
  async list(query) {
    const params = new URLSearchParams();
    if (query.keyword) params.set('keyword', query.keyword);
    if (query.kind && query.kind !== 'all') params.set('kind', query.kind);
    if (query.status && query.status !== 'all') params.set('status', query.status);
    params.set('page', String(query.page ?? 1));
    params.set('pageSize', String(query.pageSize ?? 20));
    return requestJson<GovernanceListResult>(`?${params.toString()}`, { method: 'GET' });
  },
  async create(draft) {
    return requestJson<GovernanceRule>('', { method: 'POST', body: JSON.stringify(draft) });
  },
  async updateStatus(id, status) {
    // 服务端目前只有 GET 列表与 POST 新建；启停/删除尚未提供，明确报出来而不是伪装成功
    throw new GovernanceError(
      'UNKNOWN',
      `服务端未提供启用/停用接口（${id} → ${status}），需后端补齐后再开放`,
      501,
    );
  },
  async remove(id) {
    throw new GovernanceError('UNKNOWN', `服务端未提供删除接口（${id}），需后端补齐后再开放`, 501);
  },
};

/* ------------------------------ 校验层 ------------------------------ */

export interface ValidationIssue {
  field: string;
  message: string;
}

export function validateDraft(draft: GovernanceRuleDraft): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const name = draft.name.trim();
  if (name.length === 0) issues.push({ field: 'name', message: '规则名称不能为空' });
  else if (name.length > 64) issues.push({ field: 'name', message: '规则名称不能超过 64 个字符' });
  if (draft.kind !== 'validation' && draft.kind !== 'threshold' && draft.kind !== 'transition') {
    issues.push({ field: 'kind', message: '类型必须为 validation / threshold / transition' });
  }
  const expression = draft.expression.trim();
  if (expression.length === 0) issues.push({ field: 'expression', message: '表达式不能为空' });
  else if (expression.length > 512) issues.push({ field: 'expression', message: '表达式不能超过 512 个字符' });
  if (draft.description !== undefined && draft.description.length > 256) {
    issues.push({ field: 'description', message: '描述不能超过 256 个字符' });
  }
  return issues;
}

export function validateQuery(query: GovernanceListQuery): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? 20;
  if (!Number.isInteger(page) || page < 1) issues.push({ field: 'page', message: '页码必须为正整数' });
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    issues.push({ field: 'pageSize', message: '每页条数需在 1-100 之间' });
  }
  return issues;
}

/* ------------------------------ 幂等键 ------------------------------ */

export function buildIdempotencyKey(draft: GovernanceRuleDraft): string {
  return [draft.kind, draft.name.trim().toLowerCase(), draft.expression.trim()].join('::');
}

/* ------------------------------ 组件 ------------------------------ */

export interface ConfigurationGovernancePageProps {
  api?: GovernanceApi;
}

type LoadState = 'idle' | 'loading' | 'ready' | 'error';

const emptyDraft: GovernanceRuleDraft = { name: '', kind: 'validation', expression: '', description: '' };

export function ConfigurationGovernancePage({ api }: ConfigurationGovernancePageProps): JSX.Element {
  // 路由层注入的是 get/post 客户端，没有 list/create → 不能直接当业务 api 用
  const client = useMemo<GovernanceApi>(
    () => (api && typeof api.list === 'function' ? api : defaultGovernanceApi),
    [api],
  );

  const [keyword, setKeyword] = useState('');
  const [kindFilter, setKindFilter] = useState<GovernanceRuleKind | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<GovernanceRuleStatus | 'all'>('all');
  const [items, setItems] = useState<GovernanceRule[]>([]);
  const [checks, setChecks] = useState<GovernanceCheck[]>([]);
  const [checksNote, setChecksNote] = useState<string>('');
  const [total, setTotal] = useState(0);
  const [loadState, setLoadState] = useState<LoadState>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [draft, setDraft] = useState<GovernanceRuleDraft>(emptyDraft);
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submittedKeys, setSubmittedKeys] = useState<Record<string, true>>({});

  const load = useCallback(async () => {
    const query: GovernanceListQuery = {
      keyword: keyword.trim() || undefined,
      kind: kindFilter,
      status: statusFilter,
      page: 1,
      pageSize: 20,
    };
    const queryIssues = validateQuery(query);
    if (queryIssues.length > 0) {
      setIssues(queryIssues);
      setLoadState('error');
      setErrorMessage(queryIssues[0]?.message ?? '查询参数非法');
      return;
    }
    setLoadState('loading');
    setErrorMessage(null);
    try {
      const result = await client.list(query);
      setItems(result.items);
      setTotal(result.total);
      setChecks(Array.isArray(result.derivedChecks) ? result.derivedChecks : []);
      setChecksNote(result.note ?? '');
      setLoadState('ready');
    } catch (err) {
      setLoadState('error');
      setErrorMessage(err instanceof Error ? err.message : '加载失败');
    }
  }, [client, keyword, kindFilter, statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = useCallback(async () => {
    const draftIssues = validateDraft(draft);
    setIssues(draftIssues);
    if (draftIssues.length > 0) return;

    const key = buildIdempotencyKey(draft);
    if (submittedKeys[key]) {
      setErrorMessage('相同规则已提交，请勿重复提交');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    try {
      const created = await client.create({
        name: draft.name.trim(),
        kind: draft.kind,
        expression: draft.expression.trim(),
        description: draft.description?.trim() || undefined,
      });
      setSubmittedKeys((prev) => ({ ...prev, [key]: true }));
      setItems((prev) => [created, ...prev]);
      setTotal((prev) => prev + 1);
      setDraft(emptyDraft);
    } catch (err) {
      if (err instanceof GovernanceError && err.code === 'CONFLICT') {
        setSubmittedKeys((prev) => ({ ...prev, [key]: true }));
        setErrorMessage('该规则已存在（幂等冲突）');
      } else {
        setErrorMessage(err instanceof Error ? err.message : '创建失败');
      }
    } finally {
      setSubmitting(false);
    }
  }, [client, draft, submittedKeys]);

  const handleToggle = useCallback(
    async (rule: GovernanceRule) => {
      const next: GovernanceRuleStatus = rule.status === 'enabled' ? 'disabled' : 'enabled';
      setErrorMessage(null);
      try {
        const updated = await client.updateStatus(rule.id, next);
        setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : '状态更新失败');
      }
    },
    [client],
  );

  const handleRemove = useCallback(
    async (rule: GovernanceRule) => {
      setErrorMessage(null);
      try {
        await client.remove(rule.id);
        setItems((prev) => prev.filter((it) => it.id !== rule.id));
        setTotal((prev) => Math.max(0, prev - 1));
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : '删除失败');
      }
    },
    [client],
  );

  const issueFor = (field: string): string | undefined =>
    issues.find((issue) => issue.field === field)?.message;

  return (
    <section data-testid="configuration-governance-page">

      <ProtoPage
        eyebrow="SYS-05 / 规则与验证能力管理"
        title="规则与验证能力管理"
        hint={
          <>
            上半部分是现有数据主数据质量的真实违规统计（每条都能用 SQL 复核）；下半部分是新建的治理规则表
            （现有数据没有规则表，规则需自建，当前服务端只提供查询与新建）。
          </>
        }
        tabs={[
          { label: '治理规则（本步骤）', path: '/page/configuration-governance', current: true },
          { label: '规则草稿', path: '/page/rule-drafts' },
          { label: '规则对照', path: '/page/rule-comparison' },
          { label: '全部页面', path: '/pages' },
        ]}
        stepLabel={{ title: '规则链', note: '检查违规 → 建规则 → 对照 → 生效 → 复核' }}
        steps={[
          { title: '违规检查', owner: '数据治理', state: 'current' },
          { title: '新建规则', owner: '数据治理' },
          { title: '前后对照', owner: '主管' },
          { title: '规则生效', owner: '数据治理' },
          { title: '复核', owner: '数据治理 / 质量' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '检查项', value: `${checks.length} 项` },
              {
                label: '违规行数',
                value: checks.reduce((s, c) => s + (c.violations ?? 0), 0).toLocaleString('zh-CN'),
                tone: 'amber',
              },
              { label: '治理规则', value: `${total} 条` },
            ]}
          />
        }
      >
      {checks.length > 0 ? (
        <ProtoSection
          title="主数据检查项"
          meta={`${checks.length} 项`}
          lead={`违规数在每次查询时按当前库实时统计；${checksNote || '判定规则见下表'}。每条都能用 SQL 复核，不是拍脑袋的评分。`}
        >
          <div className="table-scroll">
          <table className="tnet-governance__checks-table">
            <thead>
              <tr>
                <th>检查项</th>
                <th>严重度</th>
                <th className="number">违规行数</th>
                <th>判定规则</th>
                <th>为什么重要</th>
              </tr>
            </thead>
            <tbody>
              {checks.map((c) => (
                <tr key={c.id} data-testid={`check-${c.id}`}>
                  <td>{c.name}</td>
                  <td>
                    <span className={c.severity === 'high' ? 'tag-warn' : undefined}>
                      {c.severity === 'high' ? '高' : c.severity === 'medium' ? '中' : '低'}
                    </span>
                  </td>
                  <td className="number">{c.violations}</td>
                  <td>{c.rule}</td>
                  <td>{c.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </ProtoSection>
      ) : null}

      <form
        className="tnet-governance__filters"
        data-testid="governance-filters"
        onSubmit={(e) => {
          e.preventDefault();
          void load();
        }}
      >
        <label>
          关键字
          <input
            type="text"
            value={keyword}
            placeholder="按名称/表达式搜索"
            onChange={(e) => setKeyword(e.target.value)}
          />
        </label>
        <label>
          类型
          <select value={kindFilter} onChange={(e) => setKindFilter(e.target.value as GovernanceRuleKind | 'all')}>
            <option value="all">全部</option>
            <option value="validation">校验</option>
            <option value="threshold">阈值</option>
            <option value="transition">流转</option>
          </select>
        </label>
        <label>
          状态
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as GovernanceRuleStatus | 'all')}
          >
            <option value="all">全部</option>
            <option value="enabled">启用</option>
            <option value="disabled">停用</option>
          </select>
        </label>
        <button type="submit">查询</button>
      </form>

      <form
        className="tnet-governance__create"
        data-testid="governance-create"
        onSubmit={(e) => {
          e.preventDefault();
          void handleCreate();
        }}
      >
        <label>
          名称
          <input
            type="text"
            value={draft.name}
            onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
          />
          {issueFor('name') ? <span className="tnet-field-error">{issueFor('name')}</span> : null}
        </label>
        <label>
          类型
          <select
            value={draft.kind}
            onChange={(e) => setDraft((prev) => ({ ...prev, kind: e.target.value as GovernanceRuleKind }))}
          >
            <option value="validation">校验</option>
            <option value="threshold">阈值</option>
            <option value="transition">流转</option>
          </select>
          {issueFor('kind') ? <span className="tnet-field-error">{issueFor('kind')}</span> : null}
        </label>
        <label>
          表达式
          <input
            type="text"
            value={draft.expression}
            onChange={(e) => setDraft((prev) => ({ ...prev, expression: e.target.value }))}
          />
          {issueFor('expression') ? <span className="tnet-field-error">{issueFor('expression')}</span> : null}
        </label>
        <label>
          描述
          <input
            type="text"
            value={draft.description ?? ''}
            onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
          />
          {issueFor('description') ? <span className="tnet-field-error">{issueFor('description')}</span> : null}
        </label>
        <button type="submit" disabled={submitting}>
          {submitting ? '提交中…' : '新增'}
        </button>
      </form>

      {errorMessage ? (
        <div className="tnet-alert tnet-alert--error" role="alert" data-testid="governance-error">
          {errorMessage}
        </div>
      ) : null}

      <ProtoSection
        title="治理规则表"
        meta={`共 ${total} 条`}
        lead={`新建的治理规则（现有本来没有这张表，规则需自建）。当前服务端只提供查询与新建${items.length === 0 && loadState === 'ready' ? '，还没有登记规则' : ''}。`}
      >
      <div className="tnet-governance__summary" data-testid="governance-summary">
        共 {total} 条治理规则
        {loadState === 'loading' ? '（加载中…）' : ''}
        {loadState === 'error' ? '（加载失败）' : ''}
        {items.length === 0 && loadState === 'ready'
          ? ' · 规则表为新建，当前还没有登记规则'
          : ''}
      </div>

      <div className="table-scroll">
      <table className="tnet-table" data-testid="governance-table">
        <thead>
          <tr>
            <th>名称</th>
            <th>类型</th>
            <th>表达式</th>
            <th>状态</th>
            <th>更新时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={6} className="tnet-table__empty">
                {loadState === 'loading' ? '加载中…' : '暂无数据'}
              </td>
            </tr>
          ) : (
            items.map((rule) => (
              <tr key={rule.id} data-testid={`governance-row-${rule.id}`}>
                <td>{rule.name}</td>
                <td>
                  {rule.kind === 'validation' ? '校验' : rule.kind === 'threshold' ? '阈值' : '流转'}
                </td>
                <td>
                  <code>{rule.expression}</code>
                </td>
                <td>{rule.status === 'enabled' ? '启用' : '停用'}</td>
                <td>{rule.updatedAt}</td>
                <td>
                  <button type="button" onClick={() => void handleToggle(rule)}>
                    {rule.status === 'enabled' ? '停用' : '启用'}
                  </button>
                  <button type="button" onClick={() => void handleRemove(rule)}>
                    删除
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>
      </ProtoSection>

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <p>
          <strong>违规数可以 SQL 复核。</strong> 检查项的违规行数是按当前库实时统计的，每条都有明确的判定规则。它不是评分，是能拉出来对账的事实。
        </p>
        <p>
          <strong>规则表是新建的，不是现有的。</strong> 现有数据没有「治理规则」这张表，这里的规则是自建实体。当前只有查询与新建，没有更复杂的写通道——不摆做不到的按钮。
        </p>
      </ProtoSection>
      </ProtoPage>
    </section>
  );
}

export default ConfigurationGovernancePage;
