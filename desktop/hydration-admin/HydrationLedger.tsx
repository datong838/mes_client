import React, { useCallback, useEffect, useState } from 'react';
import type { ApiError, HydrationAdminApi, LedgerEntry } from './api.js';

export interface HydrationLedgerProps {
  api: HydrationAdminApi;
  tenantId: string;
  resourceId?: string;
  limit?: number;
}

type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; entries: LedgerEntry[] }
  | { kind: 'error'; error: ApiError };

export function HydrationLedger(props: HydrationLedgerProps): React.ReactElement {
  const { api, tenantId, resourceId, limit } = props;
  const [state, setState] = useState<LoadState>({ kind: 'idle' });

  const load = useCallback(async (): Promise<void> => {
    setState({ kind: 'loading' });
    const result = await api.listLedger({ tenantId, resourceId, limit });
    if (result.ok) {
      setState({ kind: 'ready', entries: result.data });
    } else {
      setState({ kind: 'error', error: result.error });
    }
  }, [api, tenantId, resourceId, limit]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section className="hydration-ledger" data-testid="hydration-ledger">
      <header className="hydration-ledger__header">
        <h2>Hydration Ledger</h2>
        <button type="button" onClick={() => void load()} disabled={state.kind === 'loading'}>
          Refresh
        </button>
      </header>
      {state.kind === 'loading' && <p className="hydration-ledger__status">Loading…</p>}
      {state.kind === 'error' && (
        <p className="hydration-ledger__error" role="alert">
          {state.error.code}: {state.error.message}
        </p>
      )}
      {state.kind === 'ready' && state.entries.length === 0 && (
        <p className="hydration-ledger__empty">No ledger entries.</p>
      )}
      {state.kind === 'ready' && state.entries.length > 0 && (
        <table className="hydration-ledger__table">
          <thead>
            <tr>
              <th>Entry</th>
              <th>Resource</th>
              <th>Direction</th>
              <th>Amount</th>
              <th>Occurred</th>
              <th>Note</th>
            </tr>
          </thead>
          <tbody>
            {state.entries.map((entry) => (
              <tr key={entry.entryId}>
                <td>{entry.entryId}</td>
                <td>{entry.resourceId}</td>
                <td>{entry.direction}</td>
                <td>{entry.amount}</td>
                <td>{entry.occurredAt}</td>
                <td>{entry.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default HydrationLedger;
