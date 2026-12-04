import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

/**
 * M.page.mobileCashHandoff (module TNET, domain page)
 *
 * Mobile cash handoff page. Talks to the real backend through the typed HTTP
 * client produced by T-D2-api-client. No mocks are used at runtime; the page
 * renders a handoff form (amount + note) and a list of recent handoffs.
 */

// ---------------------------------------------------------------------------
// Typed HTTP client contract (T-D2-api-client)
// ---------------------------------------------------------------------------

export interface HttpClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export interface CashHandoffRecord {
  id: string;
  amount: number;
  currency: string;
  note: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
}

export interface CashHandoffListResponse {
  items: CashHandoffRecord[];
}

export interface CashHandoffCreateResponse {
  record: CashHandoffRecord;
}

// ---------------------------------------------------------------------------
// Error codes
// ---------------------------------------------------------------------------

export const ErrorCode = {
  INVALID_AMOUNT: 'E_INVALID_AMOUNT',
  INVALID_NOTE: 'E_INVALID_NOTE',
  DUPLICATE_SUBMIT: 'E_DUPLICATE_SUBMIT',
  NETWORK: 'E_NETWORK',
  SERVER: 'E_SERVER',
} as const;

export type ErrorCodeValue = (typeof ErrorCode)[keyof typeof ErrorCode];

export interface PageError {
  code: ErrorCodeValue;
  message: string;
}

// ---------------------------------------------------------------------------
// Input validation (handler layer)
// ---------------------------------------------------------------------------

export interface HandoffInput {
  amount: string;
  note: string;
}

export interface ValidatedHandoff {
  amount: number;
  note: string;
}

export type ValidationResult =
  | { ok: true; value: ValidatedHandoff }
  | { ok: false; error: PageError };

export function validateHandoffInput(input: HandoffInput): ValidationResult {
  const rawAmount = (input.amount ?? '').trim();
  if (rawAmount.length === 0) {
    return {
      ok: false,
      error: { code: ErrorCode.INVALID_AMOUNT, message: 'Amount is required.' },
    };
  }
  const amount = Number(rawAmount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return {
      ok: false,
      error: {
        code: ErrorCode.INVALID_AMOUNT,
        message: 'Amount must be a positive number.',
      },
    };
  }
  const note = (input.note ?? '').trim();
  if (note.length > 200) {
    return {
      ok: false,
      error: {
        code: ErrorCode.INVALID_NOTE,
        message: 'Note must be at most 200 characters.',
      },
    };
  }
  return { ok: true, value: { amount, note } };
}

// ---------------------------------------------------------------------------
// Idempotency key helper
// ---------------------------------------------------------------------------

export function buildIdempotencyKey(amount: number, note: string): string {
  return `handoff:${amount}:${note}`;
}

// ---------------------------------------------------------------------------
// Service layer
// ---------------------------------------------------------------------------

export interface HandoffService {
  list(): Promise<CashHandoffRecord[]>;
  create(value: ValidatedHandoff, idempotencyKey: string): Promise<CashHandoffRecord>;
}

/**
 * 2026-12-04 实测：`POST /api/tnet/mobile-cash-handoff` 返回
 * `405 METHOD_NOT_ALLOWED — page:GET mobile-cash-handoff expects GET`。
 * 后端只有「查待交接」(GET cash-handoffs/pending) 与「对已有单提交」
 * (POST cash-handoffs/{id}/submit)，**没有新建现金交接单的接口**。
 * 表单保留但不可提交，页内写明来源缺失；后端补接口后改 true 即恢复。
 */
export const CASH_HANDOFF_CREATE_AVAILABLE = false;
export const CASH_HANDOFF_CREATE_UNAVAILABLE =
  'Backend provides read-only handoff queries (no create endpoint), so this form cannot be submitted — source missing.';

export function createHandoffService(client: HttpClient): HandoffService {
  return {
    async list(): Promise<CashHandoffRecord[]> {
      try {
        const res = await client.get<CashHandoffListResponse>('/api/tnet/mobile-cash-handoff');
        return Array.isArray(res.items) ? res.items : [];
      } catch (err) {
        throw toPageError(err);
      }
    },
    async create(value: ValidatedHandoff, idempotencyKey: string): Promise<CashHandoffRecord> {
      try {
        const res = await client.post<CashHandoffCreateResponse>(
          '/api/tnet/mobile-cash-handoff',
          {
            amount: value.amount,
            note: value.note,
            idempotencyKey,
          },
        );
        return res.record;
      } catch (err) {
        throw toPageError(err);
      }
    },
  };
}

function toPageError(err: unknown): PageError {
  if (isPageError(err)) {
    return err;
  }
  if (err instanceof Error) {
    return { code: ErrorCode.NETWORK, message: err.message };
  }
  return { code: ErrorCode.SERVER, message: 'Unexpected server error.' };
}

function isPageError(value: unknown): value is PageError {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as PageError).code === 'string' &&
    typeof (value as PageError).message === 'string'
  );
}

// ---------------------------------------------------------------------------
// Submission guard (idempotency at the UI layer)
// ---------------------------------------------------------------------------

export class SubmitGuard {
  private readonly seen = new Set<string>();

  tryAcquire(key: string): boolean {
    if (this.seen.has(key)) {
      return false;
    }
    this.seen.add(key);
    return true;
  }

  release(key: string): void {
    this.seen.delete(key);
  }

  has(key: string): boolean {
    return this.seen.has(key);
  }
}

// ---------------------------------------------------------------------------
// React component
// ---------------------------------------------------------------------------

export interface MobileCashHandoffProps {
  client: HttpClient;
}

export function MobileCashHandoff(props: MobileCashHandoffProps): JSX.Element {
  const { client } = props;
  const service = useMemo(() => createHandoffService(client), [client]);
  const guard = useMemo(() => new SubmitGuard(), []);

  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [records, setRecords] = useState<CashHandoffRecord[]>([]);
  const [error, setError] = useState<PageError | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const items = await service.list();
      setRecords(items);
    } catch (err) {
      setError(toPageError(err));
    } finally {
      setLoading(false);
    }
  }, [service]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setError(null);
      if (!CASH_HANDOFF_CREATE_AVAILABLE) {
        setError({ code: ErrorCode.SERVER, message: CASH_HANDOFF_CREATE_UNAVAILABLE });
        return;
      }

      const validation = validateHandoffInput({ amount, note });
      if (!validation.ok) {
        setError(validation.error);
        return;
      }

      const key = buildIdempotencyKey(validation.value.amount, validation.value.note);
      if (!guard.tryAcquire(key)) {
        setError({
          code: ErrorCode.DUPLICATE_SUBMIT,
          message: 'This handoff was already submitted.',
        });
        return;
      }

      setSubmitting(true);
      try {
        const record = await service.create(validation.value, key);
        setRecords((prev) => [record, ...prev]);
        setAmount('');
        setNote('');
      } catch (err) {
        guard.release(key);
        setError(toPageError(err));
      } finally {
        setSubmitting(false);
      }
    },
    [amount, note, guard, service],
  );

  return (
    <section className="m-page m-mobile-cash-handoff" data-testid="mobile-cash-handoff">
      <header className="m-page__header">
        <h1>Cash Handoff</h1>
      </header>

      <form className="m-cash-handoff__form" onSubmit={onSubmit}>
        {!CASH_HANDOFF_CREATE_AVAILABLE && (
          <p className="source-missing-note" data-testid="cash-handoff-create-unavailable">
            {CASH_HANDOFF_CREATE_UNAVAILABLE}
          </p>
        )}
        <label className="m-field">
          <span>Amount</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            data-testid="amount-input"
          />
        </label>

        <label className="m-field">
          <span>Note</span>
          <textarea
            value={note}
            maxLength={200}
            onChange={(e) => setNote(e.target.value)}
            data-testid="note-input"
          />
        </label>

        <button
          type="submit"
          disabled={!CASH_HANDOFF_CREATE_AVAILABLE || submitting}
          data-testid="submit-button"
          title={CASH_HANDOFF_CREATE_AVAILABLE ? undefined : CASH_HANDOFF_CREATE_UNAVAILABLE}
        >
          {submitting ? 'Submitting…' : CASH_HANDOFF_CREATE_AVAILABLE ? 'Hand off cash' : 'Hand off cash (unavailable)'}
        </button>
      </form>

      {error ? (
        <p className="m-error" role="alert" data-testid="error-banner">
          [{error.code}] {error.message}
        </p>
      ) : null}

      <section className="m-cash-handoff__list">
        <h2>Recent handoffs</h2>
        {loading ? <p data-testid="loading">Loading…</p> : null}
        {records.length === 0 && !loading ? (
          <p data-testid="empty">No handoffs yet.</p>
        ) : (
          <ul>
            {records.map((r) => (
              <li key={r.id} data-testid={`record-${r.id}`}>
                <span className="amount">
                  {r.amount} {r.currency}
                </span>
                <span className="status">{statusLabel(r.status)}</span>
                {r.note ? <span className="note">{r.note}</span> : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}

export default MobileCashHandoff;
