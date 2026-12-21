import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * D.page.moldRetirement — 模具退役与再评估页面
 * 模块 TNET / 域 page
 *
 * 数据来源：真实 HTTP API（不 mock）。
 * 通过注入的 apiClient（T-D2-api-client 类型化 HTTP 客户端）访问后端。
 */

export interface MoldRetirementRecord {
  id: string;
  moldCode: string;
  moldName: string;
  status: 'ACTIVE' | 'RETIRED' | 'PENDING_REVIEW';
  retiredAt: string | null;
  retireReason: string | null;
  lastEvaluatedAt: string | null;
  evaluationScore: number | null;
  reEvaluationRequired: boolean;
}

export interface MoldRetirementListResponse {
  items: MoldRetirementRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export interface MoldRetirementQuery {
  keyword?: string;
  status?: MoldRetirementRecord['status'] | 'ALL';
  page: number;
  pageSize: number;
}

export interface ReEvaluatePayload {
  moldId: string;
  score: number;
  comment?: string;
  requestId: string;
}

export interface ReEvaluateResult {
  moldId: string;
  status: MoldRetirementRecord['status'];
  evaluatedAt: string;
}

/** 类型化 HTTP 客户端最小接口（由 T-D2-api-client 提供实现） */
export interface MoldRetirementApiClient {
  get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export interface MoldRetirementPageProps {
  apiClient: MoldRetirementApiClient;
  initialPageSize?: number;
  /** F108 模具族合并页内嵌：撤掉旧跨页页签与自写模具链，避免同页两套分段 */
  embedded?: boolean;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; code: string; message: string }
  | { kind: 'ready'; data: MoldRetirementListResponse };

export const MOLD_RETIREMENT_API_BASE = '/api/tnet/mold-retirement';

export class MoldRetirementValidationError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'MoldRetirementValidationError';
    this.code = code;
  }
}

const STATUS_LABEL: Record<string, string> = {
  ACTIVE: '在用',
  RETIRED: '已退役',
  PENDING_REVIEW: '待再评估',
  // 2026-12-04：真实接口实测返回 NOT_EVALUATED（老库没评过），原来没这个键 → 状态列全空
  NOT_EVALUATED: '未评估',
};

const STATUS_OPTIONS: Array<{ value: MoldRetirementQuery['status']; label: string }> = [
  { value: 'ALL', label: '全部' },
  { value: 'ACTIVE', label: '在用' },
  { value: 'RETIRED', label: '已退役' },
  { value: 'PENDING_REVIEW', label: '待再评估' },
];

/** 输入校验：查询参数 */
export function validateQuery(input: MoldRetirementQuery): MoldRetirementQuery {
  const page = Number(input.page);
  const pageSize = Number(input.pageSize);
  if (!Number.isInteger(page) || page < 1) {
    throw new MoldRetirementValidationError('INVALID_PAGE', '页码必须为大于等于 1 的整数');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 200) {
    throw new MoldRetirementValidationError('INVALID_PAGE_SIZE', '每页条数必须在 1 到 200 之间');
  }
  const status = input.status ?? 'ALL';
  if (!STATUS_OPTIONS.some((o) => o.value === status)) {
    throw new MoldRetirementValidationError('INVALID_STATUS', '非法的状态筛选值');
  }
  const keyword = (input.keyword ?? '').trim();
  if (keyword.length > 64) {
    throw new MoldRetirementValidationError('INVALID_KEYWORD', '关键字长度不能超过 64');
  }
  return { keyword: keyword || undefined, status, page, pageSize };
}

/** 输入校验：再评估提交 */
export function validateReEvaluate(input: ReEvaluatePayload): ReEvaluatePayload {
  const moldId = (input.moldId ?? '').trim();
  if (!moldId) {
    throw new MoldRetirementValidationError('INVALID_MOLD_ID', '模具 ID 不能为空');
  }
  const score = Number(input.score);
  if (!Number.isFinite(score) || score < 0 || score > 100) {
    throw new MoldRetirementValidationError('INVALID_SCORE', '评估分数必须在 0 到 100 之间');
  }
  const requestId = (input.requestId ?? '').trim();
  if (!requestId) {
    throw new MoldRetirementValidationError('INVALID_REQUEST_ID', '幂等请求 ID 不能为空');
  }
  const comment = (input.comment ?? '').trim();
  if (comment.length > 500) {
    throw new MoldRetirementValidationError('INVALID_COMMENT', '备注长度不能超过 500');
  }
  return { moldId, score, comment: comment || undefined, requestId };
}

/** service + repo：通过真实 API 拉取列表 */
export async function fetchMoldRetirements(
  apiClient: MoldRetirementApiClient,
  query: MoldRetirementQuery,
): Promise<MoldRetirementListResponse> {
  const valid = validateQuery(query);
  // 2026-12-04 修正：后端真实路由是 GET mold-retirement（无 /list 后缀）。
  const raw = await apiClient.get<MoldRetirementListResponse>(MOLD_RETIREMENT_API_BASE, {
    keyword: valid.keyword,
    status: valid.status === 'ALL' ? undefined : valid.status,
    page: valid.page,
    pageSize: valid.pageSize,
  });
  if (!raw || !Array.isArray(raw.items)) {
    throw new MoldRetirementValidationError('INVALID_RESPONSE', '服务端返回数据格式非法');
  }
  return raw;
}

/**
 * 2026-12-04 实测：`POST /api/tnet/mold-retirement/re-evaluate` 返回
 * `404 NO_CONTRACT — this REST path exists in no contract domain`
 * （后端只有 `GET mold-retirement`，没有再评估写入接口）。
 * 按钮保留但不假装能提交（置灰 + 页内说明来源缺失）；后端补接口后改 true 即恢复。
 */
export const MOLD_RE_EVALUATE_AVAILABLE = false;
export const MOLD_RE_EVALUATE_UNAVAILABLE =
  '当前只支持查看退役记录，再评估办理暂未开放——再评估按线下流程走工程结论。';

/** service：提交再评估（幂等，requestId 由调用方生成） */
export async function submitReEvaluation(
  apiClient: MoldRetirementApiClient,
  payload: ReEvaluatePayload,
): Promise<ReEvaluateResult> {
  const valid = validateReEvaluate(payload);
  const result = await apiClient.post<ReEvaluateResult>(`${MOLD_RETIREMENT_API_BASE}/re-evaluate`, valid);
  if (!result || !result.moldId) {
    throw new MoldRetirementValidationError('INVALID_RESPONSE', '服务端返回数据格式非法');
  }
  return result;
}

let requestSeq = 0;
export function nextRequestId(): string {
  requestSeq += 1;
  return `mold-retire-${Date.now()}-${requestSeq}`;
}

export function MoldRetirementPage(props: MoldRetirementPageProps): React.ReactElement {
  const { apiClient, initialPageSize = 20, embedded } = props;
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState<MoldRetirementQuery['status']>('ALL');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(initialPageSize);
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setState({ kind: 'loading' });
    try {
      const data = await fetchMoldRetirements(apiClient, { keyword, status, page, pageSize });
      setState({ kind: 'ready', data });
    } catch (err) {
      const code = err instanceof MoldRetirementValidationError ? err.code : 'NETWORK_ERROR';
      const message = err instanceof Error ? err.message : '加载失败';
      setState({ kind: 'error', code, message });
    }
  }, [apiClient, keyword, status, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = useMemo(() => {
    if (state.kind !== 'ready') return 1;
    return Math.max(1, Math.ceil(state.data.total / state.data.pageSize));
  }, [state]);

  const handleReEvaluate = useCallback(
    async (record: MoldRetirementRecord) => {
      setSubmittingId(record.id);
      setNotice(null);
      if (!MOLD_RE_EVALUATE_AVAILABLE) {
        setSubmittingId(null);
        setNotice(`再评估未提交：${MOLD_RE_EVALUATE_UNAVAILABLE}`);
        return;
      }
      try {
        const result = await submitReEvaluation(apiClient, {
          moldId: record.id,
          score: record.evaluationScore ?? 60,
          comment: '页面触发再评估',
          requestId: nextRequestId(),
        });
        setNotice(`模具 ${record.moldCode} 再评估完成，状态：${STATUS_LABEL[result.status]}`);
        await load();
      } catch (err) {
        const message = err instanceof Error ? err.message : '再评估失败';
        setNotice(`再评估失败：${message}`);
      } finally {
        setSubmittingId(null);
      }
    },
    [apiClient, load],
  );

  return (
    <div data-testid="mold-retirement-page">
      <ProtoPage
        eyebrow="模具退役与再评估"
        title="模具退役与再评估"
        hint={
          <>
            查看模具退役记录，并对需要再评估的模具发起评估。
            退役不是终点——退役后还能再评估，看能不能降级用，这要有工程结论。
          </>
        }
        tabs={embedded ? undefined : [
          { label: '退役再评估（本步骤）', path: '/page/mold-retirement', current: true },
          { label: '模具处置台账', path: '/more/mold-records' },
          { label: '模具寿命', path: '/more/mold-life' },
          { label: '模具台账', path: '/more/tooling' },
        ]}
        stepLabel={embedded ? undefined : { title: '模具链', note: '建档 → 上机 → 维护 → 退役 → 再评估' }}
        steps={embedded ? undefined : [
          { title: '建档定资格', owner: '模具岗', state: 'done' },
          { title: '上机累计', owner: '车间', state: 'done' },
          { title: '维护', owner: '维修', state: 'done' },
          { title: '退役', owner: '模具岗', state: 'current' },
          { title: '再评估', owner: '工程 / 质量' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '退役记录', value: `${state.kind === 'ready' ? state.data.total : 0} 条` },
              {
                label: '待再评估',
                value: `${state.kind === 'ready' ? state.data.items.filter((r) => r.reEvaluationRequired).length : 0} 条`,
                tone: 'amber',
              },
            ]}
          />
        }
      >
      <ProtoSection
        title="退役模具清单"
        meta={state.kind === 'ready' ? `共 ${state.data.total} 条` : '读取中'}
        lead="退役时间与原因说明它为什么下线；评估分数说明还能不能用。再评估只在标了「需再评估」的模具上可点——不是所有退役都能回收。"
      >
      {!MOLD_RE_EVALUATE_AVAILABLE && (
        <p className="source-missing-note" data-testid="mold-reevaluate-unavailable">
          {MOLD_RE_EVALUATE_UNAVAILABLE}
        </p>
      )}
      <div className="toolbar">
        <label htmlFor="mr-kw">搜索</label>
        <input
          id="mr-kw"
          type="text"
          value={keyword}
          placeholder="模具编号 / 名称"
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
        />
        <label htmlFor="mr-st">状态</label>
        <select
          id="mr-st"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as MoldRetirementQuery['status']);
            setPage(1);
          }}
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={String(opt.value)} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => void load()}>
          刷新
        </button>
      </div>

      {notice ? (
        <div className="notice" role="status">
          <span>{notice}</span>
        </div>
      ) : null}

      {state.kind === 'loading' ? <div data-testid="loading">加载中…</div> : null}

      {state.kind === 'error' ? (
        <div className="notice" role="alert" data-testid="error">
          <span>
            加载失败（{state.code}）：{state.message}
          </span>
        </div>
      ) : null}

      {state.kind === 'ready' ? (
        <>
          <div className="table-scroll">
          <table className="mold-retirement-page__table" data-testid="mold-table">
            <thead>
              <tr>
                <th>模具编号</th>
                <th>模具名称</th>
                <th>状态</th>
                <th>退役时间（无退役流程表）</th>
                <th>退役原因</th>
                <th>最近评估</th>
                <th>评估分数（评估后才有）</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {state.data.items.length === 0 ? (
                <tr>
                  <td colSpan={8} data-testid="empty">
                    暂无数据
                  </td>
                </tr>
              ) : (
                state.data.items.map((record) => (
                  <tr key={record.id} data-testid={`row-${record.id}`}>
                    <td>{record.moldCode}</td>
                    <td>{record.moldName}</td>
                    <td>{STATUS_LABEL[record.status] ?? record.status}</td>
                    <td>{record.retiredAt || '—'}</td>
                    <td>{record.retireReason || '—'}</td>
                    <td>{record.lastEvaluatedAt || '—'}</td>
                    <td>{record.evaluationScore === null || record.evaluationScore === undefined ? '—' : record.evaluationScore}</td>
                    <td>
                      <button
                        type="button"
                        disabled={!MOLD_RE_EVALUATE_AVAILABLE || submittingId === record.id || !record.reEvaluationRequired}
                        onClick={() => void handleReEvaluate(record)}
                        title={MOLD_RE_EVALUATE_AVAILABLE ? undefined : MOLD_RE_EVALUATE_UNAVAILABLE}
                      >
                        {submittingId === record.id ? '提交中…' : MOLD_RE_EVALUATE_AVAILABLE ? '再评估' : '再评估（暂未开放）'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </div>

          <footer className="mold-retirement-page__pager">
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              上一页
            </button>
            <span data-testid="pager-info">
              第 {state.data.page} / {totalPages} 页，共 {state.data.total} 条
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              下一页
            </button>
          </footer>
        </>
      ) : null}
      </ProtoSection>

      <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
        <p>
          <strong>退役 ≠ 报废。</strong> 退役是「不再用于原用途」；能不能降级使用或改作他用，要再评估给结论。一刀切报废会浪费还能用的模。
        </p>
        <p>
          <strong>再评估要有工程结论。</strong> 评估分数只是输入，能不能恢复使用要看工程判定。分数高不等于能用，还要看试模结果。
        </p>
      </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default MoldRetirementPage;
