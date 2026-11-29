import { describe, expect, it, vi } from 'vitest';
import {
  ExecutionError,
  buildExecutionPayload,
  buildIdempotencyKey,
  createExecutionRepo,
  loadExecutions,
  normalizeExecutionRecord,
  submitExecution,
  validateExecutionInput,
  validateListQuery,
  type ExecutionInput,
  type ExecutionRecord,
  type HttpClient,
} from './execution.js';

function makeRecord(overrides: Partial<ExecutionRecord> = {}): ExecutionRecord {
  return {
    id: 'exec-1',
    taskId: 'T-D-execution',
    operator: 'alice',
    status: 'pending',
    note: '',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeHttp(record: ExecutionRecord): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [record], total: 1, page: 1, pageSize: 20 })),
    post: vi.fn(async () => record),
  } as unknown as HttpClient;
}

describe('validateExecutionInput', () => {
  it('正常路径：合法入参被 trim 后返回', () => {
    const out = validateExecutionInput({ taskId: '  T-D-execution ', operator: ' alice ', note: ' ok ' });
    expect(out).toEqual({ taskId: 'T-D-execution', operator: 'alice', note: 'ok' });
  });

  it('参数非法：taskId 为空抛 INVALID_TASK_ID', () => {
    expect(() => validateExecutionInput({ taskId: '   ', operator: 'alice' })).toThrowError(ExecutionError);
    try {
      validateExecutionInput({ taskId: '', operator: 'alice' });
    } catch (err) {
      expect((err as ExecutionError).code).toBe('INVALID_TASK_ID');
    }
  });

  it('参数非法：operator 缺失抛 INVALID_OPERATOR', () => {
    try {
      validateExecutionInput({ taskId: 'T-1', operator: '' });
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(ExecutionError);
      expect((err as ExecutionError).code).toBe('INVALID_OPERATOR');
    }
  });

  it('参数非法：note 超长抛 INVALID_NOTE', () => {
    try {
      validateExecutionInput({ taskId: 'T-1', operator: 'alice', note: 'x'.repeat(501) });
      throw new Error('should not reach');
    } catch (err) {
      expect((err as ExecutionError).code).toBe('INVALID_NOTE');
    }
  });
});

describe('validateListQuery', () => {
  it('正常路径：默认分页', () => {
    expect(validateListQuery({})).toEqual({ taskId: undefined, status: undefined, page: 1, pageSize: 20 });
  });

  it('参数非法：pageSize 越界', () => {
    try {
      validateListQuery({ pageSize: 999 });
      throw new Error('should not reach');
    } catch (err) {
      expect((err as ExecutionError).code).toBe('INVALID_QUERY');
    }
  });

  it('参数非法：status 不在枚举内', () => {
    try {
      validateListQuery({ status: 'unknown' as never });
      throw new Error('should not reach');
    } catch (err) {
      expect((err as ExecutionError).code).toBe('INVALID_QUERY');
    }
  });
});

describe('submitExecution', () => {
  const input: ExecutionInput = { taskId: 'T-D-execution', operator: 'alice', note: 'first' };

  it('正常路径：调用 repo.create 并返回记录', async () => {
    const record = makeRecord();
    const http = makeHttp(record);
    const repo = createExecutionRepo(http);
    const out = await submitExecution(input, { repo });
    expect(out).toEqual(record);
    expect(http.post).toHaveBeenCalledTimes(1);
    expect(http.post).toHaveBeenCalledWith('/tnet/execution', buildExecutionPayload(input));
  });

  it('参数非法：不触达 repo', async () => {
    const http = makeHttp(makeRecord());
    const repo = createExecutionRepo(http);
    await expect(submitExecution({ taskId: '', operator: 'alice' }, { repo })).rejects.toMatchObject({
      code: 'INVALID_TASK_ID',
    });
    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交：相同幂等键抛 DUPLICATE_SUBMIT 且只发一次请求', async () => {
    const http = makeHttp(makeRecord());
    const repo = createExecutionRepo(http);
    const submittedKeys = new Set<string>();
    await submitExecution(input, { repo, submittedKeys });
    await expect(submitExecution(input, { repo, submittedKeys })).rejects.toMatchObject({
      code: 'DUPLICATE_SUBMIT',
    });
    expect(http.post).toHaveBeenCalledTimes(1);
    expect(submittedKeys.has(buildIdempotencyKey(input))).toBe(true);
  });
});

describe('loadExecutions / normalize', () => {
  it('正常路径：列表归一化', async () => {
    const record = makeRecord();
    const repo = createExecutionRepo(makeHttp(record));
    const out = await loadExecutions({ page: 1, pageSize: 20 }, repo);
    expect(out.items).toHaveLength(1);
    expect(out.items[0]?.id).toBe('exec-1');
  });

  it('参数非法：page 为 0 抛 INVALID_QUERY', async () => {
    const repo = createExecutionRepo(makeHttp(makeRecord()));
    await expect(loadExecutions({ page: 0 }, repo)).rejects.toMatchObject({ code: 'INVALID_QUERY' });
  });

  it('重复提交：列表查询幂等（多次调用结果一致）', async () => {
    const repo = createExecutionRepo(makeHttp(makeRecord()));
    const a = await loadExecutions({}, repo);
    const b = await loadExecutions({}, repo);
    expect(a).toEqual(b);
  });

  it('响应非法：缺 id 抛 BAD_RESPONSE', () => {
    expect(() => normalizeExecutionRecord({ taskId: 'T-1' })).toThrowError(ExecutionError);
    try {
      normalizeExecutionRecord({ taskId: 'T-1' });
    } catch (err) {
      expect((err as ExecutionError).code).toBe('BAD_RESPONSE');
    }
  });
});
