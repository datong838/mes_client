import React, { useCallback, useState } from 'react';
import type { ApiError, HydrationAdminApi, Receipt, ReconcileReport } from './api.js';

export interface HydrationReconcileProps {
  api: HydrationAdminApi;
  tenantId: string;
  resourceId: string;
  onReconciled?: (report: ReconcileReport, receipt: Receipt) => void;
}

type RunState =
  | { kind: 'idle' }
  | { kind: 'running' }
  | { kind: 'done'; report: ReconcileReport; receipt: Receipt }
  | { kind: 'error'; error: ApiError };

export function HydrationReconcile(props: HydrationReconcileProps): React.ReactElement {
  const { api, tenantId, resourceId, onReconciled } = props;
  const [idempotencyKey, setIdempotencyKey] = useState<string>('');
  const [state, setState] = useState<RunState>({ kind: 'idle' });

  const run = useCallback(async (): Promise<void> => {
    setState({ kind: 'running' });
    const result = await api.reconcile({
      tenantId,
      resourceId,
      idempotencyKey: idempotencyKey.trim().length > 0 ? idempotencyKey.trim() : undefined,
    });
    if (result.ok) {
      setState({ kind: 'done', report: result.data, receipt: result.receipt });
      if (onReconciled !== undefined) {
        onReconciled(result.data, result.receipt);
      }
    } else {
      setState({ kind: 'error', error: result.error });
    }
  }, [api, tenantId, resourceId, idempotencyKey, onReconciled]);

  return (
    <section className="hydration-reconcile" data-testid="hydration-reconcile">
      <h2>Reconcile Hydration</h2>
      <label>
        Idempotency Key
        <input
          type="text"
          value={idempotencyKey}
          onChange={(event) => setIdempotencyKey(event.target.value)}
          placeholder="optional"
        />
      </label>
      <button type="button" onClick={() => void run()} disabled={state.kind === 'running'}>
        {state.kind === 'running' ? 'Reconciling…' : 'Reconcile'}
      </button>
      {state.kind === 'error' && (
        <p className="hydration-reconcile__error" role="alert">
          {state.error.code}: {state.error.message}
        </p>
      )}
      {state.kind === 'done' && (
        <dl className="hydration-reconcile__result">
          <dt>Report</dt>
          <dd>{state.report.reportId}</dd>
          <dt>Ledger Total</dt>
          <dd>{state.report.ledgerTotal}</dd>
          <dt>Grant Total</dt>
          <dd>{state.report.grantTotal}</dd>
          <dt>Delta</dt>
          <dd>{state.report.delta}</dd>
          <dt>Balanced</dt>
          <dd>{state.report.balanced ? 'yes' : 'no'}</dd>
          <dt>Receipt</dt>
          <dd>{state.receipt.receiptId}</dd>
          <dt>Replayed</dt>
          <dd>{state.receipt.replayed ? 'yes' : 'no'}</dd>
        </dl>
      )}
    </section>
  );
}

export default HydrationReconcile;
