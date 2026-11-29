import { describe, expect, it, vi } from 'vitest';
import {
  ERROR_CODES,
  PEOPLE_TASK_ROUTE_ENDPOINT,
  PeopleTaskRouteError,
  fetchPeopleTaskRoute,
  parsePayload,
  validatePersonId,
  type HttpClientLike,
  type PeopleTaskRoutePayload,
} from './peopleTaskRoute.js';

const validPayload: PeopleTaskRoutePayload = {
  routeId: 'route-1',
  personId: 'p-100',
  personName: '张三',
  steps: [
    {
      id: 's1',
      title: '人员资料录入',
      status: 'done',
      owner: 'HR',
      updatedAt: '2024-05-01T08:00:00Z',
    },
    {
      id: 's2',
      title: '工资核算',
      status: 'active',
      owner: '财务',
      updatedAt: '2024-05-02T09:30:00Z',
    },
    {
      id: 's3',
      title: '工资支付',
      status: 'pending',
      owner: '财务',
      updatedAt: '2024-05-03T10:00:00Z',
    },
  ],
} as unknown as PeopleTaskRoutePayload;

function makeClient(response: unknown): HttpClientLike {
  return { get: vi.fn(async () => response) } as unknown as HttpClientLike;}

describe('validatePersonId', () => {
  it('正常路径：返回去空白后的 id', () => {
    expect(validatePersonId('  p-100  ')).toBe('p-100');
  });

  it('参数非法：空字符串抛 INVALID_PERSON_ID', () => {
    expect(() => validatePersonId('   ')).toThrowError(PeopleTaskRouteError);
    try {
      validatePersonId('');
    } catch (err) {
      expect((err as PeopleTaskRouteError).code).toBe(
        ERROR_CODES.INVALID_PERSON_ID,
      );
    }
  });

  it('参数非法：非字符串抛 INVALID_PERSON_ID', () => {
    expect(() => validatePersonId(123)).toThrowError(PeopleTaskRouteError);
  });
});

describe('parsePayload', () => {
  it('正常路径：合法响应体原样返回', () => {
    expect(parsePayload(validPayload)).toEqual(validPayload);
  });

  it('参数非法：缺字段抛 BAD_PAYLOAD', () => {
    expect(() => parsePayload({ routeId: 'x' })).toThrowError(
      PeopleTaskRouteError,
    );
  });

  it('参数非法：steps 元素状态非法抛 BAD_PAYLOAD', () => {
    const bad = {
      ...validPayload,
      steps: [{ ...validPayload.steps[0], status: 'unknown' }],
    };
    try {
      parsePayload(bad);
      throw new Error('should have thrown');
    } catch (err) {
      expect((err as PeopleTaskRouteError).code).toBe(ERROR_CODES.BAD_PAYLOAD);
    }
  });
});

describe('fetchPeopleTaskRoute', () => {
  it('正常路径：调用真 API 端点并返回解析后的数据', async () => {
    const client = makeClient(validPayload);
    const result = await fetchPeopleTaskRoute(client, 'p-100');
    expect(result).toEqual(validPayload);
    expect(client.get).toHaveBeenCalledWith(
      `${PEOPLE_TASK_ROUTE_ENDPOINT}?personId=p-100`,
    );
  });

  it('参数非法：personId 为空时不发起请求', async () => {
    const client = makeClient(validPayload);
    await expect(fetchPeopleTaskRoute(client, '')).rejects.toMatchObject({
      code: ERROR_CODES.INVALID_PERSON_ID,
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：多次调用返回一致结果且请求参数相同', async () => {
    const client = makeClient(validPayload);
    const first = await fetchPeopleTaskRoute(client, 'p-100');
    const second = await fetchPeopleTaskRoute(client, 'p-100');
    expect(second).toEqual(first);
    const calls = (client.get as ReturnType<typeof vi.fn>).mock.calls;
    expect(calls).toHaveLength(2);
    expect(calls[0]).toEqual(calls[1]);
  });

  it('网络异常：包装为 NETWORK 错误码', async () => {
    const client: HttpClientLike = {
      get: vi.fn(async () => {
        throw new Error('boom');
      }),
    };
    await expect(fetchPeopleTaskRoute(client, 'p-100')).rejects.toMatchObject({
      code: ERROR_CODES.NETWORK,
    });
  });
});
