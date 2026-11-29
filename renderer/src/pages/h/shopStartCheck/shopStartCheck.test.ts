import { describe, it, expect, vi } from 'vitest';
import {
  DEFAULT_CHECK_ITEMS,
  SHOP_START_CHECK_API,
  buildIdempotencyKey,
  submitShopStartCheck,
  validatePayload,
  type HttpClient,
  type ShopStartCheckItem,
  type ShopStartCheckPayload,
  type ShopStartCheckResult,
} from './shopStartCheck.js';

function makeItems(checkedAll = true): ShopStartCheckItem[] {
  return DEFAULT_CHECK_ITEMS.map((it) => ({ ...it, checked: checkedAll || !it.required }));
}

function makePayload(overrides: Partial<ShopStartCheckPayload> = {}): ShopStartCheckPayload {
  return {
    shopId: 'SHOP-001',
    workOrderNo: 'WO-20240101-001',
    operator: 'alice',
    items: makeItems(true),
    ...overrides,
  };
}

function makeHttp(result: ShopStartCheckResult): HttpClient {
  return {
    post: vi.fn(async () => result),
  } as unknown as HttpClient;
}

const OK_RESULT: ShopStartCheckResult = {
  checkId: 'CHK-0001',
  passed: true,
  submittedAt: '2024-01-01T08:00:00.000Z',
  failedItems: [],
};

describe('validatePayload', () => {
  it('正常路径：合法 payload 返回 null', () => {
    expect(validatePayload(makePayload())).toBeNull();
  });

  it('参数非法：缺少 shopId 返回 INVALID_PARAM', () => {
    const err = validatePayload(makePayload({ shopId: '  ' }));
    expect(err).not.toBeNull();
    expect(err?.code).toBe('INVALID_PARAM');
  });

  it('参数非法：必检项未完成返回 INVALID_PARAM', () => {
    const err = validatePayload(makePayload({ items: makeItems(false) }));
    expect(err?.code).toBe('INVALID_PARAM');
    expect(err?.message).toContain('必检项未完成');
  });
});

describe('submitShopStartCheck', () => {
  it('正常路径：调用真实 API 并返回结果', async () => {
    const http = makeHttp(OK_RESULT);
    const submittedKeys = new Set<string>();
    const res = await submitShopStartCheck(makePayload(), { http, submittedKeys });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.checkId).toBe('CHK-0001');
    }
    expect(http.post).toHaveBeenCalledWith(SHOP_START_CHECK_API, expect.any(Object));
    expect(submittedKeys.size).toBe(1);
  });

  it('参数非法：不调用 API 直接返回错误', async () => {
    const http = makeHttp(OK_RESULT);
    const submittedKeys = new Set<string>();
    const res = await submitShopStartCheck(makePayload({ operator: '' }), {
      http,
      submittedKeys,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('INVALID_PARAM');
    }
    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交：第二次返回 DUPLICATE_SUBMIT 且不再调用 API', async () => {
    const http = makeHttp(OK_RESULT);
    const submittedKeys = new Set<string>();
    const payload = makePayload();
    const first = await submitShopStartCheck(payload, { http, submittedKeys });
    expect(first.ok).toBe(true);
    const second = await submitShopStartCheck(payload, { http, submittedKeys });
    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.error.code).toBe('DUPLICATE_SUBMIT');
    }
    expect(http.post).toHaveBeenCalledTimes(1);
    expect(buildIdempotencyKey(payload)).toBe('SHOP-001::WO-20240101-001::alice');
  });
});
