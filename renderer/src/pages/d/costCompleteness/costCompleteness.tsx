import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-costCompleteness
 * API: D.page.costCompleteness (module TNET, domain page)
 *
 * 成本来源完整性页面：展示各成本来源（人工/材料/设备/外协/费用）的
 * 数据完整性检查结果，并支持重新拉取真实 API 数据。
 */

export type CostSourceKey =
  | 'labor'
  | 'material'
  | 'equipment'
  | 'outsourcing'
  | 'expense';

export interface CostSourceCompleteness {
  source: CostSourceKey;
  label: string;
  expected: number;
  received: number;
  missing: number;
  complete: boolean;
}

export interface CostCompletenessResponse {
  draftId: string;
  checkedAt: string;
  sources: CostSourceCompleteness[];
  overallComplete: boolean;
}

export interface CostCompletenessApi {
  getCostCompleteness(draftId: string): Promise<CostCompletenessResponse>;
}

export const SOURCE_LABELS: Record<CostSourceKey, string> = {
  labor: '人工',
  material: '材料',
  equipment: '设备',
  outsourcing: '外协',
  expense: '费用',
};

export interface CostCompletenessPageProps {
  api: CostCompletenessApi;
  draftId: string;
}

export type PageState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; code: string; message: string }
  | { status: 'ready'; data: CostCompletenessResponse };

export function validateDraftId(draftId: string): string | null {
  if (typeof draftId !== 'string' || draftId.trim().length === 0) {
    return 'E_INVALID_DRAFT_ID';
  }
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(draftId)) {
    return 'E_INVALID_DRAFT_ID';
  }
  return null;
}

export function normalizeResponse(
  raw: CostCompletenessResponse,
): CostCompletenessResponse {
  const sources = Array.isArray(raw.sources) ? raw.sources : [];
  const normalized = sources.map((s) => {
    const expected = Number.isFinite(s.expected) ? s.expected : 0;
    const received = Number.isFinite(s.received) ? s.received : 0;
    const missing = Math.max(expected - received, 0);
    return {
      source: s.source,
      label: s.label || SOURCE_LABELS[s.source] || String(s.source),
      expected,
      received,
      missing,
      complete: missing === 0 && expected > 0,
    };
  });
  return {
    draftId: raw.draftId,
    checkedAt: raw.checkedAt,
    sources: normalized,
    overallComplete: normalized.length > 0 && normalized.every((s) => s.complete),
  };
}

export function CostCompletenessPage(
  props: CostCompletenessPageProps,
): JSX.Element {
  const { api, draftId } = props;
  const [state, setState] = useState<PageState>({ status: 'idle' });
  const [reloadToken, setReloadToken] = useState(0);

  const load = useCallback(async () => {
    const invalid = validateDraftId(draftId);
    if (invalid) {
      setState({ status: 'error', code: invalid, message: '草稿编号非法' });
      return;
    }
    setState({ status: 'loading' });
    try {
      const raw = await api.getCostCompleteness(draftId);
      setState({ status: 'ready', data: normalizeResponse(raw) });
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code: unknown }).code)
          : 'E_API_FAILED';
      const message =
        err instanceof Error ? err.message : '成本来源完整性加载失败';
      setState({ status: 'error', code, message });
    }
  }, [api, draftId]);

  useEffect(() => {
    void load();
  }, [load, reloadToken]);

  const summary = useMemo(() => {
    if (state.status !== 'ready') return null;
    const total = state.data.sources.length;
    const complete = state.data.sources.filter((s) => s.complete).length;
    return { total, complete };
  }, [state]);

  return (
    <section
      className="cost-completeness-page"
      data-testid="cost-completeness-page"
      data-api="D.page.costCompleteness"
    >
      <header className="cost-completeness-header">
        <h1>成本来源完整性</h1>
        <p className="cost-completeness-subtitle">
          草稿：<span data-testid="draft-id">{draftId}</span>
        </p>
        <button
          type="button"
          data-testid="reload-button"
          onClick={() => setReloadToken((n) => n + 1)}
          disabled={state.status === 'loading'}
        >
          重新检查
        </button>
      </header>

      {state.status === 'loading' && (
        <div data-testid="loading">加载中…</div>
      )}

      {state.status === 'error' && (
        <div data-testid="error" role="alert">
          <span data-testid="error-code">{state.code}</span>
          <span data-testid="error-message">{state.message}</span>
        </div>
      )}

      {state.status === 'ready' && (
        <>
          <div
            className="cost-completeness-summary"
            data-testid="summary"
            data-overall-complete={String(state.data.overallComplete)}
          >
            <span data-testid="summary-complete">
              {summary ? summary.complete : 0}
            </span>
            <span> / </span>
            <span data-testid="summary-total">
              {summary ? summary.total : 0}
            </span>
            <span> 来源完整</span>
          </div>
          <table className="cost-completeness-table">
            <thead>
              <tr>
                <th>来源</th>
                <th>应有</th>
                <th>实收</th>
                <th>缺失</th>
                <th>状态</th>
              </tr>
            </thead>
            <tbody>
              {state.data.sources.map((s) => (
                <tr
                  key={s.source}
                  data-testid={`row-${s.source}`}
                  data-complete={String(s.complete)}
                >
                  <td>{s.label}</td>
                  <td>{s.expected}</td>
                  <td>{s.received}</td>
                  <td>{s.missing}</td>
                  <td>{s.complete ? '完整' : '缺失'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}

export default CostCompletenessPage;
