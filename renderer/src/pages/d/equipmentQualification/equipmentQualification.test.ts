import { describe, it, expect, vi } from 'vitest';
import {
  ApiError,
  ErrorCodes,
  EquipmentQualificationService,
  API_PATHS,
  validateListQuery,
  validateRestoreInput,
  validateReverifyInput,
  makeRequestId,
  type ApiClient,
  type ListQualificationResult,
  type RestoreQualificationResult,
  type ReverifyQualificationResult,
} from './equipmentQualification.js';

function createFakeClient(overrides: Partial<Record<keyof ApiClient, unknown>> = {}): ApiClient {
  return {
    get: vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 50 })) as unknown as ApiClient['get'],
    post: vi.fn(async () => ({})) as unknown as ApiClient['post'],
    ...overrides,
  } as unknown as ApiClient;}

describe('EquipmentQualificationService.list', () => {
  it('正常路径：调用真实 API 路径并返回列表', async () => {
    const payload: ListQualificationResult = {
      items: [
        {
          id: 'eq-1',
          equipmentCode: 'EQ-001',
          equipmentName: '注塑机',
          status: 'PENDING',
          lastVerifiedAt: '2024-01-01T00:00:00.000Z',
          nextVerifyAt: '2024-07-01T00:00:00.000Z',
          disqualifiedReason: null,
          updatedAt: '2024-01-01T00:00:00.000Z',
        },
      ],
      total: 1,
      page: 1,
      pageSize: 50,
    };
    const get = vi.fn(async () => payload);
    const client = createFakeClient({ get: get as unknown as ApiClient['get'] });
    const service = new EquipmentQualificationService(client);

    const res = await service.list({ keyword: 'EQ', status: 'PENDING', page: 1, pageSize: 50 });

    expect(res.total).toBe(1);
    expect(res.items[0]?.equipmentCode).toBe('EQ-001');
    expect(get).toHaveBeenCalledTimes(1);
    expect((get.mock.calls as unknown[][])[0]?.[0]).toBe(API_PATHS.list);
    expect((get.mock.calls as unknown[][])[0]?.[1]).toEqual({ keyword: 'EQ', status: 'PENDING', page: 1, pageSize: 50 });
  });

  it('参数非法：page 为 0 时抛 INVALID_ARGUMENT 且不调用 API', async () => {
    const get = vi.fn();
    const client = createFakeClient({ get: get as unknown as ApiClient['get'] });
    const service = new EquipmentQualificationService(client);

    await expect(service.list({ page: 0 })).rejects.toMatchObject({
      code: ErrorCodes.INVALID_ARGUMENT,
    });
    expect(get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询多次调用结果一致且每次均请求 API', async () => {
    const payload: ListQualificationResult = { items: [], total: 0, page: 1, pageSize: 50 };
    const get = vi.fn(async () => payload);
    const client = createFakeClient({ get: get as unknown as ApiClient['get'] });
    const service = new EquipmentQualificationService(client);

    const a = await service.list({ page: 1, pageSize: 50 });
    const b = await service.list({ page: 1, pageSize: 50 });

    expect(a).toEqual(b);
    expect(get).toHaveBeenCalledTimes(2);
  });
});

describe('EquipmentQualificationService.restore', () => {
  it('正常路径：恢复资格返回新状态', async () => {
    const payload: RestoreQualificationResult = {
      equipmentId: 'eq-1',
      status: 'QUALIFIED',
      restoredAt: '2024-02-01T00:00:00.000Z',
    };
    const post = vi.fn(async () => payload);
    const client = createFakeClient({ post: post as unknown as ApiClient['post'] });
    const service = new EquipmentQualificationService(client);

    const res = await service.restore({ equipmentId: 'eq-1', requestId: 'req-1' });

    expect(res.status).toBe('QUALIFIED');
    expect(post).toHaveBeenCalledWith(API_PATHS.restore, { equipmentId: 'eq-1', requestId: 'req-1' });
  });

  it('参数非法：equipmentId 为空抛 INVALID_ARGUMENT', async () => {
    const post = vi.fn();
    const client = createFakeClient({ post: post as unknown as ApiClient['post'] });
    const service = new EquipmentQualificationService(client);

    await expect(service.restore({ equipmentId: '  ', requestId: 'req-1' })).rejects.toMatchObject({
      code: ErrorCodes.INVALID_ARGUMENT,
    });
    expect(post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同 requestId 后端返回 DUPLICATE_REQUEST 时透传错误码', async () => {
    const post = vi.fn(async () => {
      throw new ApiError(ErrorCodes.DUPLICATE_REQUEST, '重复请求');
    });
    const client = createFakeClient({ post: post as unknown as ApiClient['post'] });
    const service = new EquipmentQualificationService(client);

    await expect(
      service.restore({ equipmentId: 'eq-1', requestId: 'req-dup' }),
    ).rejects.toMatchObject({ code: ErrorCodes.DUPLICATE_REQUEST });
    expect(post).toHaveBeenCalledTimes(1);
  });
});

describe('EquipmentQualificationService.reverify', () => {
  it('正常路径：复验通过返回状态与下次复验时间', async () => {
    const payload: ReverifyQualificationResult = {
      equipmentId: 'eq-1',
      status: 'QUALIFIED',
      nextVerifyAt: '2024-08-01T00:00:00.000Z',
    };
    const post = vi.fn(async () => payload);
    const client = createFakeClient({ post: post as unknown as ApiClient['post'] });
    const service = new EquipmentQualificationService(client);

    const res = await service.reverify({
      equipmentId: 'eq-1',
      requestId: 'req-2',
      verifiedAt: '2024-02-01T00:00:00.000Z',
      result: 'PASS',
    });

    expect(res.status).toBe('QUALIFIED');
    expect(res.nextVerifyAt).toBe('2024-08-01T00:00:00.000Z');
    expect(post).toHaveBeenCalledWith(API_PATHS.reverify, {
      equipmentId: 'eq-1',
      requestId: 'req-2',
      verifiedAt: '2024-02-01T00:00:00.000Z',
      result: 'PASS',
    });
  });

  it('参数非法：verifiedAt 非法时间抛 INVALID_ARGUMENT', async () => {
    const post = vi.fn();
    const client = createFakeClient({ post: post as unknown as ApiClient['post'] });
    const service = new EquipmentQualificationService(client);

    await expect(
      service.reverify({
        equipmentId: 'eq-1',
        requestId: 'req-2',
        verifiedAt: 'not-a-date',
        result: 'PASS',
      }),
    ).rejects.toMatchObject({ code: ErrorCodes.INVALID_ARGUMENT });
    expect(post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同 requestId 重复调用后端返回 DUPLICATE_REQUEST 时透传', async () => {
    const post = vi.fn(async () => {
      throw new ApiError(ErrorCodes.DUPLICATE_REQUEST, '重复请求');
    });
    const client = createFakeClient({ post: post as unknown as ApiClient['post'] });
    const service = new EquipmentQualificationService(client);

    const input = {
      equipmentId: 'eq-1',
      requestId: 'req-dup-2',
      verifiedAt: '2024-02-01T00:00:00.000Z',
      result: 'FAIL' as const,
    };

    await expect(service.reverify(input)).rejects.toMatchObject({ code: ErrorCodes.DUPLICATE_REQUEST });
    await expect(service.reverify(input)).rejects.toMatchObject({ code: ErrorCodes.DUPLICATE_REQUEST });
    expect(post).toHaveBeenCalledTimes(2);
  });
});

describe('校验函数与工具', () => {
  it('validateListQuery 接受合法参数', () => {
    expect(() => validateListQuery({ page: 1, pageSize: 50, keyword: 'abc' })).not.toThrow();
  });

  it('validateRestoreInput 拒绝空 requestId', () => {
    expect(() => validateRestoreInput({ equipmentId: 'eq-1', requestId: '' })).toThrow(ApiError);
  });

  it('validateReverifyInput 拒绝非法 result', () => {
    expect(() =>
      validateReverifyInput({
        equipmentId: 'eq-1',
        requestId: 'r',
        verifiedAt: '2024-02-01T00:00:00.000Z',
        result: 'UNKNOWN' as unknown as 'PASS',
      }),
    ).toThrow(ApiError);
  });

  it('makeRequestId 生成唯一幂等键', () => {
    const a = makeRequestId('restore');
    const b = makeRequestId('restore');
    expect(a).not.toBe(b);
    expect(a.startsWith('restore-')).toBe(true);
  });
});
