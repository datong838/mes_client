import { describe, it, expect, vi } from 'vitest';
import {
  QualityExceptionService,
  QualityExceptionApiError,
  validateListQuery,
  validateFollowupPayload,
  validateClosePayload,
  buildIdempotencyKey,
  type ApiClientLike,
  type QualityExceptionItem,
  type QualityExceptionListResult,
} from './qualityExceptionFollowup.js';

function makeItem(overrides: Partial<QualityExceptionItem> = {}): QualityExceptionItem {
  return {
    id: 'EX-001',
    code: 'QE-20240101-001',
    title: '来料尺寸超差',
    status: 'OPEN',
    severity: 'HIGH',
    owner: 'zhangsan',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

function makeClient(overrides: Partial<ApiClientLike> = {}): ApiClientLike {
  const listResult: QualityExceptionListResult = {
    items: [makeItem()],
    total: 1,
    page: 1,
    pageSize: 20,
  };
  return {
    get: vi.fn(async () => listResult),
    post: vi.fn(async () => makeItem({ status: 'PROCESSING' })),
    ...overrides,
  } as unknown as ApiClientLike;
}

describe('validateListQuery', () => {
  it('正常参数返回 null', () => {
    expect(validateListQuery({ page: 1, pageSize: 20 })).toBeNull();
    expect(validateListQuery({ page: 2, pageSize: 50, status: 'OPEN', keyword: 'QE' })).toBeNull();
  });

  it('非法分页参数返回错误码', () => {
    expect(validateListQuery({ page: 0, pageSize: 20 })?.code).toBe('INVALID_PAGE');
    expect(validateListQuery({ page: 1, pageSize: 0 })?.code).toBe('INVALID_PAGE_SIZE');
    expect(validateListQuery({ page: 1, pageSize: 500 })?.code).toBe('INVALID_PAGE_SIZE');
  });

  it('非法状态返回错误码', () => {
    expect(
      validateListQuery({ page: 1, pageSize: 20, status: 'BAD' as unknown as 'OPEN' })?.code,
    ).toBe('INVALID_STATUS');
  });
});

describe('validateFollowupPayload / validateClosePayload', () => {
  it('正常参数返回 null', () => {
    expect(validateFollowupPayload({ exceptionId: 'EX-1', content: '已联系供应商', operator: 'u1' })).toBeNull();
    expect(validateClosePayload({ exceptionId: 'EX-1', resolution: '已整改', operator: 'u1' })).toBeNull();
  });

  it('空内容返回错误码', () => {
    expect(validateFollowupPayload({ exceptionId: 'EX-1', content: '  ', operator: 'u1' })?.code).toBe(
      'INVALID_CONTENT',
    );
    expect(validateClosePayload({ exceptionId: 'EX-1', resolution: '', operator: 'u1' })?.code).toBe(
      'INVALID_RESOLUTION',
    );
  });

  it('缺少操作人返回错误码', () => {
    expect(validateFollowupPayload({ exceptionId: 'EX-1', content: 'x', operator: '' })?.code).toBe(
      'INVALID_OPERATOR',
    );
    expect(validateClosePayload({ exceptionId: 'EX-1', resolution: 'x', operator: '' })?.code).toBe(
      'INVALID_OPERATOR',
    );
  });
});

describe('QualityExceptionService', () => {
  it('正常路径：列表与跟进提交调用真实 API 客户端', async () => {
    const client = makeClient();
    const service = new QualityExceptionService(client);

    const list = await service.list({ page: 1, pageSize: 20, status: 'OPEN', keyword: 'QE' });
    expect(list.total).toBe(1);
    expect(client.get).toHaveBeenCalledWith('/api/tnet/quality/exception-followup', {
      page: 1,
      pageSize: 20,
      status: 'OPEN',
      keyword: 'QE',
    });

    const updated = await service.submitFollowup({
      exceptionId: 'EX-001',
      content: '已联系供应商',
      operator: 'u1',
    });
    expect(updated.status).toBe('PROCESSING');
    expect(client.post).toHaveBeenCalledWith(
      '/api/tnet/quality/exception-followup/EX-001/followup',
      { content: '已联系供应商', operator: 'u1' },
    );
  });

  it('参数非法：不调用 API 直接抛错误码', async () => {
    const client = makeClient();
    const service = new QualityExceptionService(client);

    await expect(service.list({ page: 0, pageSize: 20 })).rejects.toMatchObject({
      code: 'INVALID_PAGE',
    });
    await expect(
      service.submitFollowup({ exceptionId: 'EX-001', content: '', operator: 'u1' }),
    ).rejects.toBeInstanceOf(QualityExceptionApiError);
    expect(client.get).not.toHaveBeenCalled();
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交：相同跟进内容第二次提交被幂等拦截', async () => {
    const client = makeClient();
    const service = new QualityExceptionService(client);
    const payload = { exceptionId: 'EX-001', content: '已联系供应商', operator: 'u1' };

    await service.submitFollowup(payload);
    await expect(service.submitFollowup(payload)).rejects.toMatchObject({
      code: 'DUPLICATE_SUBMIT',
    });
    expect(client.post).toHaveBeenCalledTimes(1);
  });

  it('重复关闭：相同关闭原因第二次提交被幂等拦截', async () => {
    const client = makeClient();
    const service = new QualityExceptionService(client);
    const payload = { exceptionId: 'EX-001', resolution: '已整改', operator: 'u1' };

    await service.submitClose(payload);
    await expect(service.submitClose(payload)).rejects.toMatchObject({
      code: 'DUPLICATE_SUBMIT',
    });
    expect(client.post).toHaveBeenCalledTimes(1);
  });
});

describe('buildIdempotencyKey', () => {
  it('相同输入生成相同键，不同内容生成不同键', () => {
    expect(buildIdempotencyKey('EX-1', 'followup', ' a ')).toBe(
      buildIdempotencyKey('EX-1', 'followup', 'a'),
    );
    expect(buildIdempotencyKey('EX-1', 'followup', 'a')).not.toBe(
      buildIdempotencyKey('EX-1', 'followup', 'b'),
    );
  });
});
