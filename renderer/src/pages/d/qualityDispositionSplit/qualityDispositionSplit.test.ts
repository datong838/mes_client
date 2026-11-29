import { describe, it, expect, vi } from 'vitest';
import {
  validateBatchNo,
  mapHttpError,
  fetchDispositionSplit,
  formatQuantity,
  DISPOSITION_SPLIT_ENDPOINT,
  type ApiClient,
  type DispositionSplitResult,
} from './qualityDispositionSplit.js';

function createMockClient(impl: (path: string, params?: Record<string, string>) => Promise<unknown>): ApiClient {
  return {
    get: vi.fn(impl) as unknown as ApiClient['get'],
  };
}

const sampleResult: DispositionSplitResult = {
  batchNo: 'BATCH-001',
  totalQuantity: 100,
  updatedAt: '2024-01-01T00:00:00.000Z',
  components: [
    {
      componentId: 'c1',
      componentName: '外壳',
      quantity: 40,
      unit: 'pcs',
      dispositionStatus: 'REWORK',
      remark: '返工处理',
    },
    {
      componentId: 'c2',
      componentName: '电路板',
      quantity: 60,
      unit: 'pcs',
      dispositionStatus: 'SCRAP',
    },
  ],
};

describe('validateBatchNo', () => {
  it('正常路径：合法批次号返回 null', () => {
    expect(validateBatchNo('BATCH-001')).toBeNull();
    expect(validateBatchNo('  abc_123  ')).toBeNull();
  });

  it('参数非法：空值与非法字符返回 INVALID_BATCH_NO', () => {
    expect(validateBatchNo('')?.code).toBe('INVALID_BATCH_NO');
    expect(validateBatchNo('   ')?.code).toBe('INVALID_BATCH_NO');
    expect(validateBatchNo('ab')?.code).toBe('INVALID_BATCH_NO');
    expect(validateBatchNo('bad batch!')?.code).toBe('INVALID_BATCH_NO');
  });

  it('重复提交：相同合法输入多次校验结果一致（幂等）', () => {
    const first = validateBatchNo('BATCH-001');
    const second = validateBatchNo('BATCH-001');
    expect(first).toBeNull();
    expect(second).toBeNull();
  });
});

describe('mapHttpError', () => {
  it('正常路径：404 映射为 NOT_FOUND', () => {
    expect(mapHttpError(404).code).toBe('NOT_FOUND');
  });

  it('参数非法：未知状态码映射为 NETWORK_ERROR', () => {
    expect(mapHttpError(0).code).toBe('NETWORK_ERROR');
    expect(mapHttpError(418).code).toBe('NETWORK_ERROR');
  });

  it('重复提交：500 多次映射结果稳定（幂等）', () => {
    expect(mapHttpError(500).code).toBe('SERVER_ERROR');
    expect(mapHttpError(500).code).toBe('SERVER_ERROR');
  });
});

describe('fetchDispositionSplit', () => {
  it('正常路径：调用真实 API 端点并返回数据', async () => {
    const client = createMockClient(async (path, params) => {
      expect(path).toBe(DISPOSITION_SPLIT_ENDPOINT);
      expect(params?.batchNo).toBe('BATCH-001');
      return sampleResult;
    });
    const result = await fetchDispositionSplit(client, 'BATCH-001');
    expect(result.batchNo).toBe('BATCH-001');
    expect(result.components).toHaveLength(2);
    expect(client.get).toHaveBeenCalledTimes(1);
  });

  it('参数非法：批次号非法时抛出 INVALID_BATCH_NO 且不发起请求', async () => {
    const client = createMockClient(async () => sampleResult);
    await expect(fetchDispositionSplit(client, '')).rejects.toMatchObject({
      code: 'INVALID_BATCH_NO',
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交：相同批次号重复调用结果一致（幂等）', async () => {
    const client = createMockClient(async () => sampleResult);
    const first = await fetchDispositionSplit(client, 'BATCH-001');
    const second = await fetchDispositionSplit(client, 'BATCH-001');
    expect(first).toEqual(second);
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('服务端返回格式异常时抛出 SERVER_ERROR', async () => {
    const client = createMockClient(async () => ({ batchNo: 'BATCH-001' }));
    await expect(fetchDispositionSplit(client, 'BATCH-001')).rejects.toMatchObject({
      code: 'SERVER_ERROR',
    });
  });
});

describe('formatQuantity', () => {
  it('正常路径：格式化数量与单位', () => {
    expect(formatQuantity(40, 'pcs')).toBe('40 pcs');
  });

  it('参数非法：非有限数值回退为 0', () => {
    expect(formatQuantity(Number.NaN, 'pcs')).toBe('0 pcs');
    expect(formatQuantity(Number.POSITIVE_INFINITY, 'kg')).toBe('0 kg');
  });

  it('重复提交：相同输入多次格式化结果一致（幂等）', () => {
    expect(formatQuantity(60, 'pcs')).toBe(formatQuantity(60, 'pcs'));
  });
});
