import { describe, expect, it, vi } from 'vitest';
import {
  ReportingError,
  ReportingErrorCode,
  createReportingHandler,
  createReportingRepo,
  createReportingService,
  validateCreateJobInput,
  validateListQuery,
  type ApiClient,
  type ApiResponse,
  type CreateJobInput,
  type JobRecord,
  type ReportingListResult,
} from './reporting.js';

function makeJob(overrides: Partial<JobRecord> = {}): JobRecord {
  return {
    id: 'job-1',
    jobId: '2026-11-26',
    jobName: '2026-11-26 产出批次',
    status: 'generated',
    outputKg: 4192.77,
    outputPcs: 10496,
    recordCount: 12,
    workerCount: 5,
    generatedAt: '2026-11-26',
    ...overrides,
  };
}

function makeApiClient(overrides: Partial<Record<keyof ApiClient, unknown>> = {}): ApiClient {
  const listResult: ReportingListResult = {
    items: [makeJob()],
    total: 1,
    page: 1,
    pageSize: 20,
  };
  return {
    get: vi.fn(async <T>(): Promise<ApiResponse<T>> => ({
      ok: true,
      status: 200,
      data: listResult as unknown as T,
    })),
    post: vi.fn(async <T>(): Promise<ApiResponse<T>> => ({
      ok: true,
      status: 201,
      data: makeJob() as unknown as T,
    })),
    ...overrides,
  } as unknown as ApiClient;
}

const validInput: CreateJobInput = { date: '2026-11-26' };

describe('validateCreateJobInput', () => {
  it('正常路径：合法日期通过', () => {
    expect(validateCreateJobInput({ date: ' 2026-11-26 ' })).toEqual({ date: '2026-11-26' });
  });

  it('参数非法：日期格式不对抛 INVALID_INPUT', () => {
    try {
      validateCreateJobInput({ date: '2026/11/26' });
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(ReportingError);
      expect((err as ReportingError).code).toBe(ReportingErrorCode.INVALID_INPUT);
    }
  });

  it('参数非法：空日期抛 INVALID_INPUT', () => {
    expect(() => validateCreateJobInput({ date: '  ' })).toThrowError(ReportingError);
  });
});

describe('validateListQuery', () => {
  it('正常路径: 默认分页与状态过滤', () => {
    const q = validateListQuery({ page: 2, pageSize: 10, status: 'done', keyword: ' WO ' });
    expect(q).toEqual({ page: 2, pageSize: 10, status: 'done', keyword: 'WO' });
  });

  it('参数非法: pageSize 越界抛 INVALID_INPUT', () => {
    try {
      validateListQuery({ page: 1, pageSize: 999 });
      throw new Error('should not reach');
    } catch (err) {
      expect((err as ReportingError).code).toBe(ReportingErrorCode.INVALID_INPUT);
    }
  });

  it('参数非法: status 非法值抛 INVALID_INPUT', () => {
    try {
      validateListQuery({ page: 1, pageSize: 20, status: 'unknown' });
      throw new Error('should not reach');
    } catch (err) {
      expect((err as ReportingError).code).toBe(ReportingErrorCode.INVALID_INPUT);
    }
  });
});

describe('createReportingHandler', () => {
  it('正常路径: 列表与生成批次均走真 API 客户端', async () => {
    const api = makeApiClient();
    const handler = createReportingHandler(createReportingService(createReportingRepo(api)));

    const list = await handler.handleList({ page: 1, pageSize: 20 });
    expect(list.total).toBe(1);
    expect(api.get).toHaveBeenCalledTimes(1);

    const created = await handler.handleSubmit(validInput);
    expect(created.id).toBe('job-1');
    expect(api.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法: handler 拒绝非法入参且不触达 API', async () => {
    const api = makeApiClient();
    const handler = createReportingHandler(createReportingService(createReportingRepo(api)));

    await expect(handler.handleSubmit({ date: 'bad' })).rejects.toMatchObject({
      code: ReportingErrorCode.INVALID_INPUT,
    });
    expect(api.post).not.toHaveBeenCalled();
  });

  it('重复提交: 同一日期第二次抛 DUPLICATE_SUBMIT 且只调用一次 API', async () => {
    const api = makeApiClient();
    const handler = createReportingHandler(createReportingService(createReportingRepo(api)));

    await handler.handleSubmit(validInput);
    await expect(handler.handleSubmit(validInput)).rejects.toMatchObject({
      code: ReportingErrorCode.DUPLICATE_SUBMIT,
    });
    expect(api.post).toHaveBeenCalledTimes(1);
  });
});

describe('createReportingRepo', () => {
  it('正常路径: 服务端失败（ok=false）映射为 SERVER_ERROR', async () => {
    const api = makeApiClient({
      post: vi.fn(async <T>(): Promise<ApiResponse<T>> => ({
        ok: false,
        status: 500,
        error: { code: 'INTERNAL', message: 'boom' },
      })),
    });
    const repo = createReportingRepo(api);
    await expect(repo.create(validInput)).rejects.toMatchObject({
      code: ReportingErrorCode.SERVER_ERROR,
    });
  });

  it('裸对象（服务端直接返回 jobId）也能被识别为成功', async () => {
    const api = makeApiClient({
      post: vi.fn(async () => ({
        jobId: 'OUT-2026-11-26',
        date: '2026-11-26',
        recordCount: 12,
        status: 'generated',
      })),
    });
    const repo = createReportingRepo(api);
    const created = await repo.create(validInput);
    expect(created.jobId).toBe('OUT-2026-11-26');
    expect(created.recordCount).toBe(12);
  });

  it('参数非法: 服务端 500 映射为 SERVER_ERROR（列表）', async () => {
    const api = makeApiClient({
      get: vi.fn(async <T>(): Promise<ApiResponse<T>> => ({
        ok: false,
        status: 500,
        error: { code: 'INTERNAL', message: 'boom' },
      })),
    });
    const repo = createReportingRepo(api);
    await expect(repo.list({ page: 1, pageSize: 20 })).rejects.toMatchObject({
      code: ReportingErrorCode.SERVER_ERROR,
    });
  });

  it('重复提交: 服务端失败后释放幂等锁允许重试', async () => {
    let attempt = 0;
    const api = makeApiClient({
      post: vi.fn(async <T>(): Promise<ApiResponse<T>> => {
        attempt += 1;
        if (attempt === 1) {
          return { ok: false, status: 500, error: { code: 'INTERNAL', message: 'boom' } };
        }
        return { ok: true, status: 201, data: makeJob() as unknown as T };
      }),
    });
    const service = createReportingService(createReportingRepo(api));

    await expect(service.submit(validInput)).rejects.toMatchObject({
      code: ReportingErrorCode.SERVER_ERROR,
    });
    const created = await service.submit(validInput);
    expect(created.id).toBe('job-1');
    expect(api.post).toHaveBeenCalledTimes(2);
  });
});
