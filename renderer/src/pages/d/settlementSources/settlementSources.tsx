import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface SettlementSource {
  id: string;
  sourceType: 'contract' | 'invoice' | 'acceptance' | 'payment' | 'other';
  sourceNo: string;
  title: string;
  amount: number;
  currency: string;
  status: 'pending' | 'matched' | 'mismatched' | 'ignored';
  updatedAt: string;
}

export interface SettlementSourcesApi {
  list(params: { settlementId: string }): Promise<SettlementSource[]>;
  reconcile(params: {
    settlementId: string;
    sourceIds: string[];
  }): Promise<{ reconciled: number; mismatched: number }>;
}

export interface SettlementSourcesPageProps {
  settlementId: string;
  api: SettlementSourcesApi;
}

type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; rows: SettlementSource[] };

const SOURCE_TYPE_LABEL: Record<SettlementSource['sourceType'], string> = {
  contract: '合同',
  invoice: '发票',
  acceptance: '验收单',
  payment: '付款凭证',
  other: '其他',
};

const STATUS_LABEL: Record<SettlementSource['status'], string> = {
  pending: '待核对',
  matched: '已匹配',
  mismatched: '不一致',
  ignored: '已忽略',
};

function formatAmount(amount: number, currency: string): string {
  if (!Number.isFinite(amount)) {
    return '-';
  }
  return `${currency} ${amount.toFixed(2)}`;
}

function validateSettlementId(settlementId: string): string | null {
  if (typeof settlementId !== 'string' || settlementId.trim().length === 0) {
    return 'E_INVALID_SETTLEMENT_ID: 结算单号不能为空';
  }
  return null;
}

export function SettlementSourcesPage(props: SettlementSourcesPageProps): React.ReactElement {
  const { settlementId, api } = props;
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [message, setMessage] = useState<string>('');

  const load = useCallback(async (): Promise<void> => {
    const invalid = validateSettlementId(settlementId);
    if (invalid !== null) {
      setState({ kind: 'error', message: invalid });
      return;
    }
    setState({ kind: 'loading' });
    try {
      const rows = await api.list({ settlementId });
      setState({ kind: 'ready', rows });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setState({ kind: 'error', message: `E_LOAD_FAILED: ${msg}` });
    }
  }, [api, settlementId]);

  useEffect(() => {
    void load();
  }, [load]);

  const rows = state.kind === 'ready' ? state.rows : [];

  const selectedIds = useMemo(
    () => Object.keys(selected).filter((id) => selected[id] === true),
    [selected],
  );

  const toggle = useCallback((id: string): void => {
    setSelected((prev) => ({ ...prev, [id]: prev[id] !== true }));
  }, []);

  const reconcile = useCallback(async (): Promise<void> => {
    if (submitting) {
      return;
    }
    if (selectedIds.length === 0) {
      setMessage('E_NO_SELECTION: 请至少选择一条结算资料');
      return;
    }
    setSubmitting(true);
    setMessage('');
    try {
      const result = await api.reconcile({ settlementId, sourceIds: selectedIds });
      setMessage(`核对完成：匹配 ${result.reconciled} 条，不一致 ${result.mismatched} 条`);
      setSelected({});
      await load();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setMessage(`E_RECONCILE_FAILED: ${msg}`);
    } finally {
      setSubmitting(false);
    }
  }, [api, load, selectedIds, settlementId, submitting]);

  return (
    <div className="settlement-sources-page" data-testid="settlement-sources-page">
      <header className="settlement-sources-header">
        <h2>多来源结算资料核对</h2>
        <span className="settlement-id" data-testid="settlement-id">
          结算单：{settlementId}
        </span>
      </header>

      {state.kind === 'loading' && (
        <div className="loading" data-testid="loading">
          加载中…
        </div>
      )}

      {state.kind === 'error' && (
        <div className="error" role="alert" data-testid="error">
          {state.message}
          <button type="button" onClick={() => void load()}>
            重试
          </button>
        </div>
      )}

      {state.kind === 'ready' && (
        <table className="settlement-sources-table" data-testid="sources-table">
          <thead>
            <tr>
              <th>选择</th>
              <th>来源类型</th>
              <th>来源单号</th>
              <th>标题</th>
              <th>金额</th>
              <th>状态</th>
              <th>更新时间</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} data-testid="empty">
                  暂无结算资料
                </td>
              </tr>
            )}
            {rows.map((row) => (
              <tr key={row.id} data-testid={`row-${row.id}`}>
                <td>
                  <input
                    type="checkbox"
                    aria-label={`选择 ${row.sourceNo}`}
                    checked={selected[row.id] === true}
                    onChange={() => toggle(row.id)}
                  />
                </td>
                <td>{SOURCE_TYPE_LABEL[row.sourceType] ?? '来源缺失'}</td>
                <td>{row.sourceNo || '来源缺失'}</td>
                <td>{row.title || '来源缺失'}</td>
                <td>{formatAmount(row.amount, row.currency)}</td>
                <td data-status={row.status}>{STATUS_LABEL[row.status] ?? '来源缺失'}</td>
                <td>{row.updatedAt || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <footer className="settlement-sources-actions">
        <button
          type="button"
          disabled={submitting || state.kind !== 'ready'}
          onClick={() => void reconcile()}
          data-testid="reconcile-button"
        >
          {submitting ? '核对中…' : '核对所选资料'}
        </button>
        <span className="message" data-testid="message">
          {message}
        </span>
      </footer>
    </div>
  );
}

export default SettlementSourcesPage;
