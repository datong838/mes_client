import React, { useCallback, useState } from 'react';
import type { ApiError, GrantRecord, HydrationAdminApi, Receipt } from './api.js';

export interface HydrationGrantProps {
  api: HydrationAdminApi;
  tenantId: string;
  resourceId: string;
  onGranted?: (grant: GrantRecord, receipt: Receipt) => void;
}

type SubmitState =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'success'; grant: GrantRecord; receipt: Receipt }
  | { kind: 'error'; error: ApiError };

export function HydrationGrant(props: HydrationGrantProps): React.ReactElement {
  const { api, tenantId, resourceId, onGranted } = props;
  const [amount, setAmount] = useState<string>('');
  const [expiresAt, setExpiresAt] = useState<string>('');
  const [idempotencyKey, setIdempotencyKey] = useState<string>('');
  const [state, setState] = useState<SubmitState>({ kind: 'idle' });

  const submit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      setState({ kind: 'submitting' });
      const parsedAmount = Number(amount);
      const result = await api.grant({
        tenantId,
        resourceId,
        amount: parsedAmount,
        expiresAt,
        idempotencyKey: idempotencyKey.trim().length > 0 ? idempotencyKey.trim() : undefined,
      });
      if (result.ok) {
        setState({ kind: 'success', grant: result.data, receipt: result.receipt });
        if (onGranted !== undefined) {
          onGranted(result.data, result.receipt);
        }
      } else {
        setState({ kind: 'error', error: result.error });
      }
    },
    [api, tenantId, resourceId, amount, expiresAt, idempotencyKey, onGranted],
  );

  return (
    <section className="hydration-grant" data-testid="hydration-grant">
      <h2>Create Hydration Grant</h2>
      <form onSubmit={(event) => void submit(event)}>
        <label>
          Amount
          <input
            type="number"
            min="0"
            step="any"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            required
          />
        </label>
        <label>
          Expires At
          <input
            type="datetime-local"
            value={expiresAt}
            onChange={(event) => setExpiresAt(event.target.value)}
            required
          />
        </label>
        <label>
          Idempotency Key
          <input
            type="text"
            value={idempotencyKey}
            onChange={(event) => setIdempotencyKey(event.target.value)}
            placeholder="optional"
          />
        </label>
        <button type="submit" disabled={state.kind === 'submitting'}>
          {state.kind === 'submitting' ? 'Submitting…' : 'Grant'}
        </button>
      </form>
      {state.kind === 'error' && (
        <p className="hydration-grant__error" role="alert">
          {state.error.code}: {state.error.message}
        </p>
      )}
      {state.kind === 'success' && (
        <dl className="hydration-grant__result">
          <dt>Grant</dt>
          <dd>{state.grant.grantId}</dd>
          <dt>Status</dt>
          <dd>{state.grant.status}</dd>
          <dt>Receipt</dt>
          <dd>{state.receipt.receiptId}</dd>
          <dt>Replayed</dt>
          <dd>{state.receipt.replayed ? 'yes' : 'no'}</dd>
        </dl>
      )}
    </section>
  );
}

export default HydrationGrant;
