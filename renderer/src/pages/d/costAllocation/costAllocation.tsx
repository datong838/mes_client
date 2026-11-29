import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-costAllocation
 * 页面：材料费用归属草稿（模块 TNET / 域 page）
 * 依赖：T-D2-api-client 类型化 HTTP 客户端（接真 API，不 mock）
 * 上游：T-cost.calculateDraft 提供草稿计算接口
 */

export interface CostAllocationDraftLine {
  id: string;
  materialCode: string;
  materialName: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  allocationTarget: string;
  allocationRatio: number;
}

export interface CostAllocationDraft {
  draftId: string;
  projectCode: string;
  projectName: string;
  currency: string;
  totalAmount: number;
  status: 'DRAFT' | 'CONFIRMED';
  lines: CostAllocationDraftLine[];
  updatedAt: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export interface HttpClientLike {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export interface CostAllocationPageProps {
  /** 类型化 HTTP 客户端（来自 T-D2-api-client），必须注入真实实现 */
  client: HttpClientLike;
  /** 项目编码，用于加载草稿 */
  projectCode: string;
  /** 可选：外部注入的初始草稿（用于 SSR/测试） */
  initialDraft?: CostAllocationDraft | null;
}

export const COST_ALLOCATION_DRAFT_PATH = '/api/tnet/cost/calculateDraft';
export const COST_ALLOCATION_CONFIRM_PATH = '/api/tnet/cost/calculateDraft/confirm';

export type PageState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; draft: CostAllocationDraft }
  | { kind: 'error'; error: ApiErrorShape };

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

/** 入参校验：projectCode 必填且格式合法 */
export function validateProjectCode(projectCode: unknown): ValidationResult {
  const errors: string[] = [];
  if (typeof projectCode !== 'string' || projectCode.trim().length === 0) {
    errors.push('E_INVALID_PROJECT_CODE: projectCode 不能为空');
  } else if (!/^[A-Za-z0-9_-]{2,64}$/.test(projectCode.trim())) {
    errors.push('E_INVALID_PROJECT_CODE: projectCode 仅允许字母数字下划线中划线，长度 2-64');
  }
  return { ok: errors.length === 0, errors };
}

/** 入参校验：草稿响应结构 */
export function validateDraftPayload(payload: unknown): ValidationResult {
  const errors: string[] = [];
  if (payload === null || typeof payload !== 'object') {
    errors.push('E_INVALID_DRAFT: 草稿响应不是对象');
    return { ok: false, errors };
  }
  const p = payload as Record<string, unknown>;
  if (typeof p.draftId !== 'string' || p.draftId.length === 0) {
    errors.push('E_INVALID_DRAFT: draftId 缺失');
  }
  if (typeof p.projectCode !== 'string' || p.projectCode.length === 0) {
    errors.push('E_INVALID_DRAFT: projectCode 缺失');
  }
  if (typeof p.totalAmount !== 'number' || !Number.isFinite(p.totalAmount)) {
    errors.push('E_INVALID_DRAFT: totalAmount 非法');
  }
  if (!Array.isArray(p.lines)) {
    errors.push('E_INVALID_DRAFT: lines 必须是数组');
  }
  return { ok: errors.length === 0, errors };
}

/** 幂等键：同一项目同一草稿的确认请求只提交一次 */
export function buildIdempotencyKey(projectCode: string, draftId: string): string {
  return `costAllocation:${projectCode}:${draftId}`;
}

/** 金额格式化 */
export function formatAmount(amount: number, currency: string): string {
  if (!Number.isFinite(amount)) return '-';
  const fixed = amount.toFixed(2);
  return `${currency} ${fixed}`;
}

/** 归属比例格式化 */
export function formatRatio(ratio: number): string {
  if (!Number.isFinite(ratio)) return '-';
  return `${(ratio * 100).toFixed(1)}%`;
}

/** 汇总行金额 */
export function sumLines(lines: CostAllocationDraftLine[]): number {
  return lines.reduce((acc, line) => acc + (Number.isFinite(line.amount) ? line.amount : 0), 0);
}

interface LoadDraftResult {
  state: PageState;
}

/** service 层：加载草稿（含校验） */
export async function loadDraft(
  client: HttpClientLike,
  projectCode: string,
): Promise<LoadDraftResult> {
  const codeCheck = validateProjectCode(projectCode);
  if (!codeCheck.ok) {
    return { state: { kind: 'error', error: { code: 'E_INVALID_PROJECT_CODE', message: codeCheck.errors.join('; ') } } };
  }
  try {
    const payload = await client.get<unknown>(
      `${COST_ALLOCATION_DRAFT_PATH}?projectCode=${encodeURIComponent(projectCode.trim())}`,
    );
    const draftCheck = validateDraftPayload(payload);
    if (!draftCheck.ok) {
      return { state: { kind: 'error', error: { code: 'E_INVALID_DRAFT', message: draftCheck.errors.join('; ') } } };
    }
    return { state: { kind: 'ready', draft: payload as CostAllocationDraft } };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { state: { kind: 'error', error: { code: 'E_LOAD_FAILED', message } } };
  }
}

/** service 层：确认草稿（幂等） */
export async function confirmDraft(
  client: HttpClientLike,
  draft: CostAllocationDraft,
  submittedKeys: Set<string>,
): Promise<{ ok: boolean; error?: ApiErrorShape; duplicated?: boolean }> {
  const key = buildIdempotencyKey(draft.projectCode, draft.draftId);
  if (submittedKeys.has(key)) {
    return { ok: true, duplicated: true };
  }
  if (draft.status === 'CONFIRMED') {
    submittedKeys.add(key);
    return { ok: true, duplicated: true };
  }
  try {
    await client.post<unknown>(COST_ALLOCATION_CONFIRM_PATH, {
      draftId: draft.draftId,
      projectCode: draft.projectCode,
      idempotencyKey: key,
    });
    submittedKeys.add(key);
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: { code: 'E_CONFIRM_FAILED', message } };
  }
}

export function CostAllocationPage(props: CostAllocationPageProps): React.ReactElement {
  const { client, projectCode, initialDraft } = props;
  const [state, setState] = useState<PageState>(
    initialDraft ? { kind: 'ready', draft: initialDraft } : { kind: 'idle' },
  );
  const [confirmError, setConfirmError] = useState<ApiErrorShape | null>(null);
  const [confirming, setConfirming] = useState<boolean>(false);
  const submittedKeys = useMemo<Set<string>>(() => new Set<string>(), []);

  const refresh = useCallback(async (): Promise<void> => {
    setState({ kind: 'loading' });
    const result = await loadDraft(client, projectCode);
    setState(result.state);
  }, [client, projectCode]);

  useEffect(() => {
    if (!initialDraft) {
      void refresh();
    }
  }, [initialDraft, refresh]);

  const handleConfirm = useCallback(async (): Promise<void> => {
    if (state.kind !== 'ready') return;
    setConfirming(true);
    setConfirmError(null);
    const result = await confirmDraft(client, state.draft, submittedKeys);
    setConfirming(false);
    if (!result.ok && result.error) {
      setConfirmError(result.error);
      return;
    }
    if (!result.duplicated) {
      setState({ kind: 'ready', draft: { ...state.draft, status: 'CONFIRMED' } });
    }
  }, [client, state, submittedKeys]);

  const draft = state.kind === 'ready' ? state.draft : null;
  const computedTotal = draft ? sumLines(draft.lines) : 0;

  return (
    <div className="tnet-page tnet-cost-allocation" data-testid="cost-allocation-page">
      <header className="tnet-page__header">
        <h1>材料费用归属草稿</h1>
        <div className="tnet-page__meta">
          <span data-testid="project-code">项目：{projectCode}</span>
          {draft ? (
            <span data-testid="draft-status">状态：{draft.status === 'CONFIRMED' ? '已确认' : '草稿'}</span>
          ) : null}
        </div>
      </header>

      {state.kind === 'loading' ? (
        <div className="tnet-page__loading" data-testid="loading">加载中…</div>
      ) : null}

      {state.kind === 'error' ? (
        <div className="tnet-page__error" data-testid="error">
          <strong>{state.error.code}</strong>
          <span>{state.error.message}</span>
          <button type="button" onClick={() => void refresh()}>
            重试
          </button>
        </div>
      ) : null}

      {draft ? (
        <section className="tnet-cost-allocation__body">
          <div className="tnet-cost-allocation__summary" data-testid="summary">
            <span>草稿号：{draft.draftId}</span>
            <span>项目名称：{draft.projectName}</span>
            <span data-testid="total-amount">合计：{formatAmount(draft.totalAmount, draft.currency)}</span>
            <span data-testid="computed-total">明细合计：{formatAmount(computedTotal, draft.currency)}</span>
            <span>更新时间：{draft.updatedAt}</span>
          </div>

          <table className="tnet-cost-allocation__table" data-testid="lines-table">
            <thead>
              <tr>
                <th>物料编码</th>
                <th>物料名称</th>
                <th>数量</th>
                <th>单价</th>
                <th>金额</th>
                <th>归属对象</th>
                <th>归属比例</th>
              </tr>
            </thead>
            <tbody>
              {draft.lines.map((line) => (
                <tr key={line.id} data-testid={`line-${line.id}`}>
                  <td>{line.materialCode}</td>
                  <td>{line.materialName}</td>
                  <td>{line.quantity}</td>
                  <td>{formatAmount(line.unitPrice, draft.currency)}</td>
                  <td>{formatAmount(line.amount, draft.currency)}</td>
                  <td>{line.allocationTarget}</td>
                  <td>{formatRatio(line.allocationRatio)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {confirmError ? (
            <div className="tnet-cost-allocation__confirm-error" data-testid="confirm-error">
              {confirmError.code}: {confirmError.message}
            </div>
          ) : null}

          <footer className="tnet-cost-allocation__actions">
            <button
              type="button"
              data-testid="confirm-button"
              disabled={confirming || draft.status === 'CONFIRMED'}
              onClick={() => void handleConfirm()}
            >
              {draft.status === 'CONFIRMED' ? '已确认' : confirming ? '提交中…' : '确认归属'}
            </button>
            <button type="button" data-testid="refresh-button" onClick={() => void refresh()}>
              刷新
            </button>
          </footer>
        </section>
      ) : null}
    </div>
  );
}

export default CostAllocationPage;
