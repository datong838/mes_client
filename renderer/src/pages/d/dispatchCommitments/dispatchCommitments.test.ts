import { describe, expect, it, vi } from 'vitest';
import {
  ErrorCodes,
  buildIdempotencyKey,
  fetchCommitments,
  submitCommitment,
  validateCommitmentInput,
  type CommitmentInput,
  type DispatchCommitment,
  type TypedHttpClient,
} from './dispatchCommitments.js';

function makeClient(overrides: Partial<TypedHttpClient> = {}): TypedHttpClient {
  return {
    get: vi.fn(async () => [] as DispatchCommitment[]),
    post: vi.fn(async () => ({
      id: 'c-1',
      dispatchNo: 'DSP-1',
      resourceId: 'RES-1',
      resourceName: '挖掘机',
      quantity: 2,
      unit: '台',
      status: 'committed',
      committedAt: '2024-01-01T00:00:00Z',
    }) as DispatchCommitment),
    ...overrides,
  } as unknown as TypedHttpClient;
}

const validInput: CommitmentInput = {
  dispatchNo: 'DSP-1',
  resourceId: 'RES-1',
  quantity: 2,
  unit: '台',
  remark: '优先派工',
} as unknown as CommitmentInput;

describe('dispatchCommitments - 正常路径', () => {
  it('校验通过并提交承诺，携带幂等键', async () => {
    const client = makeClient();
    const res = await submitCommitment(client, validInput);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.id).toBe('c-1');
      expect(res.data.status).toBe('committed');
    }
    expect(client.post).toHaveBeenCalledTimes(1);
    const postMock = client.post as unknown as ReturnType<typeof vi.fn>;
    const headers = postMock.mock.calls[0][2] as Record<string, string>;
    expect(headers['Idempotency-Key']).toBe(buildIdempotencyKey(validInput));
  });

  it('拉取承诺列表成功', async () => {
    const list: DispatchCommitment[] = [
      {
        id: 'c-1',
        dispatchNo: 'DSP-1',
        resourceId: 'RES-1',
        resourceName: '挖掘机',
        quantity: 2,
        unit: '台',
        status: 'committed',
        committedAt: '2024-01-01T00:00:00Z',
      },
    ];
    const client = makeClient({ get: vi.fn(async () => list) } as unknown as Parameters<typeof makeClient>[0]);
    const res = await fetchCommitments(client);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data).toHaveLength(1);
  });
});

describe('dispatchCommitments - 参数非法', () => {
  it('派工单号为空返回错误码', () => {
    const res = validateCommitmentInput({ ...validInput, dispatchNo: '  ' });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe(ErrorCodes.INVALID_DISPATCH_NO);
  });

  it('数量非正数返回错误码', () => {
    const res = validateCommitmentInput({ ...validInput, quantity: 0 });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe(ErrorCodes.INVALID_QUANTITY);
  });

  it('非法入参不会触发网络请求', async () => {
    const client = makeClient();
    const res = await submitCommitment(client, { ...validInput, resourceId: '' });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe(ErrorCodes.INVALID_RESOURCE_ID);
    expect(client.post).not.toHaveBeenCalled();
  });
});

describe('dispatchCommitments - 重复提交（幂等）', () => {
  it('相同入参生成相同幂等键', () => {
    expect(buildIdempotencyKey(validInput)).toBe(buildIdempotencyKey({ ...validInput }));
  });

  it('服务端返回冲突时映射为重复提交错误码', async () => {
    const client = makeClient({
      post: vi.fn(async () => {
        throw new Error('409 Conflict: duplicate commitment');
      }),
    });
    const res = await submitCommitment(client, validInput);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe(ErrorCodes.DUPLICATE_COMMITMENT);
  });

  it('重复提交两次均使用同一幂等键', async () => {
    const client = makeClient();
    await submitCommitment(client, validInput);
    await submitCommitment(client, validInput);
    const postMock = client.post as unknown as ReturnType<typeof vi.fn>;
    expect(postMock).toHaveBeenCalledTimes(2);
    const k1 = (postMock.mock.calls[0][2] as Record<string, string>)['Idempotency-Key'];
    const k2 = (postMock.mock.calls[1][2] as Record<string, string>)['Idempotency-Key'];
    expect(k1).toBe(k2);
  });
});
