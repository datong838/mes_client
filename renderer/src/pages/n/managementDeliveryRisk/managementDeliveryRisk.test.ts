import { describe, expect, it, vi } from 'vitest';
import {
  DeliveryRiskApiError,
  createHttpDeliveryRiskClient,
  sortByRisk,
  validateFollowUpUpdate,
  validateQuery,
  type DeliveryRiskItem,
  type DeliveryRiskListResponse,
} from './managementDeliveryRisk.js';

function makeItem(overrides: Partial<DeliveryRiskItem> = {}): DeliveryRiskItem {
  return {
    id: 'r-1',
    orderNo: 'SO-1001',
    customerName: '客户A',
    shipmentNo: 'SH-2001',
    plannedDeliveryDate: '2025-01-10',
    riskLevel: 'high',
    riskReason: '产能不足',
    owner: '张三',
    followUpStatus: 'pending',
    lastUpdatedAt: '2025-01-01T00:00:00Z',
    ...overrides,
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('validateQuery', () => {
  it('正常路径：合法参数被规范化', () => {
    const q = validateQuery({ keyword: '  SO-1  ', riskLevel: 'high', followUpStatus: 'pending', page: 2, pageSize: 10 });
    expect(q).toEqual({ keyword: 'SO-1', riskLevel: 'high', followUpStatus: 'pending', page: 2, pageSize: 10 });
  });

  it('参数非法：page 非正整数抛错', () => {
    expect(() => validateQuery({ page: 0, pageSize: 10 })).toThrowError(DeliveryRiskApiError);
    try {
      validateQuery({ page: 0, pageSize: 10 });
    } catch (e) {
      expect((e as DeliveryRiskApiError).code).toBe('E_INVALID_PAGE');
    }
  });

  it('参数非法：riskLevel 非法值抛错', () => {
    expect(() => validateQuery({ riskLevel: 'unknown', page: 1, pageSize: 10 })).toThrowError(/riskLevel/);
  });

  it('重复提交：相同查询参数多次校验结果稳定（幂等）', () => {
    const input = { keyword: 'SO-1', riskLevel: 'all', followUpStatus: 'all', page: 1, pageSize: 20 };
    expect(validateQuery(input)).toEqual(validateQuery(input));
  });
});

describe('validateFollowUpUpdate', () => {
  it('正常路径：合法更新参数', () => {
    expect(validateFollowUpUpdate({ id: ' r-1 ', status: 'resolved' })).toEqual({ id: 'r-1', status: 'resolved' });
  });

  it('参数非法：空 id 抛错', () => {
    expect(() => validateFollowUpUpdate({ id: '   ', status: 'resolved' })).toThrowError(/id/);
  });

  it('参数非法：非法 status 抛错', () => {
    expect(() => validateFollowUpUpdate({ id: 'r-1', status: 'done' })).toThrowError(/status/);
  });

  it('重复提交：相同更新参数幂等返回相同结果', () => {
    const input = { id: 'r-1', status: 'following' };
    expect(validateFollowUpUpdate(input)).toEqual(validateFollowUpUpdate(input));
  });
});

describe('sortByRisk', () => {
  it('正常路径：按风险等级降序、日期升序排序', () => {
    const items = [
      makeItem({ id: 'a', riskLevel: 'low', plannedDeliveryDate: '2025-01-01' }),
      makeItem({ id: 'b', riskLevel: 'critical', plannedDeliveryDate: '2025-02-01' }),
      makeItem({ id: 'c', riskLevel: 'critical', plannedDeliveryDate: '2025-01-15' }),
    ];
    expect(sortByRisk(items).map((i) => i.id)).toEqual(['c', 'b', 'a']);
  });

  it('参数非法：空数组返回空数组', () => {
    expect(sortByRisk([])).toEqual([]);
  });

  it('重复提交：排序不改变原数组且多次结果一致（幂等）', () => {
    const items = [makeItem({ id: 'a', riskLevel: 'medium' }), makeItem({ id: 'b', riskLevel: 'high' })];
    const first = sortByRisk(items);
    const second = sortByRisk(items);
    expect(first.map((i) => i.id)).toEqual(second.map((i) => i.id));
    expect(items.map((i) => i.id)).toEqual(['a', 'b']);
  });
});

describe('createHttpDeliveryRiskClient', () => {
  it('正常路径：listDeliveryRisks 拼接查询参数并解析响应', async () => {
    const payload: DeliveryRiskListResponse = { items: [makeItem()], total: 1, page: 1, pageSize: 20 };
    const fetcher = vi.fn(async () => jsonResponse(payload));
    const client = createHttpDeliveryRiskClient('https://api.example.com/', fetcher as unknown as typeof fetch);
    const res = await client.listDeliveryRisks({ keyword: 'SO', riskLevel: 'high', followUpStatus: 'all', page: 1, pageSize: 20 });
    expect(res.total).toBe(1);
    const calledUrl = (fetcher.mock.calls[0] as unknown[])[0] as string;
    expect(calledUrl).toContain('/delivery/risks?');
    expect(calledUrl).toContain('riskLevel=high');
    expect(calledUrl).not.toContain('followUpStatus');
  });

  it('参数非法：pageSize 越界时抛错且不发请求', async () => {
    const fetcher = vi.fn(async () => jsonResponse({}));
    const client = createHttpDeliveryRiskClient('https://api.example.com', fetcher as unknown as typeof fetch);
    await expect(client.listDeliveryRisks({ page: 1, pageSize: 999 })).rejects.toMatchObject({ code: 'E_INVALID_PAGE_SIZE' });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('重复提交：updateFollowUpStatus 相同请求体多次调用保持一致（幂等）', async () => {
    const updated = makeItem({ followUpStatus: 'resolved' });
    const fetcher = vi.fn(async () => jsonResponse(updated));
    const client = createHttpDeliveryRiskClient('https://api.example.com', fetcher as unknown as typeof fetch);
    const a = await client.updateFollowUpStatus('r-1', 'resolved');
    const b = await client.updateFollowUpStatus('r-1', 'resolved');
    expect(a).toEqual(b);
    const bodies = fetcher.mock.calls.map((c) => (c as unknown[])[1] as RequestInit);
    expect(bodies[0]?.body).toBe(bodies[1]?.body);
    expect(bodies[0]?.method).toBe('POST');
  });

  it('错误路径：HTTP 非 2xx 时抛出带错误码的异常', async () => {
    const fetcher = vi.fn(async () => jsonResponse({ code: 'E_NOT_FOUND', message: '风险不存在' }, 404));
    const client = createHttpDeliveryRiskClient('https://api.example.com', fetcher as unknown as typeof fetch);
    await expect(client.updateFollowUpStatus('r-x', 'following')).rejects.toMatchObject({
      code: 'E_NOT_FOUND',
      message: '风险不存在',
    });
  });
});
