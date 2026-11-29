import { describe, expect, it, vi } from 'vitest';
import {
  EngineeringBomError,
  fetchBomRevisions,
  normalizeResponse,
  validateProductCode,
  type HttpClient,
} from './engineeringBom.js';

function makeHttp(payload: unknown): HttpClient {
  return {
    get: vi.fn(async () => payload),
  } as unknown as HttpClient;
}

describe('engineeringBom / validateProductCode', () => {
  it('接受合法产品编码 A-01', () => {
    expect(() => validateProductCode('A-01')).not.toThrow();
  });

  it('拒绝非法产品编码', () => {
    expect(() => validateProductCode('a-1')).toThrowError(EngineeringBomError);
    try {
      validateProductCode('bad code');
    } catch (err) {
      expect((err as EngineeringBomError).code).toBe('INVALID_PRODUCT_CODE');
    }
  });

  it('重复校验同一编码保持幂等（不抛错、无副作用）', () => {
    expect(() => {
      validateProductCode('A-01');
      validateProductCode('A-01');
    }).not.toThrow();
  });
});

describe('engineeringBom / fetchBomRevisions', () => {
  it('正常路径：调用真 API 并返回规整数据', async () => {
    const http = makeHttp({
      items: [
        {
          id: 'r1',
          productCode: 'A-01',
          revision: 'V1.0',
          status: 'released',
          updatedAt: '2024-05-01T10:00:00Z',
          author: 'alice',
        },
      ],
    });
    const res = await fetchBomRevisions(http, 'A-01');
    expect(http.get).toHaveBeenCalledWith('/engineering/bomRevision/get', { productCode: 'A-01' });
    expect(res.productCode).toBe('A-01');
    expect(res.items).toHaveLength(1);
    expect(res.items[0]?.revision).toBe('V1.0');
  });

  it('参数非法：不发起请求并抛 INVALID_PRODUCT_CODE', async () => {
    const http = makeHttp({ items: [] });
    await expect(fetchBomRevisions(http, '??')).rejects.toMatchObject({
      code: 'INVALID_PRODUCT_CODE',
    });
    expect(http.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同入参多次调用结果一致', async () => {
    const http = makeHttp({ items: [] });
    const a = await fetchBomRevisions(http, 'A-01');
    const b = await fetchBomRevisions(http, 'A-01');
    expect(a).toEqual(b);
    expect(http.get).toHaveBeenCalledTimes(2);
  });

  it('网络异常映射为 NETWORK_ERROR', async () => {
    const http: HttpClient = {
      get: vi.fn(async () => {
        throw new Error('boom');
      }),
    };
    await expect(fetchBomRevisions(http, 'A-01')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });
});

describe('engineeringBom / normalizeResponse', () => {
  it('正常路径：保留字段', () => {
    const res = normalizeResponse(
      { items: [{ id: 'x', revision: 'V2', status: 'draft', updatedAt: 't', author: 'bob' }] },
      'A-01',
    );
    expect(res.items[0]).toEqual({
      id: 'x',
      productCode: 'A-01',
      revision: 'V2',
      status: 'draft',
      updatedAt: 't',
      author: 'bob',
    });
  });

  it('参数非法：缺少 items 抛 SERVER_ERROR', () => {
    expect(() => normalizeResponse({}, 'A-01')).toThrowError(EngineeringBomError);
    try {
      normalizeResponse({}, 'A-01');
    } catch (err) {
      expect((err as EngineeringBomError).code).toBe('SERVER_ERROR');
    }
  });

  it('重复提交（幂等）：同一输入多次规整结果一致', () => {
    const raw = { items: [{ id: 'x', revision: 'V2', status: 'released' }] };
    expect(normalizeResponse(raw, 'A-01')).toEqual(normalizeResponse(raw, 'A-01'));
  });
});
