import { describe, it, expect, vi } from 'vitest';
import {
  validateListQuery,
  validateHandoffNo,
  fetchHandoffList,
  fetchHandoffDetail,
  acceptHandoff,
  buildAcceptIdempotencyKey,
  formatHandoffTime,
  HandoffError,
  HandoffErrorCode,
  type ApiClient,
  type MoldHandoffItem,
  type MoldHandoffListResult,
} from './mobileMoldHandoff.js';

function makeItem(over: Partial<MoldHandoffItem> = {}): MoldHandoffItem {
  return {
    handoffNo: 'HO-001',
    moldNo: 'M-1001',
    moldName: '前模',
    status: 'pending',
    handoffBy: '张三',
    receiveBy: '李四',
    handoffAt: '2024-05-01T08:30:00.000Z',
    ...over,
  };
}

function makeClient(over: Partial<ApiClient> = {}): ApiClient {
  return {
    get: vi.fn(async () => ({}) as never),
    post: vi.fn(async () => ({}) as never),
    ...over,
  } as unknown as ApiClient;
}

/* ------------------------- 正常路径 ------------------------- */

describe('mobileMoldHandoff 正常路径', () => {
  it('校验合法查询并补全默认分页', () => {
    const q = validateListQuery({ status: 'pending', keyword: '  M-1  ' });
    expect(q).toEqual({ status: 'pending', keyword: 'M-1', page: 1, pageSize: 20 });
  });

  it('拉取列表成功并透传参数', async () => {
    const result: MoldHandoffListResult = {
      items: [makeItem()],
      total: 1,
      page: 1,
      pageSize: 20,
    } as unknown as MoldHandoffListResult;
    const get = vi.fn(async () => result);
    const client = makeClient({ get } as unknown as Parameters<typeof makeClient>[0]);
    const res = await fetchHandoffList(client, { status: 'pending' });
    expect(res.total).toBe(1);
    expect(res.items[0]?.handoffNo).toBe('HO-001');
    expect(get).toHaveBeenCalledWith('/api/tnet/mold/handoff/list', {
      status: 'pending',
      keyword: undefined,
      page: 1,
      pageSize: 20,
    });
  });

  it('拉取详情成功', async () => {
    const item = makeItem();
    const client = makeClient({ get: vi.fn(async () => item) } as unknown as Parameters<typeof makeClient>[0]);
    const res = await fetchHandoffDetail(client, 'HO-001');
    expect(res.moldNo).toBe('M-1001');
  });

  it('格式化交接时间', () => {
    expect(formatHandoffTime('not-a-date')).toBe('-');
    expect(formatHandoffTime('2024-05-01T08:30:00.000Z')).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
  });
});

/* ------------------------- 参数非法 ------------------------- */

describe('mobileMoldHandoff 参数非法', () => {
  it('非法状态抛 E_INVALID_QUERY', () => {
    expect(() => validateListQuery({ status: 'bad' as never })).toThrowError(HandoffError);
    try {
      validateListQuery({ status: 'bad' as never });
    } catch (e) {
      expect((e as HandoffError).code).toBe(HandoffErrorCode.INVALID_QUERY);
    }
  });

  it('非法分页抛 E_INVALID_QUERY', () => {
    expect(() => validateListQuery({ page: 0 })).toThrowError(HandoffError);
    expect(() => validateListQuery({ pageSize: 999 })).toThrowError(HandoffError);
  });

  it('非法交接单号抛 E_INVALID_HANDOFF_NO', () => {
    expect(() => validateHandoffNo('')).toThrowError(HandoffError);
    expect(() => validateHandoffNo('bad no!')).toThrowError(HandoffError);
    try {
      validateHandoffNo('bad no!');
    } catch (e) {
      expect((e as HandoffError).code).toBe(HandoffErrorCode.INVALID_HANDOFF_NO);
    }
  });

  it('服务端返回格式非法时抛 E_SERVER', async () => {
    const client = makeClient({ get: vi.fn(async () => ({}) as never) });
    await expect(fetchHandoffList(client, {})).rejects.toMatchObject({
      code: HandoffErrorCode.SERVER,
    });
  });
});

/* ------------------------- 重复提交（幂等） ------------------------- */

describe('mobileMoldHandoff 重复提交幂等', () => {
  it('幂等键对同一交接单稳定', () => {
    expect(buildAcceptIdempotencyKey('HO-001')).toBe(buildAcceptIdempotencyKey('HO-001'));
    expect(buildAcceptIdempotencyKey('HO-001')).not.toBe(buildAcceptIdempotencyKey('HO-002'));
  });

  it('重复接收同一交接单携带相同幂等键，结果一致', async () => {
    const accepted = makeItem({ status: 'accepted' });
    const post = vi.fn(async () => accepted);
    const client = makeClient({ post } as unknown as Parameters<typeof makeClient>[0]);
    const first = await acceptHandoff(client, 'HO-001');
    const second = await acceptHandoff(client, 'HO-001');
    expect(first.status).toBe('accepted');
    expect(second.status).toBe('accepted');
    expect(post).toHaveBeenCalledTimes(2);
    const calls = post.mock.calls as unknown as Array<[string, unknown]>;
    const body1 = calls[0]?.[1] as { idempotencyKey: string };
    const body2 = calls[1]?.[1] as { idempotencyKey: string };
    expect(body1.idempotencyKey).toBe(body2.idempotencyKey);
    expect(body1.idempotencyKey).toBe('mold-handoff-accept:HO-001');
  });

  it('接收返回单号不匹配时抛 E_SERVER', async () => {
    const client = makeClient({
      post: vi.fn(async () => makeItem({ handoffNo: 'HO-999' })),
    } as unknown as Parameters<typeof makeClient>[0]);
    await expect(acceptHandoff(client, 'HO-001')).rejects.toMatchObject({
      code: HandoffErrorCode.SERVER,
    });
  });
});
