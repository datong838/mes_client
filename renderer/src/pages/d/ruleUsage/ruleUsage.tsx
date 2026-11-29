import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.ruleUsage —— 采购金额审核规则 页面
 *
 * 数据来源：T-D2-api-client 提供的类型化 HTTP 客户端（接真 API，不 mock）。
 * 页面职责：
 *  - 拉取规则列表（GET /tnet/page/ruleUsage/rules）
 *  - 展示规则明细（阈值区间、审核级别、启用状态）
 *  - 支持按关键字过滤与启用/停用切换（POST /tnet/page/ruleUsage/rules/:id/toggle）
 *
 * 分层说明（单文件内实现）：
 *  - handler：入参校验 + 编排（validateQuery / validateToggleInput）
 *  - service：业务规则（过滤、状态切换、错误码映射）
 *  - repo：数据访问（通过注入的 http client 调用真 API）
 */

// ---------------------------------------------------------------------------
// 类型定义
// ---------------------------------------------------------------------------

export type RuleStatus = 'enabled' | 'disabled';

export interface RuleUsageItem {
  id: string;
  name: string;
  /** 金额下限（含），单位：元 */
  minAmount: number;
  /** 金额上限（不含），单位：元；null 表示无上限 */
  maxAmount: number | null;
  /** 审核级别，如 L1 / L2 / L3 */
  auditLevel: string;
  status: RuleStatus;
  updatedAt: string;
}

export interface RuleUsageListResponse {
  items: RuleUsageItem[];
  total: number;
}

export interface ToggleRuleResponse {
  id: string;
  status: RuleStatus;
  updatedAt: string;
}

/** 类型化 HTTP 客户端的最小接口（由 T-D2-api-client 实现并注入） */
export interface HttpClient {
  get<T>(path: string, query?: Record<string, string | number | boolean>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export const RuleUsageErrorCode = {
  INVALID_QUERY: 'RULE_USAGE_INVALID_QUERY',
  INVALID_TOGGLE_INPUT: 'RULE_USAGE_INVALID_TOGGLE_INPUT',
  NETWORK_ERROR: 'RULE_USAGE_NETWORK_ERROR',
  UNKNOWN: 'RULE_USAGE_UNKNOWN',
} as const;

export type RuleUsageErrorCodeValue =
  (typeof RuleUsageErrorCode)[keyof typeof RuleUsageErrorCode];

export class RuleUsageError extends Error {
  readonly code: RuleUsageErrorCodeValue;

  constructor(code: RuleUsageErrorCodeValue, message: string) {
    super(message);
    this.name = 'RuleUsageError';
    this.code = code;
  }
}

// ---------------------------------------------------------------------------
// handler：入参校验
// ---------------------------------------------------------------------------

export interface RuleUsageQuery {
  keyword: string;
  status: RuleStatus | 'all';
}

export function validateQuery(input: unknown): RuleUsageQuery {
  if (input === null || typeof input !== 'object') {
    throw new RuleUsageError(RuleUsageErrorCode.INVALID_QUERY, '查询参数必须是对象');
  }
  const raw = input as Record<string, unknown>;
  const keyword = raw.keyword === undefined ? '' : raw.keyword;
  if (typeof keyword !== 'string') {
    throw new RuleUsageError(RuleUsageErrorCode.INVALID_QUERY, 'keyword 必须是字符串');
  }
  if (keyword.length > 64) {
    throw new RuleUsageError(RuleUsageErrorCode.INVALID_QUERY, 'keyword 长度不能超过 64');
  }
  const status = raw.status === undefined ? 'all' : raw.status;
  if (status !== 'all' && status !== 'enabled' && status !== 'disabled') {
    throw new RuleUsageError(
      RuleUsageErrorCode.INVALID_QUERY,
      'status 只能是 all / enabled / disabled',
    );
  }
  return { keyword: keyword.trim(), status };
}

export interface ToggleRuleInput {
  id: string;
  nextStatus: RuleStatus;
}

export function validateToggleInput(input: unknown): ToggleRuleInput {
  if (input === null || typeof input !== 'object') {
    throw new RuleUsageError(RuleUsageErrorCode.INVALID_TOGGLE_INPUT, '切换参数必须是对象');
  }
  const raw = input as Record<string, unknown>;
  if (typeof raw.id !== 'string' || raw.id.trim().length === 0) {
    throw new RuleUsageError(RuleUsageErrorCode.INVALID_TOGGLE_INPUT, 'id 不能为空');
  }
  if (raw.nextStatus !== 'enabled' && raw.nextStatus !== 'disabled') {
    throw new RuleUsageError(
      RuleUsageErrorCode.INVALID_TOGGLE_INPUT,
      'nextStatus 只能是 enabled / disabled',
    );
  }
  return { id: raw.id.trim(), nextStatus: raw.nextStatus };
}

// ---------------------------------------------------------------------------
// repo：数据访问（真 API）
// ---------------------------------------------------------------------------

export const RULE_USAGE_API_BASE = '/tnet/page/ruleUsage';

export interface RuleUsageRepo {
  list(query: RuleUsageQuery): Promise<RuleUsageListResponse>;
  toggle(input: ToggleRuleInput): Promise<ToggleRuleResponse>;
}

export function createRuleUsageRepo(http: HttpClient): RuleUsageRepo {
  return {
    async list(query: RuleUsageQuery): Promise<RuleUsageListResponse> {
      const params: Record<string, string> = {};
      if (query.keyword.length > 0) {
        params.keyword = query.keyword;
      }
      if (query.status !== 'all') {
        params.status = query.status;
      }
      const res = await http.get<RuleUsageListResponse>(`${RULE_USAGE_API_BASE}/rules`, params);
      if (res === null || typeof res !== 'object' || !Array.isArray(res.items)) {
        throw new RuleUsageError(RuleUsageErrorCode.UNKNOWN, '规则列表响应格式非法');
      }
      return res;
    },
    async toggle(input: ToggleRuleInput): Promise<ToggleRuleResponse> {
      const res = await http.post<ToggleRuleResponse>(
        `${RULE_USAGE_API_BASE}/rules/${encodeURIComponent(input.id)}/toggle`,
        { status: input.nextStatus },
      );
      if (res === null || typeof res !== 'object' || typeof res.id !== 'string') {
        throw new RuleUsageError(RuleUsageErrorCode.UNKNOWN, '规则切换响应格式非法');
      }
      return res;
    },
  };
}

// ---------------------------------------------------------------------------
// service：业务逻辑
// ---------------------------------------------------------------------------

export function filterRules(items: RuleUsageItem[], query: RuleUsageQuery): RuleUsageItem[] {
  const kw = query.keyword.toLowerCase();
  return items.filter((item) => {
    if (query.status !== 'all' && item.status !== query.status) {
      return false;
    }
    if (kw.length === 0) {
      return true;
    }
    return (
      item.name.toLowerCase().includes(kw) ||
      item.auditLevel.toLowerCase().includes(kw) ||
      item.id.toLowerCase().includes(kw)
    );
  });
}

export function formatAmountRange(minAmount: number, maxAmount: number | null): string {
  const fmt = (n: number): string =>
    n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (maxAmount === null) {
    return `≥ ${fmt(minAmount)} 元`;
  }
  return `${fmt(minAmount)} ~ ${fmt(maxAmount)} 元`;
}

export function toRuleUsageError(err: unknown): RuleUsageError {
  if (err instanceof RuleUsageError) {
    return err;
  }
  if (err instanceof Error) {
    return new RuleUsageError(RuleUsageErrorCode.NETWORK_ERROR, err.message);
  }
  return new RuleUsageError(RuleUsageErrorCode.UNKNOWN, '未知错误');
}

// ---------------------------------------------------------------------------
// 页面组件
// ---------------------------------------------------------------------------

export interface RuleUsagePageProps {
  /** 由 T-D2-api-client 注入的类型化 HTTP 客户端 */
  http: HttpClient;
}

export function RuleUsagePage(props: RuleUsagePageProps): React.ReactElement {
  const repo = useMemo(() => createRuleUsageRepo(props.http), [props.http]);

  const [keywordInput, setKeywordInput] = useState<string>('');
  const [statusInput, setStatusInput] = useState<RuleStatus | 'all'>('all');
  const [items, setItems] = useState<RuleUsageItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const load = useCallback(
    async (rawQuery: unknown): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        const query = validateQuery(rawQuery);
        const res = await repo.list(query);
        setItems(filterRules(res.items, query));
      } catch (err) {
        const e = toRuleUsageError(err);
        setError(`[${e.code}] ${e.message}`);
      } finally {
        setLoading(false);
      }
    },
    [repo],
  );

  useEffect(() => {
    void load({ keyword: '', status: 'all' });
  }, [load]);

  const onSearch = useCallback(
    (event: React.FormEvent<HTMLFormElement>): void => {
      event.preventDefault();
      void load({ keyword: keywordInput, status: statusInput });
    },
    [load, keywordInput, statusInput],
  );

  const onToggle = useCallback(
    async (item: RuleUsageItem): Promise<void> => {
      if (pendingId !== null) {
        return;
      }
      setPendingId(item.id);
      setError(null);
      try {
        const input = validateToggleInput({
          id: item.id,
          nextStatus: item.status === 'enabled' ? 'disabled' : 'enabled',
        });
        const res = await repo.toggle(input);
        setItems((prev) =>
          prev.map((it) =>
            it.id === res.id ? { ...it, status: res.status, updatedAt: res.updatedAt } : it,
          ),
        );
      } catch (err) {
        const e = toRuleUsageError(err);
        setError(`[${e.code}] ${e.message}`);
      } finally {
        setPendingId(null);
      }
    },
    [pendingId, repo],
  );

  return (
    <section className="rule-usage-page" data-testid="rule-usage-page">
      <header className="rule-usage-page__header">
        <h1>采购金额审核规则</h1>
        <p className="rule-usage-page__desc">
          按采购金额区间配置审核级别，金额命中区间时自动套用对应审核规则。
        </p>
      </header>

      <form className="rule-usage-page__filters" onSubmit={onSearch}>
        <label>
          关键字
          <input
            type="text"
            value={keywordInput}
            maxLength={64}
            placeholder="规则名称 / 审核级别 / ID"
            onChange={(e) => setKeywordInput(e.target.value)}
          />
        </label>
        <label>
          状态
          <select
            value={statusInput}
            onChange={(e) => setStatusInput(e.target.value as RuleStatus | 'all')}
          >
            <option value="all">全部</option>
            <option value="enabled">启用</option>
            <option value="disabled">停用</option>
          </select>
        </label>
        <button type="submit" disabled={loading}>
          {loading ? '查询中…' : '查询'}
        </button>
      </form>

      {error !== null ? (
        <div className="rule-usage-page__error" role="alert" data-testid="rule-usage-error">
          {error}
        </div>
      ) : null}

      <table className="rule-usage-page__table">
        <thead>
          <tr>
            <th>规则名称</th>
            <th>金额区间</th>
            <th>审核级别</th>
            <th>状态</th>
            <th>更新时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && !loading ? (
            <tr>
              <td colSpan={6} className="rule-usage-page__empty">
                暂无规则数据
              </td>
            </tr>
          ) : (
            items.map((item) => (
              <tr key={item.id} data-testid={`rule-row-${item.id}`}>
                <td>{item.name}</td>
                <td>{formatAmountRange(item.minAmount, item.maxAmount)}</td>
                <td>{item.auditLevel}</td>
                <td>{item.status === 'enabled' ? '启用' : '停用'}</td>
                <td>{item.updatedAt}</td>
                <td>
                  <button
                    type="button"
                    disabled={pendingId !== null}
                    onClick={() => {
                      void onToggle(item);
                    }}
                  >
                    {item.status === 'enabled' ? '停用' : '启用'}
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </section>
  );
}

export default RuleUsagePage;
