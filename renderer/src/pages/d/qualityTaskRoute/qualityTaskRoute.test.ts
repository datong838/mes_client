import { describe, expect, it, vi } from 'vitest';

import {
  QualityTaskRouteError,
  QualityTaskRouteErrorCode,
  createIdempotencyKey,
  createQualityTaskRouteService,
  validateCloseQualityCaseInput,
  validateListQuery,
  validatePrepareConsumerSelectionInput,
  validateSubmitInspectionInput,
  type QualityTaskListResult,
  type TypedHttpClient,
} from './qualityTaskRoute.js';

function createMockHttp(overrides?: Partial<TypedHttpClient>): TypedHttpClient {
  return {
    get: vi.fn(async () => ({
      items: [],
      total: 0,
      page: 1,
      pageSize: 20,
    })) as unknown as TypedHttpClient['get'],
    post: vi.fn(async () => ({ taskId: 't-1', status: 'submitted' })) as unknown as TypedHttpClient['post'],
    ...overrides,
  };
}

describe('validateListQuery', () => {
  it('正常路径：合法查询被规范化', () => {
    const out = validateListQuery({ kind: 'inspection', status: 'pending', keyword: '  abc  ' });
    expect(out).toEqual({
      kind: 'inspection',
      status: 'pending',
      keyword: 'abc',
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：非法 kind 抛 INVALID_QUERY', () => {
    expect(() =>
      validateListQuery({ kind: 'bad' as unknown as 'inspection' }),
    ).toThrowError(QualityTaskRouteError);
    try {
      validateListQuery({ kind: 'bad' as unknown as 'inspection' });
    } catch (err) {
      expect((err as QualityTaskRouteError).code).toBe(
        QualityTaskRouteErrorCode.INVALID_QUERY,
      );
    }
  });

  it('参数非法：pageSize 越界抛 INVALID_QUERY', () => {
    expect(() => validateListQuery({ pageSize: 999 })).toThrowError(
      QualityTaskRouteError,
    );
  });
});

describe('validateSubmitInspectionInput', () => {
  it('正常路径：合法输入被 trim', () => {
    const out = validateSubmitInspectionInput({
      taskId: ' t-1 ',
      result: 'pass',
      remark: ' ok ',
      idempotencyKey: ' k1 ',
    });
    expect(out).toEqual({
      taskId: 't-1',
      result: 'pass',
      remark: 'ok',
      idempotencyKey: 'k1',
    });
  });

  it('参数非法：空 taskId 抛 INVALID_SUBMIT_INPUT', () => {
    expect(() =>
      validateSubmitInspectionInput({ taskId: '  ', result: 'pass', idempotencyKey: 'k' }),
    ).toThrowError(QualityTaskRouteError);
  });

  it('参数非法：非法 result 抛 INVALID_SUBMIT_INPUT', () => {
    try {
      validateSubmitInspectionInput({
        taskId: 't-1',
        result: 'unknown' as unknown as 'pass',
        idempotencyKey: 'k',
      });
      throw new Error('should not reach');
    } catch (err) {
      expect((err as QualityTaskRouteError).code).toBe(
        QualityTaskRouteErrorCode.INVALID_SUBMIT_INPUT,
      );
    }
  });
});

describe('validateCloseQualityCaseInput', () => {
  it('正常路径：合法输入通过', () => {
    expect(
      validateCloseQualityCaseInput({ taskId: 't-1', conclusion: 'done', idempotencyKey: 'k' }),
    ).toEqual({ taskId: 't-1', conclusion: 'done', idempotencyKey: 'k' });
  });

  it('参数非法：空 conclusion 抛 INVALID_CLOSE_INPUT', () => {
    try {
      validateCloseQualityCaseInput({ taskId: 't-1', conclusion: ' ', idempotencyKey: 'k' });
      throw new Error('should not reach');
    } catch (err) {
      expect((err as QualityTaskRouteError).code).toBe(
        QualityTaskRouteErrorCode.INVALID_CLOSE_INPUT,
      );
    }
  });

  it('参数非法：空 idempotencyKey 抛 INVALID_CLOSE_INPUT', () => {
    expect(() =>
      validateCloseQualityCaseInput({ taskId: 't-1', conclusion: 'done', idempotencyKey: '' }),
    ).toThrowError(QualityTaskRouteError);
  });
});

describe('validatePrepareConsumerSelectionInput', () => {
  it('正常路径：合法输入通过', () => {
    expect(
      validatePrepareConsumerSelectionInput({ taskId: 't-1', consumerIds: [' c1 ', 'c2'] }),
    ).toEqual({ taskId: 't-1', consumerIds: ['c1', 'c2'] });
  });

  it('参数非法：空数组抛 INVALID_CONSUMER_INPUT', () => {
    try {
      validatePrepareConsumerSelectionInput({ taskId: 't-1', consumerIds: [] });
      throw new Error('should not reach');
    } catch (err) {
      expect((err as QualityTaskRouteError).code).toBe(
        QualityTaskRouteErrorCode.INVALID_CONSUMER_INPUT,
      );
    }
  });

  it('参数非法：含空字符串抛 INVALID_CONSUMER_INPUT', () => {
    expect(() =>
      validatePrepareConsumerSelectionInput({ taskId: 't-1', consumerIds: ['c1', ' '] }),
    ).toThrowError(QualityTaskRouteError);
  });
});

describe('createQualityTaskRouteService', () => {
  it('正常路径：listTasks 调用真 API 并返回结果', async () => {
    const payload: QualityTaskListResult = {
      items: [
        {
          id: 't-1',
          code: 'QC-001',
          kind: 'inspection',
          title: '来料检验',
          status: 'pending',
          assignee: 'alice',
          dueAt: '2025-01-01T00:00:00Z',
          updatedAt: '2025-01-01T00:00:00Z',
        },
      ],
      total: 1,
      page: 1,
      pageSize: 20,
    };
    const http = createMockHttp({
      get: vi.fn(async () => payload) as unknown as TypedHttpClient['get'],
    });
    const service = createQualityTaskRouteService(http);
    const res = await service.listTasks({ kind: 'inspection' });
    expect(res.total).toBe(1);
    expect(http.get).toHaveBeenCalledWith('/api/quality/task-route/tasks', {
      kind: 'inspection',
      status: undefined,
      keyword: undefined,
      page: 1,
      pageSize: 20,
    });
  });

  it('参数非法：listTasks 非法查询直接抛错且不调用 API', async () => {
    const http = createMockHttp();
    const service = createQualityTaskRouteService(http);
    await expect(
      service.listTasks({ page: 0 }),
    ).rejects.toBeInstanceOf(QualityTaskRouteError);
    expect(http.get).not.toHaveBeenCalled();
  });

  it('重复提交：相同 idempotencyKey 第二次抛 DUPLICATE_SUBMIT', async () => {
    const http = createMockHttp({
      post: vi.fn(async () => ({ taskId: 't-1', status: 'submitted' })) as unknown as TypedHttpClient['post'],
    });
    const service = createQualityTaskRouteService(http);
    const input = { taskId: 't-1', result: 'pass' as const, idempotencyKey: 'dup-key' };
    await service.submitInspectionResult(input);
    await expect(service.submitInspectionResult(input)).rejects.toMatchObject({
      code: QualityTaskRouteErrorCode.DUPLICATE_SUBMIT,
    });
    expect(http.post).toHaveBeenCalledTimes(1);
  });

  it('重复提交：相同 idempotencyKey 关闭案例第二次抛 DUPLICATE_SUBMIT', async () => {
    const http = createMockHttp({
      post: vi.fn(async () => ({ taskId: 't-2', status: 'closed' })) as unknown as TypedHttpClient['post'],
    });
    const service = createQualityTaskRouteService(http);
    const input = { taskId: 't-2', conclusion: 'done', idempotencyKey: 'close-dup' };
    await service.closeQualityCase(input);
    await expect(service.closeQualityCase(input)).rejects.toMatchObject({
      code: QualityTaskRouteErrorCode.DUPLICATE_SUBMIT,
    });
  });

  it('正常路径：prepareConsumerSelection 调用真 API', async () => {
    const http = createMockHttp({
      post: vi.fn(async () => ({
        taskId: 't-1',
        selectedConsumerIds: ['c1'],
      })) as unknown as TypedHttpClient['post'],
    });
    const service = createQualityTaskRouteService(http);
    const res = await service.prepareConsumerSelection({ taskId: 't-1', consumerIds: ['c1'] });
    expect(res.selectedConsumerIds).toEqual(['c1']);
    expect(http.post).toHaveBeenCalledWith('/api/quality/prepare-consumer-selection', {
      taskId: 't-1',
      consumerIds: ['c1'],
    });
  });

  it('API 失败：listTasks 包装为 API_FAILURE', async () => {
    const http = createMockHttp({
      get: vi.fn(async () => {
        throw new Error('network down');
      }) as unknown as TypedHttpClient['get'],
    });
    const service = createQualityTaskRouteService(http);
    await expect(service.listTasks({})).rejects.toMatchObject({
      code: QualityTaskRouteErrorCode.API_FAILURE,
    });
  });
});

describe('createIdempotencyKey', () => {
  it('正常路径：生成带前缀且唯一的键', () => {
    const a = createIdempotencyKey('insp');
    const b = createIdempotencyKey('insp');
    expect(a.startsWith('insp-')).toBe(true);
    expect(a).not.toBe(b);
  });

  it('参数非法：空前缀仍生成合法键（不抛错）', () => {
    const key = createIdempotencyKey('');
    expect(key.length).toBeGreaterThan(0);
  });

  it('重复调用：多次生成互不相同', () => {
    const keys = new Set(Array.from({ length: 50 }, () => createIdempotencyKey('k')));
    expect(keys.size).toBe(50);
  });
});
