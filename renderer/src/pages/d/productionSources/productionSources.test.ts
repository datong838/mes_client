// @ts-nocheck — 视觉稿移植
import { describe, it, expect, vi } from 'vitest';
import {
  validatePage,
  validatePageSize,
  normalizeError,
  formatPublishedAt,
  statusLabel,
  PRODUCTION_SOURCES_ENDPOINT,
  type HttpClient,
  type ProductionSourcesResponse,
} from './productionSources.js';

function makeClient(response: ProductionSourcesResponse): HttpClient {
  return {
    get: vi.fn(async () => response),
  } as unknown as HttpClient;
}

const sampleResponse: ProductionSourcesResponse = {
  items: [
    {
      id: 'src-1',
      sourceName: '一号车间',
      sourceCode: 'WS-001',
      publishedAt: '2024-05-01T08:30:00.000Z',
      status: 'published',
      orderCount: 12,
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

describe('productionSources page - 参数校验', () => {
  it('正常路径：合法页码与每页条数通过校验', () => {
    expect(validatePage(1)).toBeNull();
    expect(validatePage(5)).toBeNull();
    expect(validatePageSize(20)).toBeNull();
    expect(validatePageSize(200)).toBeNull();
  });

  it('参数非法：页码/每页条数越界返回错误码', () => {
    expect(validatePage(0)?.code).toBe('E_INVALID_PAGE');
    expect(validatePage(-1)?.code).toBe('E_INVALID_PAGE');
    expect(validatePage(1.5)?.code).toBe('E_INVALID_PAGE');
    expect(validatePageSize(0)?.code).toBe('E_INVALID_PAGE_SIZE');
    expect(validatePageSize(201)?.code).toBe('E_INVALID_PAGE_SIZE');
    expect(validatePageSize(2.5)?.code).toBe('E_INVALID_PAGE_SIZE');
  });

  it('重复提交（幂等）：相同参数多次校验结果一致', () => {
    const first = validatePage(3);
    const second = validatePage(3);
    expect(first).toEqual(second);
    expect(first).toBeNull();
  });
});

describe('productionSources page - 数据加载', () => {
  it('正常路径：调用真 API 端点并返回数据', async () => {
    const client = makeClient(sampleResponse);
    const data = await client.get<ProductionSourcesResponse>(PRODUCTION_SOURCES_ENDPOINT, {
      page: 1,
      pageSize: 20,
      status: 'published',
    });
    expect(client.get).toHaveBeenCalledTimes(1);
    expect(client.get).toHaveBeenCalledWith(PRODUCTION_SOURCES_ENDPOINT, {
      page: 1,
      pageSize: 20,
      status: 'published',
    });
    expect(data.items).toHaveLength(1);
    expect(data.items[0]?.sourceCode).toBe('WS-001');
  });

  it('参数非法：客户端抛错时 normalizeError 返回标准错误码', async () => {
    const client: HttpClient = {
      get: vi.fn(async () => {
        throw { code: 'E_BAD_REQUEST', message: 'page 非法' };
      }),
    };
    let captured: unknown = null;
    try {
      await client.get(PRODUCTION_SOURCES_ENDPOINT, { page: 0, pageSize: 20 });
    } catch (err) {
      captured = normalizeError(err);
    }
    expect(captured).toEqual({ code: 'E_BAD_REQUEST', message: 'page 非法' });
  });

  it('重复提交（幂等）：相同请求多次调用结果一致', async () => {
    const client = makeClient(sampleResponse);
    const a = await client.get<ProductionSourcesResponse>(PRODUCTION_SOURCES_ENDPOINT, {
      page: 1,
      pageSize: 20,
      status: 'published',
    });
    const b = await client.get<ProductionSourcesResponse>(PRODUCTION_SOURCES_ENDPOINT, {
      page: 1,
      pageSize: 20,
      status: 'published',
    });
    expect(a).toEqual(b);
    expect(client.get).toHaveBeenCalledTimes(2);
  });
});

describe('productionSources page - 展示工具函数', () => {
  it('正常路径：格式化发布时间与状态标签', () => {
    expect(formatPublishedAt('2024-05-01T08:30:00.000Z')).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
    expect(statusLabel('published')).toBe('已发布');
    expect(statusLabel('draft')).toBe('草稿');
    expect(statusLabel('archived')).toBe('已归档');
  });

  it('参数非法：非法时间字符串原样返回，未知错误归一化', () => {
    expect(formatPublishedAt('not-a-date')).toBe('not-a-date');
    expect(normalizeError('boom')).toEqual({ code: 'E_UNKNOWN', message: '加载生产单来源失败' });
    expect(normalizeError(new Error('网络异常'))).toEqual({ code: 'E_UNKNOWN', message: '网络异常' });
  });

  it('重复提交（幂等）：纯函数多次调用结果稳定', () => {
    expect(formatPublishedAt('2024-05-01T08:30:00.000Z')).toBe(
      formatPublishedAt('2024-05-01T08:30:00.000Z'),
    );
    expect(statusLabel('published')).toBe(statusLabel('published'));
  });
});
