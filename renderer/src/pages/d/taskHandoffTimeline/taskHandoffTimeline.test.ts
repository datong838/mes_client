import { describe, it, expect, vi } from 'vitest';
import {
  validateOrderId,
  validateStatusFilter,
  fetchHandoffTimeline,
  filterNodes,
  type ApiClient,
  type HandoffTimelineResponse,
  type HandoffTimelineNode,
} from './taskHandoffTimeline.js';

const sampleNodes: HandoffTimelineNode[] = [
  {
    id: 'n1',
    orderId: 'ORD-1001',
    stage: '创建订单',
    status: 'completed',
    operator: 'alice',
    occurredAt: '2024-05-01T08:00:00Z',
  },
  {
    id: 'n2',
    orderId: 'ORD-1001',
    stage: '仓库拣货',
    status: 'in_progress',
    operator: 'bob',
    occurredAt: '2024-05-01T09:30:00Z',
    remark: '等待复核',
  },
];

function makeClient(payload: HandoffTimelineResponse): ApiClient {
  return {
    get: vi.fn(async () => payload),
  } as unknown as ApiClient;
}

describe('taskHandoffTimeline - 输入校验', () => {
  it('正常路径：合法订单号通过校验', () => {
    expect(validateOrderId('ORD-1001')).toBeNull();
    expect(validateStatusFilter('all')).toBeNull();
    expect(validateStatusFilter('in_progress')).toBeNull();
  });

  it('参数非法：订单号与状态筛选返回错误码', () => {
    expect(validateOrderId('ab')).toEqual({
      code: 'INVALID_ORDER_ID',
      message: expect.any(String),
    });
    expect(validateOrderId('bad id!')).not.toBeNull();
    expect(validateStatusFilter('unknown')).toEqual({
      code: 'INVALID_STATUS_FILTER',
      message: expect.any(String),
    });
  });

  it('重复提交（幂等）：相同订单号多次校验结果一致', () => {
    const first = validateOrderId('ORD-1001');
    const second = validateOrderId('ORD-1001');
    expect(first).toBeNull();
    expect(second).toBeNull();
  });
});

describe('taskHandoffTimeline - 数据获取', () => {
  it('正常路径：调用真 API 并返回时间线节点', async () => {
    const client = makeClient({ orderId: 'ORD-1001', nodes: sampleNodes });
    const res = await fetchHandoffTimeline(client, 'ORD-1001');
    expect(res.nodes).toHaveLength(2);
    expect(client.get).toHaveBeenCalledWith('/tnet/orders/ORD-1001/handoff-timeline');
  });

  it('参数非法：订单号非法时抛 INVALID_ORDER_ID 且不发起请求', async () => {
    const client = makeClient({ orderId: 'x', nodes: [] });
    await expect(fetchHandoffTimeline(client, 'x')).rejects.toMatchObject({
      code: 'INVALID_ORDER_ID',
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：多次请求返回一致结果', async () => {
    const client = makeClient({ orderId: 'ORD-1001', nodes: sampleNodes });
    const a = await fetchHandoffTimeline(client, 'ORD-1001');
    const b = await fetchHandoffTimeline(client, 'ORD-1001');
    expect(a).toEqual(b);
    expect(client.get).toHaveBeenCalledTimes(2);
  });

  it('接口异常：返回 FETCH_FAILED 错误码', async () => {
    const client: ApiClient = {
      get: vi.fn(async () => {
        throw new Error('network down');
      }),
    };
    await expect(fetchHandoffTimeline(client, 'ORD-1001')).rejects.toMatchObject({
      code: 'FETCH_FAILED',
    });
  });
});

describe('taskHandoffTimeline - 状态筛选', () => {
  it('正常路径：按状态过滤节点', () => {
    expect(filterNodes(sampleNodes, 'all')).toHaveLength(2);
    expect(filterNodes(sampleNodes, 'in_progress')).toHaveLength(1);
    expect(filterNodes(sampleNodes, 'in_progress')[0]?.id).toBe('n2');
  });

  it('参数非法：未知状态返回空列表', () => {
    expect(filterNodes(sampleNodes, 'unknown')).toHaveLength(0);
  });

  it('重复提交（幂等）：相同筛选多次调用结果一致', () => {
    const a = filterNodes(sampleNodes, 'completed');
    const b = filterNodes(sampleNodes, 'completed');
    expect(a).toEqual(b);
    expect(a).toHaveLength(1);
  });
});
