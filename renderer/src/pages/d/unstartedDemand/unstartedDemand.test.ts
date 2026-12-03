import { describe, it, expect, vi } from 'vitest';
import {
  fetchUnstartedDemand,
  UnstartedDemandValidationError,
  UNSTARTED_DEMAND_API_PATH,
  type HttpClientLike,
} from './unstartedDemand.js';

function makeClient(payload: unknown): HttpClientLike & { get: ReturnType<typeof vi.fn> } {
  const get = vi.fn(async () => payload);
  return { get } as unknown as HttpClientLike & { get: ReturnType<typeof vi.fn> };
}

const serverPayload = {
  items: [
    {
      id: 'materialNeedDetails#1',
      demandNo: '2026110199',
      materialCode: 'XD-01-0367',
      spec: 'φ180*150',
      grade: 'YX-208A-2',
      category: '07042',
      barCount: 1,
      needQty: 1,
      needDate: '2026-12-03',
      reason: '日常消耗',
      boundOrderNo: '',
      status: 'not_started',
    },
    {
      id: 'materialNeedDetails#2',
      demandNo: '2026110202',
      materialCode: 'XD-01-0402',
      spec: 'φ120*80',
      grade: '',
      category: '07042',
      barCount: 2,
      needQty: 3,
      needDate: '2026-12-05',
      reason: '挤压备模',
      boundOrderNo: '2026111001',
      status: 'not_started',
    },
  ],
  total: 25,
  page: 1,
  pageSize: 20,
  note: '未启动 = 物料需求 iState=01（未批）',
};

describe('fetchUnstartedDemand', () => {
  it('正常路径：按明细行归一，合计棒数与需求量', async () => {
    const client = makeClient(serverPayload);
    const res = await fetchUnstartedDemand(client, { page: 1, pageSize: 20 });
    expect(client.get).toHaveBeenCalledWith(UNSTARTED_DEMAND_API_PATH, { page: 1, pageSize: 20 });
    expect(res.rows).toHaveLength(2);
    expect(res.rows[0]?.demandNo).toBe('2026110199');
    expect(res.rows[1]?.spec).toBe('φ120*80');
    expect(res.totalBarCount).toBe(3);
    expect(res.totalNeedQty).toBe(4);
    expect(res.total).toBe(25);
  });

  it('兼容裸数组响应：total 取行数', async () => {
    const client = makeClient([serverPayload.items[0]]);
    const res = await fetchUnstartedDemand(client, { page: 1, pageSize: 20 });
    expect(res.rows).toHaveLength(1);
    expect(res.total).toBe(1);
  });

  it('参数非法：page/pageSize 越界直接抛错且不发起请求', async () => {
    const client = makeClient(serverPayload);
    await expect(fetchUnstartedDemand(client, { page: 0, pageSize: 20 })).rejects.toBeInstanceOf(
      UnstartedDemandValidationError,
    );
    await expect(fetchUnstartedDemand(client, { page: 1, pageSize: 999 })).rejects.toBeInstanceOf(
      UnstartedDemandValidationError,
    );
    expect(client.get).not.toHaveBeenCalled();
  });

  it('响应结构非法：抛 E_RESPONSE_INVALID', async () => {
    const client = makeClient({ total: 0 });
    await expect(fetchUnstartedDemand(client, { page: 1, pageSize: 20 })).rejects.toThrowError(
      /E_RESPONSE_INVALID|服务端返回数据结构非法/,
    );
  });

  it('幂等：相同入参多次调用结果一致', async () => {
    const client = makeClient(serverPayload);
    const a = await fetchUnstartedDemand(client, { page: 1, pageSize: 20 });
    const b = await fetchUnstartedDemand(client, { page: 1, pageSize: 20 });
    expect(a).toEqual(b);
  });
});
