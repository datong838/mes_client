import { describe, expect, it, vi } from 'vitest';
import {
  OPERATIONS_BOARD_ENDPOINT,
  OperationsBoardError,
  fetchOperationsBoard,
  formatTrend,
  parseOperationsBoardData,
  trendColor,
  type ApiClient,
  type OperationsBoardData,
} from './operationsBoard.js';

function makeValidPayload(): unknown {
  return {
    generatedAt: '2024-06-01T08:00:00Z',
    kpis: [
      { key: 'output', label: '今日产量', value: 1200, unit: '件', trend: 3.5 },
      { key: 'oee', label: 'OEE', value: 82.4, unit: '%', trend: -1.2 },
    ],
    productionStatus: [
      { status: '运行', count: 12 },
      { status: '待机', count: 3 },
    ],
    recentOrders: [
      {
        orderNo: 'SO-1001',
        product: '齿轮箱 A',
        quantity: 200,
        status: '生产中',
        dueDate: '2024-06-10',
      },
    ],
  };
}

function makeClient(payload: unknown): ApiClient {
  return {
    get: vi.fn(async <T,>(path: string): Promise<T> => {
      expect(path).toBe(OPERATIONS_BOARD_ENDPOINT);
      return payload as T;
    }),
  } as unknown as ApiClient;
}

describe('parseOperationsBoardData', () => {
  it('正常路径：解析合法响应', () => {
    const data = parseOperationsBoardData(makeValidPayload());
    expect(data.kpis).toHaveLength(2);
    expect(data.kpis[0]?.key).toBe('output');
    expect(data.productionStatus[1]?.count).toBe(3);
    expect(data.recentOrders[0]?.orderNo).toBe('SO-1001');
  });

  it('参数非法：缺少 kpis 数组抛 INVALID_RESPONSE', () => {
    const bad = { ...(makeValidPayload() as Record<string, unknown>) };
    delete bad.kpis;
    expect(() => parseOperationsBoardData(bad)).toThrowError(OperationsBoardError);
    try {
      parseOperationsBoardData(bad);
    } catch (err) {
      expect((err as OperationsBoardError).code).toBe('INVALID_RESPONSE');
    }
  });

  it('参数非法：kpi.value 非数字抛 INVALID_RESPONSE', () => {
    const bad = makeValidPayload() as Record<string, unknown>;
    bad.kpis = [{ key: 'output', label: '今日产量', value: 'x', unit: '件', trend: 1 }];
    expect(() => parseOperationsBoardData(bad)).toThrowError(/kpis\[0\]\.value/);
  });

  it('重复提交（幂等）：同一响应多次解析结果一致', () => {
    const payload = makeValidPayload();
    const first = parseOperationsBoardData(payload);
    const second = parseOperationsBoardData(payload);
    expect(second).toEqual(first);
  });
});

describe('fetchOperationsBoard', () => {
  it('正常路径：调用真 API 端点并返回数据', async () => {
    const client = makeClient(makeValidPayload());
    const data: OperationsBoardData = await fetchOperationsBoard(client);
    expect(client.get).toHaveBeenCalledTimes(1);
    expect(data.generatedAt).toBe('2024-06-01T08:00:00Z');
  });

  it('参数非法：客户端返回非法结构抛 INVALID_RESPONSE', async () => {
    const client = makeClient({ generatedAt: 'x' });
    await expect(fetchOperationsBoard(client)).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });

  it('重复提交（幂等）：多次拉取结果一致且每次仅请求一次', async () => {
    const client = makeClient(makeValidPayload());
    const a = await fetchOperationsBoard(client);
    const b = await fetchOperationsBoard(client);
    expect(b).toEqual(a);
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('网络错误：客户端抛错映射为 NETWORK_ERROR', async () => {
    const client: ApiClient = {
      get: vi.fn(async () => {
        throw new Error('boom');
      }),
    };
    await expect(fetchOperationsBoard(client)).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });
});

describe('展示辅助', () => {
  it('formatTrend 正常路径', () => {
    expect(formatTrend(3.5)).toBe('+3.5%');
    expect(formatTrend(-1.2)).toBe('-1.2%');
    expect(formatTrend(0)).toBe('0.0%');
  });

  it('trendColor 参数非法/边界：零值返回中性色', () => {
    expect(trendColor(0)).toBe('#6b7280');
    expect(trendColor(1)).toBe('#16a34a');
    expect(trendColor(-1)).toBe('#dc2626');
  });

  it('重复提交（幂等）：纯函数多次调用结果一致', () => {
    expect(formatTrend(2.25)).toBe(formatTrend(2.25));
    expect(trendColor(2.25)).toBe(trendColor(2.25));
  });
});
