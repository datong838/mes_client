import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.ruleComparison —— 规则调整对照页面
 *
 * 数据来源：T-D2-api-client 提供的类型化 HTTP 客户端（接真 API，不 mock）。
 * 页面结构：左侧规则列表 + 右侧调整前后对照表 + 顶部筛选/刷新。
 */

export interface RuleComparisonItem {
  ruleId: string;
  ruleName: string;
  scope: string;
  beforeValue: string;
  afterValue: string;
  changedAt: string;
  operator: string;
  status: 'pending' | 'applied' | 'rejected';
}

export interface RuleComparisonQuery {
  keyword?: string;
  status?: RuleComparisonItem['status'] | 'all';
  page?: number;
  pageSize?: number;
}

export interface RuleComparisonResult {
  items: RuleComparisonItem[];
  total: number;
  page: number;
  pageSize: number;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 注入实现）。 */
export interface ApiClient {
  get<T>(path: string, params?: Record<string, unknown>): Promise<T>;
}

export const RULE_COMPARISON_API_PATH = '/api/tnet/page/ruleComparison';

export type ErrorCode =
  | 'INVALID_QUERY'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export class RuleComparisonError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'RuleComparisonError';
    this.code = code;
  }
}

const STATUS_SET: ReadonlySet<string> = new Set(['pending', 'applied', 'rejected', 'all']);

/** 入参校验：非法参数抛 INVALID_QUERY。 */
export function validateQuery(query: RuleComparisonQuery): Required<RuleComparisonQuery> {
  const keyword = (query.keyword ?? '').trim();
  if (keyword.length > 100) {
    throw new RuleComparisonError('INVALID_QUERY', 'keyword 长度不能超过 100');
  }
  const status = query.status ?? 'all';
  if (!STATUS_SET.has(status)) {
    throw new RuleComparisonError('INVALID_QUERY', `status 非法: ${String(status)}`);
  }
  const page = query.page ?? 1;
  if (!Number.isInteger(page) || page < 1) {
    throw new RuleComparisonError('INVALID_QUERY', 'page 必须为正整数');
  }
  const pageSize = query.pageSize ?? 20;
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new RuleComparisonError('INVALID_QUERY', 'pageSize 必须在 1..200 之间');
  }
  return { keyword, status, page, pageSize };
}

/** service：调用真 API 并做响应形状校验。 */
export async function fetchRuleComparison(
  client: ApiClient,
  query: RuleComparisonQuery,
): Promise<RuleComparisonResult> {
  const safe = validateQuery(query);
  let raw: unknown;
  try {
    raw = await client.get<unknown>(RULE_COMPARISON_API_PATH, {
      keyword: safe.keyword,
      status: safe.status,
      page: safe.page,
      pageSize: safe.pageSize,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new RuleComparisonError('NETWORK_ERROR', `请求失败: ${message}`);
  }
  if (raw === null || typeof raw !== 'object') {
    throw new RuleComparisonError('SERVER_ERROR', '响应格式非法');
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.items)) {
    throw new RuleComparisonError('SERVER_ERROR', '响应缺少 items 数组');
  }
  const items: RuleComparisonItem[] = obj.items.map((it, idx) => {
    if (it === null || typeof it !== 'object') {
      throw new RuleComparisonError('SERVER_ERROR', `items[${idx}] 非法`);
    }
    const r = it as Record<string, unknown>;
    const status = r.status;
    if (status !== 'pending' && status !== 'applied' && status !== 'rejected') {
      throw new RuleComparisonError('SERVER_ERROR', `items[${idx}].status 非法`);
    }
    return {
      ruleId: String(r.ruleId ?? ''),
      ruleName: String(r.ruleName ?? ''),
      scope: String(r.scope ?? ''),
      beforeValue: String(r.beforeValue ?? ''),
      afterValue: String(r.afterValue ?? ''),
      changedAt: String(r.changedAt ?? ''),
      operator: String(r.operator ?? ''),
      status,
    };
  });
  const total = typeof obj.total === 'number' ? obj.total : items.length;
  return { items, total, page: safe.page, pageSize: safe.pageSize };
}

export interface RuleComparisonPageProps {
  client: ApiClient;
}

const STATUS_LABEL: Record<RuleComparisonItem['status'], string> = {
  pending: '待生效',
  applied: '已生效',
  rejected: '已驳回',
};

export function RuleComparisonPage({ client }: RuleComparisonPageProps): React.ReactElement {
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<RuleComparisonQuery['status']>('all');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<RuleComparisonResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchRuleComparison(client, { keyword, status, page, pageSize: 20 });
      setData(result);
      setSelectedId((prev) => {
        if (prev && result.items.some((i) => i.ruleId === prev)) return prev;
        return result.items.length > 0 ? result.items[0].ruleId : null;
      });
    } catch (err) {
      if (err instanceof RuleComparisonError) {
        setError(`[${err.code}] ${err.message}`);
      } else {
        setError(err instanceof Error ? err.message : String(err));
      }
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [client, keyword, status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const selected = useMemo<RuleComparisonItem | null>(() => {
    if (!data || !selectedId) return null;
    return data.items.find((i) => i.ruleId === selectedId) ?? null;
  }, [data, selectedId]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div data-testid="rule-comparison-page">
      <ProtoPage
        eyebrow="SYS-03 / 规则调整对照"
        title="规则调整对照"
        hint={
          <>
            规则的调整前后对照：同一规则改了哪个值、谁改的、什么状态。
            调整前与调整后必须并排留——只留新值，事后没人说得清「原来是怎么算的」。
          </>
        }
        tabs={[
          { label: '规则对照（本步骤）', path: '/page/rule-comparison', current: true },
          { label: '规则草稿', path: '/page/rule-drafts' },
          { label: '规则与验证能力', path: '/page/configuration-governance' },
          { label: '全部页面', path: '/pages' },
        ]}
        stepLabel={{ title: '规则链', note: '规则草稿 → 调整 → 对照 → 生效 → 验证' }}
        steps={[
          { title: '规则草稿', owner: '配置岗', state: 'done' },
          { title: '调整申请', owner: '配置岗', state: 'done' },
          { title: '前后对照', owner: '主管 / 审核', state: 'current' },
          { title: '生效', owner: '配置岗' },
          { title: '能力验证', owner: '质量 / IT' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '规则', value: `${data?.total ?? 0} 条` },
              {
                label: '待生效',
                value: `${(data?.items ?? []).filter((i) => i.status === 'pending').length} 条`,
                tone: 'amber',
              },
            ]}
          />
        }
      >
      <div className="toolbar">
        <label htmlFor="rc-kw">搜索</label>
        <input
          id="rc-kw"
          placeholder="规则名称 / 规则ID"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <label htmlFor="rc-st">状态</label>
        <select
          id="rc-st"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as RuleComparisonQuery['status']);
            setPage(1);
          }}
        >
          <option value="all">全部</option>
          <option value="pending">待生效</option>
          <option value="applied">已生效</option>
          <option value="rejected">已驳回</option>
        </select>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </div>

      {error ? (
        <div className="notice" role="alert" data-testid="rule-comparison-error">
          <span>{error}</span>
        </div>
      ) : null}

      <ProtoSection
        title="规则与调整对照"
        meta={`共 ${data?.total ?? 0} 条`}
        lead="左侧选规则，右侧看调整前后。调整前与调整后并排——这是「改了什么」的唯一证据；待生效的调整还没影响计算。"
      >
      <div className="rule-comparison-body">
        <aside className="rule-comparison-list" data-testid="rule-comparison-list">
          {data && data.items.length === 0 ? <p>暂无数据</p> : null}
          <ul>
            {data?.items.map((item) => (
              <li
                key={item.ruleId}
                className={item.ruleId === selectedId ? 'active' : undefined}
                onClick={() => setSelectedId(item.ruleId)}
              >
                <span className="rule-name">{item.ruleName}</span>
                <span className={`rule-status rule-status-${item.status}`}>
                  {STATUS_LABEL[item.status]}
                </span>
              </li>
            ))}
          </ul>
        </aside>

        <section className="rule-comparison-detail" data-testid="rule-comparison-detail">
          {selected ? (
            <table>
              <tbody>
                <tr>
                  <th>规则ID</th>
                  <td>{selected.ruleId}</td>
                </tr>
                <tr>
                  <th>规则名称</th>
                  <td>{selected.ruleName}</td>
                </tr>
                <tr>
                  <th>作用域</th>
                  <td>{selected.scope}</td>
                </tr>
                <tr>
                  <th>调整前</th>
                  <td className="before">{selected.beforeValue}</td>
                </tr>
                <tr>
                  <th>调整后</th>
                  <td className="after">{selected.afterValue}</td>
                </tr>
                <tr>
                  <th>操作人</th>
                  <td>{selected.operator}</td>
                </tr>
                <tr>
                  <th>调整时间</th>
                  <td>{selected.changedAt}</td>
                </tr>
                <tr>
                  <th>状态</th>
                  <td>{STATUS_LABEL[selected.status]}</td>
                </tr>
              </tbody>
            </table>
          ) : (
            <p>请选择左侧规则查看对照详情</p>
          )}
        </section>
      </div>
      </ProtoSection>

      <footer className="rule-comparison-pager">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          上一页
        </button>
        <span>
          第 {page} / {totalPages} 页，共 {data?.total ?? 0} 条
        </span>
        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </footer>

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <p>
          <strong>调整前必须留。</strong> 每条对照都要有调整前与调整后两个值。只留新值，事后没人说得清原来怎么算的，也没法回滚。
        </p>
        <p>
          <strong>待生效不影响当前计算。</strong> 状态是「待生效」的调整还没进计算。把它当成已生效，口径就会算错。
        </p>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default RuleComparisonPage;
