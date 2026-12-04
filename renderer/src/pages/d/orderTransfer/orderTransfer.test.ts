import { describe, it, expect, vi } from 'vitest';
import {
  ORDER_TRANSFER_API_PATH,
  OrderTransferApiError,
  fetchOrderTransferPage,
  normalizePageResult,
  validateQuery,
  type HttpClientLike,
  type OrderTransferPageResult,
} from './orderTransfer.js';

/**
 * 2026-12-04：页面按后端真实能力重写（订单转移痕迹），
 * 测试同步改成订单维度契约——原来的「调拨单/调出仓/明细」断言对应的是后端不存在的模型。
 */

function makeClient(result: unknown): HttpClientLike {
  return {
    get: vi.fn(async () => result),
  } as unknown as HttpClientLike;
}

const samplePayload = {
  items: [
    {
      orderNo: '2025071968',
      customerOrderNo: '22206-2507290003',
      customerCode: 'HTFY',
      lastEditedAt: '2025-07-29 15:13:56',
      relatedAdvanceOrderNo: '',
      transferred: false,
    },
    {
      orderNo: '2025060361',
      customerOrderNo: 'XD20250605',
      customerCode: '27',
      lastEditedAt: '2025-06-05 13:39:50',
      relatedAdvanceOrderNo: 'YD-0001',
      transferred: true,
    },
  ],
  total: 2,
  page: 1,
  pageSize: 20,
  note: '老系统无独立"订单转移"表；本页按 khddml 的 lastEditKhddbhDate / relationAdvanceWfddbh 两个真实痕迹判定',
};

describe('orderTransfer page api', () => {
  it('正常路径：调用真 API 路径并解析分页结果', async () => {
    const client = makeClient(samplePayload);
    const result: OrderTransferPageResult = await fetchOrderTransferPage(client, {
      keyword: '2025',
      page: 1,
      pageSize: 20,
    });
    expect(client.get).toHaveBeenCalledTimes(1);
    // 后端只支持 keyword/page/pageSize，不发 transferState
    expect(client.get).toHaveBeenCalledWith(ORDER_TRANSFER_API_PATH, {
      page: 1,
      pageSize: 20,
      keyword: '2025',
    });
    expect(result.total).toBe(2);
    expect(result.items[0]?.orderNo).toBe('2025071968');
    expect(result.items[1]?.transferred).toBe(true);
    expect(result.note).toContain('订单转移');
  });

  it('transferred 缺省时按有无关联预订单判定', () => {
    const parsed = normalizePageResult({
      items: [{ orderNo: 'A', relatedAdvanceOrderNo: 'YD-9' }, { orderNo: 'B', relatedAdvanceOrderNo: '' }],
      total: 2,
    });
    expect(parsed.items[0]?.transferred).toBe(true);
    expect(parsed.items[1]?.transferred).toBe(false);
  });

  it('参数非法：page/pageSize/transferState 校验抛 E_INVALID_PARAM', () => {
    expect(() => validateQuery({ page: 0, pageSize: 20 })).toThrowError(OrderTransferApiError);
    expect(() => validateQuery({ page: 1, pageSize: 0 })).toThrowError(/pageSize/);
    expect(() => validateQuery({ page: 1, pageSize: 20, transferState: 'UNKNOWN' })).toThrowError(
      /transferState/,
    );
    expect(() => validateQuery(null)).toThrowError(/查询参数/);
  });

  it('重复提交（幂等）：相同查询多次调用返回一致结果且不产生副作用', async () => {
    const client = makeClient(samplePayload);
    const q = { keyword: '', transferState: '' as const, page: 1, pageSize: 20 };
    const first = await fetchOrderTransferPage(client, q);
    const second = await fetchOrderTransferPage(client, q);
    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
    const calls = (client.get as unknown as { mock: { calls: unknown[][] } }).mock.calls;
    expect(calls[0]).toEqual(calls[1]);
  });

  it('响应异常：非对象返回 E_BAD_RESPONSE', () => {
    expect(() => normalizePageResult(null)).toThrowError(/非对象/);
    expect(() => normalizePageResult(42)).toThrowError(/非对象/);
  });
});
