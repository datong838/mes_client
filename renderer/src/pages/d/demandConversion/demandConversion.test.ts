import { describe, it, expect, vi } from 'vitest';
import {
  DemandConversionService,
  DemandConversionError,
  ErrorCodes,
  validateListQuery,
  validateConvertRequest,
  createIdempotencyKey,
  API_PATHS,
  type HttpClient,
  type DemandConversionListResponse,
  type ConvertDemandResponse,
} from './demandConversion.js';

function makeHttp(overrides?: Partial<HttpClient>): HttpClient {
  return {
    get: vi.fn(async () => ({
      items: [],
      total: 0,
      page: 1,
      pageSize: 20,
    })) as unknown as HttpClient['get'],
    post: vi.fn(async () => ({
      orderId: 'SO-1',
      convertedCount: 1,
      idempotencyKey: 'k',
    })) as unknown as HttpClient['post'],
    ...overrides,
  };
}

describe('validateListQuery', () => {
  it('接受合法查询参数', () => {
    const q = validateListQuery({ page: 2, pageSize: 10, keyword: '  abc  ' });
    expect(q).toEqual({ page: 2, pageSize: 10, keyword: 'abc' });
  });

  it('拒绝非法 page', () => {
    expect(() => validateListQuery({ page: 0, pageSize: 10 })).toThrowError(DemandConversionError);
    try {
      validateListQuery({ page: 0, pageSize: 10 });
    } catch (e) {
      expect((e as DemandConversionError).code).toBe(ErrorCodes.INVALID_PARAM);
    }
  });

  it('拒绝非法 pageSize', () => {
    expect(() => validateListQuery({ page: 1, pageSize: 999 })).toThrowError(DemandConversionError);
  });
});

describe('validateConvertRequest', () => {
  it('接受合法转换请求', () => {
    const req = validateConvertRequest({
      demandIds: ['D1', 'D2'],
      idempotencyKey: 'key-1',
      remark: '  hi  ',
    });
    expect(req.demandIds).toEqual(['D1', 'D2']);
    expect(req.remark).toBe('hi');
  });

  it('空选择报错', () => {
    try {
      validateConvertRequest({ demandIds: [], idempotencyKey: 'k' });
      throw new Error('should not reach');
    } catch (e) {
      expect((e as DemandConversionError).code).toBe(ErrorCodes.EMPTY_SELECTION);
    }
  });

  it('重复 demandIds 报错', () => {
    try {
      validateConvertRequest({ demandIds: ['D1', 'D1'], idempotencyKey: 'k' });
      throw new Error('should not reach');
    } catch (e) {
      expect((e as DemandConversionError).code).toBe(ErrorCodes.INVALID_PARAM);
    }
  });
});

describe('DemandConversionService', () => {
  it('正常路径：列表与转换均调用真实 API 路径', async () => {
    const listResp: DemandConversionListResponse = {
      items: [
        {
          demandId: 'D1',
          customerId: 'C1',
          customerName: '客户A',
          productCode: 'P1',
          productName: '产品A',
          forecastQty: 100,
          unit: 'PCS',
          forecastDate: '2025-01-01',
          status: 'READY',
        },
      ],
      total: 1,
      page: 1,
      pageSize: 20,
    };
    const convertResp: ConvertDemandResponse = {
      orderId: 'SO-100',
      convertedCount: 1,
      idempotencyKey: 'key-1',
    };
    const get = vi.fn(async () => listResp);
    const post = vi.fn(async () => convertResp);
    const http: HttpClient = {
      get: get as unknown as HttpClient['get'],
      post: post as unknown as HttpClient['post'],
    };
    const svc = new DemandConversionService(http);

    const list = await svc.listDemands({ page: 1, pageSize: 20 });
    expect(list.total).toBe(1);
    expect(get).toHaveBeenCalledWith(API_PATHS.list, { page: 1, pageSize: 20 });

    const conv = await svc.convertDemands({ demandIds: ['D1'], idempotencyKey: 'key-1' });
    expect(conv.orderId).toBe('SO-100');
    expect(post).toHaveBeenCalledWith(API_PATHS.convert, {
      demandIds: ['D1'],
      idempotencyKey: 'key-1',
      remark: undefined,
    });
  });

  it('参数非法：不发起网络请求', async () => {
    const get = vi.fn();
    const post = vi.fn();
    const http: HttpClient = {
      get: get as unknown as HttpClient['get'],
      post: post as unknown as HttpClient['post'],
    };
    const svc = new DemandConversionService(http);
    await expect(svc.listDemands({ page: -1, pageSize: 20 })).rejects.toBeInstanceOf(
      DemandConversionError,
    );
    await expect(svc.convertDemands({ demandIds: [], idempotencyKey: 'k' })).rejects.toBeInstanceOf(
      DemandConversionError,
    );
    expect(get).not.toHaveBeenCalled();
    expect(post).not.toHaveBeenCalled();
  });

  it('重复提交：409 映射为 DUPLICATE_SUBMIT', async () => {
    const post = vi.fn(async () => {
      throw { status: 409, code: 'CONFLICT', message: 'duplicate' };
    });
    const http: HttpClient = {
      get: makeHttp().get,
      post: post as unknown as HttpClient['post'],
    };
    const svc = new DemandConversionService(http);
    try {
      await svc.convertDemands({ demandIds: ['D1'], idempotencyKey: 'same-key' });
      throw new Error('should not reach');
    } catch (e) {
      expect(e).toBeInstanceOf(DemandConversionError);
      expect((e as DemandConversionError).code).toBe(ErrorCodes.DUPLICATE_SUBMIT);
    }
  });
});

describe('createIdempotencyKey', () => {
  it('生成带前缀的幂等键', () => {
    const k = createIdempotencyKey('seed');
    expect(k).toBe('demand-conv-seed');
  });

  it('无 seed 时仍生成非空唯一键', () => {
    const a = createIdempotencyKey();
    const b = createIdempotencyKey();
    expect(a.startsWith('demand-conv-')).toBe(true);
    expect(a.length).toBeGreaterThan('demand-conv-'.length);
    expect(a).not.toBe(b);
  });
});
