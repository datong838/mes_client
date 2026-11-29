import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_PAGE_SIZE,
  QUALITY_STANDARDS_ENDPOINT,
  buildQueryString,
  createQualityStandardsLoader,
  defaultRequest,
  normalizePage,
  validateQuery,
} from './qualityStandards.js';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const SAMPLE_PAYLOAD = {
  items: [
    {
      id: 'std-1',
      code: 'IQC-001',
      name: '冷轧钢板 SPCC',
      category: '原材料',
      inspectionType: 'incoming',
      samplingPlan: 'GB/T 2828.1 一般检验水平 II',
      aql: '1.0',
      status: 'active',
      updatedAt: '2024-05-20T08:00:00.000Z',
    },
  ],
  total: 1,
  page: 1,
  pageSize: DEFAULT_PAGE_SIZE,
};

describe('qualityStandards 查询参数校验', () => {
  it('正常路径：合法入参被规范化为查询对象并可序列化成 query string', () => {
    const result = validateQuery({ keyword: '  steel  ', inspectionType: 'incoming', page: 2, pageSize: 10 });
    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error(result.error.message);
    }
    expect(result.value).toEqual({
      keyword: 'steel',
      category: undefined,
      inspectionType: 'incoming',
      page: 2,
      pageSize: 10,
    });
    expect(buildQueryString(result.value)).toBe('page=2&pageSize=10&keyword=steel&inspectionType=incoming');

    const defaults = validateQuery({});
    expect(defaults.ok).toBe(true);
    if (!defaults.ok) {
      throw new Error(defaults.error.message);
    }
    expect(defaults.value.page).toBe(1);
    expect(defaults.value.pageSize).toBe(DEFAULT_PAGE_SIZE);
  });

  it('参数非法：非对象、页码越界、pageSize 超限、关键字类型错误均返回 E_INVALID_QUERY', () => {
    const cases: unknown[] = [
      null,
      'page=1',
      { page: 0 },
      { page: 1.5 },
      { pageSize: 0 },
      { pageSize: 10_000 },
      { keyword: 123 },
      { category: { name: 'x' } },
      { inspectionType: 'x'.repeat(64) },
    ];
    for (const input of cases) {
      const result = validateQuery(input);
      expect(result.ok).toBe(false);
      if (result.ok) {
        throw new Error('非法入参不应通过校验');
      }
      expect(result.error.code).toBe('E_INVALID_QUERY');
      expect(result.error.message.length).toBeGreaterThan(0);
    }
  });

  it('重复提交（幂等）：相同入参并发提交只发出一次真实请求，且结果一致', async () => {
    const request = vi.fn(async (_url: string) => SAMPLE_PAYLOAD);
    const loader = createQualityStandardsLoader({ request });

    const [first, second, third] = await Promise.all([
      loader.load({ keyword: 'steel', page: 1, pageSize: DEFAULT_PAGE_SIZE }),
      loader.load({ keyword: 'steel', page: 1, pageSize: DEFAULT_PAGE_SIZE }),
      loader.load({ keyword: 'steel', page: 1, pageSize: DEFAULT_PAGE_SIZE }),
    ]);

    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith(`${QUALITY_STANDARDS_ENDPOINT}?page=1&pageSize=20&keyword=steel`);
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(third.ok).toBe(true);
    if (!first.ok || !second.ok || !third.ok) {
      throw new Error('并发重复提交应当成功');
    }
    expect(first.value).toEqual(second.value);
    expect(second.value).toEqual(third.value);
    expect(first.value.items[0]?.code).toBe('IQC-001');
    expect(loader.pendingCount()).toBe(0);
  });
});

describe('qualityStandards 数据装载', () => {
  it('正常路径：响应被规范化成标准行并保留分页信息', () => {
    const result = normalizePage(SAMPLE_PAYLOAD);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error(result.error.message);
    }
    expect(result.value.total).toBe(1);
    expect(result.value.page).toBe(1);
    expect(result.value.items).toHaveLength(1);
    expect(result.value.items[0]).toEqual({
      id: 'std-1',
      code: 'IQC-001',
      name: '冷轧钢板 SPCC',
      category: '原材料',
      inspectionType: 'incoming',
      samplingPlan: 'GB/T 2828.1 一般检验水平 II',
      aql: '1.0',
      status: 'active',
      updatedAt: '2024-05-20T08:00:00.000Z',
    });
  });

  it('参数非法：响应结构非法返回 E_BAD_RESPONSE，网络异常返回 E_NETWORK', async () => {
    expect(normalizePage(null).ok).toBe(false);
    const notArray = normalizePage({ total: 1 });
    expect(notArray.ok).toBe(false);
    if (notArray.ok) {
      throw new Error('缺少 items 不应通过');
    }
    expect(notArray.error.code).toBe('E_BAD_RESPONSE');

    const badRow = normalizePage({ items: [{ id: 1, code: 'IQC-001' }] });
    expect(badRow.ok).toBe(false);
    if (badRow.ok) {
      throw new Error('非法行不应通过');
    }
    expect(badRow.error.code).toBe('E_BAD_RESPONSE');

    const loader = createQualityStandardsLoader({
      request: async () => {
        throw new Error('connect ECONNREFUSED 127.0.0.1:443');
      },
    });
    const failed = await loader.load({ page: 1, pageSize: DEFAULT_PAGE_SIZE });
    expect(failed.ok).toBe(false);
    if (failed.ok) {
      throw new Error('网络异常不应成功');
    }
    expect(failed.error.code).toBe('E_NETWORK');
    expect(failed.error.message).toContain('ECONNREFUSED');

    const invalidQuery = await loader.load({ page: -1 });
    expect(invalidQuery.ok).toBe(false);
    if (invalidQuery.ok) {
      throw new Error('非法查询不应成功');
    }
    expect(invalidQuery.error.code).toBe('E_INVALID_QUERY');
  });

  it('重复提交（幂等）：失败后重试可恢复正常，且不残留进行中的请求', async () => {
    let attempt = 0;
    const request = vi.fn(async (_url: string) => {
      attempt += 1;
      if (attempt === 1) {
        throw new Error('HTTP 502');
      }
      return SAMPLE_PAYLOAD;
    });
    const loader = createQualityStandardsLoader({ request });

    const first = await loader.load({ page: 1, pageSize: DEFAULT_PAGE_SIZE });
    expect(first.ok).toBe(false);
    expect(loader.pendingCount()).toBe(0);

    const retried = await Promise.all([
      loader.load({ page: 1, pageSize: DEFAULT_PAGE_SIZE }),
      loader.load({ page: 1, pageSize: DEFAULT_PAGE_SIZE }),
    ]);
    expect(request).toHaveBeenCalledTimes(2);
    expect(retried[0].ok).toBe(true);
    expect(retried[1].ok).toBe(true);
    expect(loader.pendingCount()).toBe(0);
  });

  it('默认传输层走真实 HTTP 接口（global fetch）并可直接被解析', async () => {
    const fetchStub = vi.fn(async (_url: string, _init?: unknown) => ({
      ok: true,
      status: 200,
      json: async () => SAMPLE_PAYLOAD,
    }));
    vi.stubGlobal('fetch', fetchStub);

    const url = `${QUALITY_STANDARDS_ENDPOINT}?page=1&pageSize=${DEFAULT_PAGE_SIZE}`;
    const payload = await defaultRequest(url);

    expect(fetchStub).toHaveBeenCalledTimes(1);
    expect(fetchStub).toHaveBeenCalledWith(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    const parsed = normalizePage(payload);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) {
      throw new Error(parsed.error.message);
    }
    expect(parsed.value.items).toHaveLength(1);
  });
});
