import { describe, expect, it, vi } from 'vitest';
import {
  buildIdempotencyKey,
  createHandoffService,
  ErrorCode,
  SubmitGuard,
  validateHandoffInput,
  type CashHandoffRecord,
  type HttpClient,
} from './mobileCashHandoff.js';

function makeRecord(overrides: Partial<CashHandoffRecord> = {}): CashHandoffRecord {
  return {
    id: 'h-1',
    amount: 100,
    currency: 'CNY',
    note: 'shift change',
    status: 'pending',
    createdAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeClient(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [makeRecord()] })),
    post: vi.fn(async () => ({ record: makeRecord({ id: 'h-2' }) })),
    ...overrides,
  } as unknown as HttpClient;
}

describe('validateHandoffInput', () => {
  it('accepts a valid amount and note', () => {
    const result = validateHandoffInput({ amount: ' 12.5 ', note: ' ok ' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.amount).toBe(12.5);
      expect(result.value.note).toBe('ok');
    }
  });

  it('rejects an empty or non-positive amount', () => {
    const empty = validateHandoffInput({ amount: '', note: '' });
    expect(empty.ok).toBe(false);
    if (!empty.ok) {
      expect(empty.error.code).toBe(ErrorCode.INVALID_AMOUNT);
    }

    const negative = validateHandoffInput({ amount: '-3', note: '' });
    expect(negative.ok).toBe(false);
    if (!negative.ok) {
      expect(negative.error.code).toBe(ErrorCode.INVALID_AMOUNT);
    }
  });

  it('rejects an over-long note', () => {
    const result = validateHandoffInput({ amount: '10', note: 'x'.repeat(201) });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(ErrorCode.INVALID_NOTE);
    }
  });
});

describe('createHandoffService', () => {
  it('lists records from the real API endpoint', async () => {
    const client = makeClient();
    const service = createHandoffService(client);
    const items = await service.list();
    expect(items).toHaveLength(1);
    expect(client.get).toHaveBeenCalledWith('/api/tnet/mobile-cash-handoff');
  });

  it('creates a record and forwards the idempotency key', async () => {
    const client = makeClient();
    const service = createHandoffService(client);
    const record = await service.create({ amount: 50, note: 'n' }, 'key-1');
    expect(record.id).toBe('h-2');
    expect(client.post).toHaveBeenCalledWith('/api/tnet/mobile-cash-handoff', {
      amount: 50,
      note: 'n',
      idempotencyKey: 'key-1',
    });
  });

  it('wraps transport failures into a page error', async () => {
    const client = makeClient({
      get: vi.fn(async () => {
        throw new Error('boom');
      }),
    });
    const service = createHandoffService(client);
    await expect(service.list()).rejects.toMatchObject({ code: ErrorCode.NETWORK });
  });
});

describe('SubmitGuard idempotency', () => {
  it('allows the first submission of a key', () => {
    const guard = new SubmitGuard();
    const key = buildIdempotencyKey(10, 'note');
    expect(guard.tryAcquire(key)).toBe(true);
    expect(guard.has(key)).toBe(true);
  });

  it('rejects a duplicate submission of the same key', () => {
    const guard = new SubmitGuard();
    const key = buildIdempotencyKey(10, 'note');
    expect(guard.tryAcquire(key)).toBe(true);
    expect(guard.tryAcquire(key)).toBe(false);
  });

  it('allows resubmission after release', () => {
    const guard = new SubmitGuard();
    const key = buildIdempotencyKey(10, 'note');
    expect(guard.tryAcquire(key)).toBe(true);
    guard.release(key);
    expect(guard.tryAcquire(key)).toBe(true);
  });
});
