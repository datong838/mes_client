import { describe, it, expect, vi } from 'vitest';
import {
  fetchPeopleJourney,
  validateQuery,
  PeopleJourneyError,
  PEOPLE_JOURNEY_API_PATH,
  type HttpClient,
  type PeopleJourneyResponse,
} from './peopleJourney.js';

function makeClient(response: PeopleJourneyResponse): HttpClient {
  return {
    get: vi.fn(async () => response),
  } as unknown as HttpClient;
}

const sampleResponse: PeopleJourneyResponse = {
  total: 1,
  items: [
    {
      id: 'e-1',
      employeeName: '张三',
      department: '研发',
      role: '高级工程师',
      salaryBand: 'P6',
      currentSalary: 32000,
      nextReviewDate: '2025-06-01',
      status: 'on_track',
    },
  ],
};

describe('peopleJourney - 正常路径', () => {
  it('校验通过并调用真 API 路径返回数据', async () => {
    const client = makeClient(sampleResponse);
    const res = await fetchPeopleJourney(client, { page: 1, pageSize: 20 });
    expect(res.total).toBe(1);
    expect(res.items[0]?.employeeName).toBe('张三');
    expect(client.get).toHaveBeenCalledTimes(1);
    expect(client.get).toHaveBeenCalledWith(PEOPLE_JOURNEY_API_PATH, {
      page: 1,
      pageSize: 20,
    });
  });

  it('带 department/status 过滤参数透传', async () => {
    const client = makeClient(sampleResponse);
    await fetchPeopleJourney(client, { department: ' 研发 ', status: 'at_risk', page: 2, pageSize: 10 });
    expect(client.get).toHaveBeenCalledWith(PEOPLE_JOURNEY_API_PATH, {
      page: 2,
      pageSize: 10,
      department: '研发',
      status: 'at_risk',
    });
  });
});

describe('peopleJourney - 参数非法', () => {
  it('page 非法抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ page: 0 })).toThrowError(PeopleJourneyError);
    try {
      validateQuery({ page: 0 });
    } catch (err) {
      expect((err as PeopleJourneyError).code).toBe('INVALID_QUERY');
    }
  });

  it('pageSize 越界抛 INVALID_QUERY', () => {
    expect(() => validateQuery({ pageSize: 999 })).toThrowError(PeopleJourneyError);
  });

  it('非法 status 抛 INVALID_QUERY', () => {
    expect(() =>
      validateQuery({ status: 'unknown' as unknown as 'on_track' }),
    ).toThrowError(PeopleJourneyError);
  });

  it('服务端返回结构非法抛 SERVER_ERROR', async () => {
    const client: HttpClient = { get: vi.fn(async () => ({ items: 'bad', total: 0 })) } as unknown as HttpClient;
    await expect(fetchPeopleJourney(client, {})).rejects.toMatchObject({ code: 'SERVER_ERROR' });
  });
});

describe('peopleJourney - 重复提交（幂等）', () => {
  it('相同查询重复调用结果一致且不产生副作用', async () => {
    const client = makeClient(sampleResponse);
    const first = await fetchPeopleJourney(client, { page: 1, pageSize: 20 });
    const second = await fetchPeopleJourney(client, { page: 1, pageSize: 20 });
    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
    const calls = (client.get as unknown as { mock: { calls: unknown[][] } }).mock.calls;
    expect(calls[0]).toEqual(calls[1]);
  });

  it('网络错误统一包装为 NETWORK_ERROR', async () => {
    const client: HttpClient = {
      get: vi.fn(async () => {
        throw new Error('boom');
      }),
    };
    await expect(fetchPeopleJourney(client, {})).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });
});
