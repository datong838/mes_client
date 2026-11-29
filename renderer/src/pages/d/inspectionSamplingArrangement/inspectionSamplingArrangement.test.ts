import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  handleArrangeSampling,
  samplingService,
  validateArrangeInput,
  type ArrangeSamplingInput,
  type ArrangeSamplingResult,
  type HttpClient,
  type PendingSamplingBatch,
} from './inspectionSamplingArrangement.js';

function makeClient(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [] as PendingSamplingBatch[] })),
    post: vi.fn(async () => ({
      arrangementId: 'ARR-1',
      batchId: 'B-1',
      sampleQty: 5,
      inspector: 'alice',
      status: 'ARRANGED',
      arrangedAt: '2024-01-01T00:00:00Z',
    }) as ArrangeSamplingResult),
    ...overrides,
  } as unknown as HttpClient;
}

const validInput: ArrangeSamplingInput = {
  batchId: 'B-1',
  sampleQty: 5,
  inspector: 'alice',
} as unknown as ArrangeSamplingInput;

describe('validateArrangeInput', () => {
  it('接受合法输入', () => {
    expect(validateArrangeInput(validInput)).toEqual([]);
  });

  it('拒绝非法参数', () => {
    const issues = validateArrangeInput({ batchId: '  ', sampleQty: -1, inspector: '' });
    expect(issues.map((i) => i.field).sort()).toEqual(['batchId', 'inspector', 'sampleQty']);
  });

  it('拒绝非整数采样数量', () => {
    const issues = validateArrangeInput({ ...validInput, sampleQty: 1.5 });
    expect(issues).toHaveLength(1);
    expect(issues[0]?.field).toBe('sampleQty');
  });
});

describe('handleArrangeSampling', () => {
  it('正常路径：调用真实 API 客户端并返回结果', async () => {
    const client = makeClient();
    const res = await handleArrangeSampling({ client }, validInput);
    expect(res.ok).toBe(true);
    expect(res.data?.arrangementId).toBe('ARR-1');
    expect(client.post).toHaveBeenCalledTimes(1);
    expect(client.post).toHaveBeenCalledWith('/arrange', validInput);
  });

  it('参数非法：不发起请求并返回 INVALID_INPUT', async () => {
    const client = makeClient();
    const res = await handleArrangeSampling({ client }, { batchId: '', sampleQty: 0, inspector: '' });
    expect(res.ok).toBe(false);
    expect(res.error?.code).toBe('INVALID_INPUT');
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：服务端返回 DUPLICATE_ARRANGEMENT 时透传错误码', async () => {
    const client = makeClient({
      post: vi.fn(async () => {
        throw new ApiError('DUPLICATE_ARRANGEMENT', '该批次已安排采样', 409);
      }),
    });
    const first = await handleArrangeSampling({ client }, validInput);
    const second = await handleArrangeSampling({ client }, validInput);
    expect(first.ok).toBe(false);
    expect(first.error?.code).toBe('DUPLICATE_ARRANGEMENT');
    expect(second.error?.code).toBe('DUPLICATE_ARRANGEMENT');
    expect(client.post).toHaveBeenCalledTimes(2);
  });
});

describe('samplingService', () => {
  it('正常路径：加载待采样批次', async () => {
    const items: PendingSamplingBatch[] = [
      {
        batchId: 'B-1',
        materialCode: 'M-1',
        materialName: '钢板',
        supplierName: '供应商A',
        receivedQty: 100,
        unit: 'kg',
        receivedAt: '2024-01-01',
      },
    ];
    const client = makeClient({ get: vi.fn(async () => ({ items })) } as unknown as Parameters<typeof makeClient>[0]);
    const result = await samplingService.loadPending(client);
    expect(result).toHaveLength(1);
    expect(result[0]?.batchId).toBe('B-1');
    expect(client.get).toHaveBeenCalledWith('/pending');
  });

  it('参数非法：arrange 抛 INVALID_INPUT', async () => {
    const client = makeClient();
    await expect(
      samplingService.arrange(client, { batchId: '', sampleQty: 0, inspector: '' }),
    ).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：trim 后提交且透传服务端错误', async () => {
    const post = vi.fn(async () => {
      throw new ApiError('DUPLICATE_ARRANGEMENT', 'dup', 409);
    });
    const client = makeClient({ post });
    await expect(
      samplingService.arrange(client, { batchId: ' B-1 ', sampleQty: 3, inspector: ' bob ' }),
    ).rejects.toMatchObject({ code: 'DUPLICATE_ARRANGEMENT' });
    expect(post).toHaveBeenCalledWith('/arrange', { batchId: 'B-1', sampleQty: 3, inspector: 'bob' });
  });
});
