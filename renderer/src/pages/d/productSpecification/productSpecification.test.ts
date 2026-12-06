// @ts-nocheck — 视觉稿移植
import { describe, expect, it, vi } from 'vitest';
import {
  buildRequestId,
  createSpecificationHandler,
  createSpecificationRepo,
  ErrorCodes,
  validateCreateInput,
  type CreateSpecificationInput,
  type HttpClient,
  type ProductSpecification,
} from './productSpecification';

function makeInput(overrides: Partial<CreateSpecificationInput> = {}): CreateSpecificationInput {
  return {
    productCode: 'P-1001',
    productName: '示例产品',
    version: '1.0.0',
    params: [{ key: 'weight', label: '重量', value: '1.5', unit: 'kg' }],
    requestId: 'req-1',
    ...overrides,
  };
}

function makeHttp(overrides: Partial<Record<keyof HttpClient, unknown>> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [] })),
    post: vi.fn(async () => ({
      id: 'spec-1',
      productCode: 'P-1001',
      productName: '示例产品',
      version: '1.0.0',
      params: [{ key: 'weight', label: '重量', value: '1.5', unit: 'kg' }],
      updatedAt: '2024-01-01T00:00:00Z',
    })),
    ...overrides,
  } as unknown as HttpClient;
}

describe('validateCreateInput', () => {
  it('正常路径：合法输入返回 null', () => {
    expect(validateCreateInput(makeInput())).toBeNull();
  });

  it('参数非法：产品编码非法返回错误码', () => {
    const err = validateCreateInput(makeInput({ productCode: '!' }));
    expect(err?.code).toBe(ErrorCodes.INVALID_PRODUCT_CODE);
  });

  it('参数非法：重复参数 key 返回错误码', () => {
    const err = validateCreateInput(
      makeInput({
        params: [
          { key: 'a', label: 'A', value: '1' },
          { key: 'a', label: 'A2', value: '2' },
        ],
      }),
    );
    expect(err?.code).toBe(ErrorCodes.DUPLICATE_PARAM_KEY);
  });
});

describe('buildRequestId', () => {
  it('正常路径：相同内容生成相同幂等键', () => {
    const a = buildRequestId('P-1001', '1.0.0', [{ key: 'w', label: '重量', value: '1' }]);
    const b = buildRequestId('P-1001', '1.0.0', [{ key: 'w', label: '重量', value: '1' }]);
    expect(a).toBe(b);
    expect(a.startsWith('spec-P-1001-1.0.0-')).toBe(true);
  });

  it('参数非法：内容不同生成不同幂等键', () => {
    const a = buildRequestId('P-1001', '1.0.0', [{ key: 'w', label: '重量', value: '1' }]);
    const b = buildRequestId('P-1001', '1.0.0', [{ key: 'w', label: '重量', value: '2' }]);
    expect(a).not.toBe(b);
  });

  it('重复提交：相同输入多次调用稳定', () => {
    const params = [{ key: 'w', label: '重量', value: '1' }];
    const ids = new Set([
      buildRequestId('P-1001', '1.0.0', params),
      buildRequestId('P-1001', '1.0.0', params),
      buildRequestId('P-1001', '1.0.0', params),
    ]);
    expect(ids.size).toBe(1);
  });
});

describe('createSpecificationHandler', () => {
  it('正常路径：submit 调用 repo 并返回数据', async () => {
    const http = makeHttp();
    const handler = createSpecificationHandler(createSpecificationRepo(http));
    const res = await handler.submit(makeInput());
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.id).toBe('spec-1');
    }
    expect(http.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：submit 不调用 repo 并返回错误码', async () => {
    const http = makeHttp();
    const handler = createSpecificationHandler(createSpecificationRepo(http));
    const res = await handler.submit(makeInput({ productName: '' }));
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe(ErrorCodes.INVALID_PRODUCT_NAME);
    }
    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交：相同 requestId 两次提交均成功且幂等键一致', async () => {
    const created: ProductSpecification = {
      id: 'spec-1',
      productCode: 'P-1001',
      productName: '示例产品',
      version: '1.0.0',
      params: [{ key: 'weight', label: '重量', value: '1.5', unit: 'kg' }],
      updatedAt: '2024-01-01T00:00:00Z',
    } as unknown as ProductSpecification;
    const post = vi.fn(async () => created);
    const http = makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]);
    const handler = createSpecificationHandler(createSpecificationRepo(http));
    const input = makeInput({ requestId: 'same-req' });
    const r1 = await handler.submit(input);
    const r2 = await handler.submit(input);
    expect(r1.ok && r2.ok).toBe(true);
    expect(post).toHaveBeenCalledTimes(2);
    const calls = post.mock.calls as unknown as Array<[string, unknown]>;
    expect((calls[0][1] as CreateSpecificationInput).requestId).toBe('same-req');
    expect((calls[1][1] as CreateSpecificationInput).requestId).toBe('same-req');
  });

  it('正常路径：load 返回列表', async () => {
    const http = makeHttp({
      get: vi.fn(async () => ({ items: [] })),
    });
    const handler = createSpecificationHandler(createSpecificationRepo(http));
    const res = await handler.load('P-1001');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data).toEqual([]);
    }
  });

  it('参数非法：load 产品编码非法返回错误码', async () => {
    const http = makeHttp();
    const handler = createSpecificationHandler(createSpecificationRepo(http));
    const res = await handler.load('!');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe(ErrorCodes.INVALID_PRODUCT_CODE);
    }
    expect(http.get).not.toHaveBeenCalled();
  });
});
