import { describe, expect, it, vi } from 'vitest';
import {
  buildIdempotencyKey,
  validateSelection,
  type ResourceOption,
  type ResourceSelectorApi,
  type ReviewSubmission,
  type ReviewSubmitResult,
} from './resourceSelectorReview.js';

function makeApi(
  options: ResourceOption[],
  submitImpl?: (payload: ReviewSubmission) => Promise<ReviewSubmitResult>,
): ResourceSelectorApi {
  return {
    listResources: vi.fn(async () => options),
    submitReview: vi.fn(
      submitImpl ??
        (async (payload: ReviewSubmission) => ({
          reviewId: `rv-${payload.requestId}`,
          accepted: true,
          message: 'ok',
        })),
    ),
  };
}

const DEVICES: ResourceOption[] = [
  { id: 'dev-1', name: '设备一', kind: 'device', status: 'online', region: 'cn-north' },
  { id: 'dev-2', name: '设备二', kind: 'device', status: 'offline' },
];

const POOLS: ResourceOption[] = [
  { id: 'pool-1', name: '资源池一', kind: 'pool', status: 'online' },
];

describe('validateSelection', () => {
  it('accepts a valid selection', () => {
    expect(validateSelection('device', 'dev-1', '请审核')).toBeNull();
    expect(validateSelection('pool', 'pool-1', '请审核')).toBeNull();
  });

  it('rejects an invalid kind', () => {
    expect(validateSelection('cluster', 'dev-1', 'x')).toEqual({
      code: 'E_INVALID_KIND',
      message: expect.any(String),
    });
  });

  it('rejects empty selection and empty comment', () => {
    expect(validateSelection('device', '', 'x')?.code).toBe('E_NO_SELECTION');
    expect(validateSelection('device', 'dev-1', '   ')?.code).toBe('E_EMPTY_COMMENT');
  });
});

describe('buildIdempotencyKey', () => {
  it('is stable for the same selection', () => {
    expect(buildIdempotencyKey('device', 'dev-1', ' 请审核 ')).toBe(
      buildIdempotencyKey('device', 'dev-1', '请审核'),
    );
  });

  it('differs across kinds and resources', () => {
    expect(buildIdempotencyKey('device', 'dev-1', 'a')).not.toBe(
      buildIdempotencyKey('pool', 'dev-1', 'a'),
    );
    expect(buildIdempotencyKey('device', 'dev-1', 'a')).not.toBe(
      buildIdempotencyKey('device', 'dev-2', 'a'),
    );
  });

  it('rejects nothing but normalizes whitespace', () => {
    expect(buildIdempotencyKey('pool', 'pool-1', '')).toBe('pool:pool-1:');
  });
});

describe('ResourceSelectorApi contract', () => {
  it('lists devices and pools through the real client shape', async () => {
    const api = makeApi(DEVICES);
    const devices = await api.listResources('device');
    expect(devices).toHaveLength(2);
    expect(devices[0]?.kind).toBe('device');

    const poolApi = makeApi(POOLS);
    const pools = await poolApi.listResources('pool');
    expect(pools[0]?.id).toBe('pool-1');
  });

  it('submits a review payload with the expected fields', async () => {
    const api = makeApi(DEVICES);
    const payload: ReviewSubmission = {
      requestId: 'req-1',
      kind: 'device',
      resourceId: 'dev-1',
      resourceName: '设备一',
      comment: '请审核',
      submittedAt: '2024-01-01T00:00:00.000Z',
    };
    const res = await api.submitReview(payload);
    expect(res.accepted).toBe(true);
    expect(res.reviewId).toBe('rv-req-1');
    expect(api.submitReview).toHaveBeenCalledWith(payload);
  });

  it('propagates network failures from the client', async () => {
    const api = makeApi(DEVICES, async () => {
      throw new Error('boom');
    });
    await expect(
      api.submitReview({
        requestId: 'req-2',
        kind: 'device',
        resourceId: 'dev-1',
        resourceName: '设备一',
        comment: 'x',
        submittedAt: '2024-01-01T00:00:00.000Z',
      }),
    ).rejects.toThrow('boom');
  });
});

describe('idempotent submission flow', () => {
  it('detects a duplicate submission via the idempotency key', () => {
    const submitted = new Set<string>();
    const key = buildIdempotencyKey('device', 'dev-1', '请审核');
    submitted.add(key);
    expect(submitted.has(buildIdempotencyKey('device', 'dev-1', '请审核'))).toBe(true);
    expect(submitted.has(buildIdempotencyKey('device', 'dev-2', '请审核'))).toBe(false);
  });

  it('only calls submitReview once for repeated identical submissions', async () => {
    const api = makeApi(DEVICES);
    const submitted = new Set<string>();
    const submit = async (): Promise<void> => {
      const key = buildIdempotencyKey('device', 'dev-1', '请审核');
      if (submitted.has(key)) return;
      submitted.add(key);
      await api.submitReview({
        requestId: 'req-3',
        kind: 'device',
        resourceId: 'dev-1',
        resourceName: '设备一',
        comment: '请审核',
        submittedAt: '2024-01-01T00:00:00.000Z',
      });
    };
    await submit();
    await submit();
    expect(api.submitReview).toHaveBeenCalledTimes(1);
  });

  it('allows a new submission after the comment changes', async () => {
    const api = makeApi(DEVICES);
    const submitted = new Set<string>();
    const submit = async (comment: string): Promise<void> => {
      const key = buildIdempotencyKey('device', 'dev-1', comment);
      if (submitted.has(key)) return;
      submitted.add(key);
      await api.submitReview({
        requestId: `req-${comment}`,
        kind: 'device',
        resourceId: 'dev-1',
        resourceName: '设备一',
        comment,
        submittedAt: '2024-01-01T00:00:00.000Z',
      });
    };
    await submit('请审核');
    await submit('请审核');
    await submit('补充说明');
    expect(api.submitReview).toHaveBeenCalledTimes(2);
  });
});
