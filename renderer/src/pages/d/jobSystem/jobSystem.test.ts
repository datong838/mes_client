import { describe, it, expect, vi } from 'vitest';
import {
  validateJobForm,
  buildJobPayload,
  buildIdempotencyKey,
  fetchJobList,
  createJobGrade,
  JOB_API_BASE,
  type HttpClient,
  type JobGrade,
} from './jobSystem.js';

function makeClient(overrides: Partial<Record<keyof HttpClient, unknown>> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 20 })),
    post: vi.fn(async () => ({ id: 'j1', code: 'JOB_ENG', name: '工程师', level: 5 })),
    ...overrides,
  } as HttpClient;
}

describe('validateJobForm', () => {
  it('正常路径：合法入参通过校验并归一化', () => {
    const res = validateJobForm({ code: ' job_eng ', name: ' 工程师 ', level: '5', description: ' 研发 ' });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.code).toBe('JOB_ENG');
      expect(res.data.name).toBe('工程师');
      expect(res.data.level).toBe(5);
      expect(res.data.description).toBe('研发');
    }
  });

  it('参数非法：编码/名称/职级分别返回错误码', () => {
    const badCode = validateJobForm({ code: '1bad', name: 'x', level: 1 });
    expect(badCode.ok).toBe(false);
    if (!badCode.ok) expect(badCode.error.code).toBe('INVALID_CODE');

    const badName = validateJobForm({ code: 'JOB_X', name: '   ', level: 1 });
    expect(badName.ok).toBe(false);
    if (!badName.ok) expect(badName.error.code).toBe('INVALID_NAME');

    const badLevel = validateJobForm({ code: 'JOB_X', name: 'x', level: 0 });
    expect(badLevel.ok).toBe(false);
    if (!badLevel.ok) expect(badLevel.error.code).toBe('INVALID_LEVEL');
  });

  it('重复提交：相同入参生成稳定幂等键', () => {
    const a = buildIdempotencyKey({ code: 'job_eng', name: '工程师', level: 5 });
    const b = buildIdempotencyKey({ code: ' JOB_ENG ', name: '工程师', level: '5' });
    expect(a).toBe(b);
    expect(a).toBe('job:JOB_ENG:5');
  });
});

describe('buildJobPayload', () => {
  it('正常路径：生成提交载荷', () => {
    const payload = buildJobPayload({ code: 'job_eng', name: ' 工程师 ', level: '5' });
    expect(payload).toEqual({ code: 'JOB_ENG', name: '工程师', level: 5, description: undefined });
  });

  it('参数非法：非数字职级转为 NaN 由校验拦截', () => {
    const res = validateJobForm({ code: 'JOB_X', name: 'x', level: 'abc' });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe('INVALID_LEVEL');
  });

  it('重复提交：载荷对同一输入幂等', () => {
    const p1 = buildJobPayload({ code: 'JOB_ENG', name: '工程师', level: 5 });
    const p2 = buildJobPayload({ code: 'job_eng', name: '工程师', level: '5' });
    expect(p1).toEqual(p2);
  });
});

describe('fetchJobList', () => {
  it('正常路径：调用真 API 并返回列表', async () => {
    const items: JobGrade[] = [{ id: 'j1', code: 'JOB_ENG', name: '工程师', level: 5 }];
    const client = makeClient({
      get: vi.fn(async () => ({ items, total: 1, page: 1, pageSize: 20 })),
    });
    const res = await fetchJobList(client, { keyword: 'eng' });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data.total).toBe(1);
    expect(client.get).toHaveBeenCalledWith(JOB_API_BASE, { keyword: 'eng', page: 1, pageSize: 20 });
  });

  it('参数非法：分页参数非法时回退默认值', async () => {
    const client = makeClient();
    await fetchJobList(client, { page: -1, pageSize: 0 });
    expect(client.get).toHaveBeenCalledWith(JOB_API_BASE, { keyword: '', page: 1, pageSize: 20 });
  });

  it('重复提交：多次请求互不影响且错误被捕获', async () => {
    const client = makeClient({
      get: vi.fn(async () => {
        throw { status: 500, message: 'boom' };
      }),
    });
    const r1 = await fetchJobList(client);
    const r2 = await fetchJobList(client);
    expect(r1.ok).toBe(false);
    expect(r2.ok).toBe(false);
    if (!r1.ok) expect(r1.error.code).toBe('NETWORK_ERROR');
  });
});

describe('createJobGrade', () => {
  it('正常路径：校验通过后 POST 真 API', async () => {
    const client = makeClient();
    const res = await createJobGrade(client, { code: 'job_eng', name: '工程师', level: 5 });
    expect(res.ok).toBe(true);
    expect(client.post).toHaveBeenCalledTimes(1);
    const [path, body] = (client.post as unknown as { mock: { calls: unknown[][] } }).mock.calls[0];
    expect(path).toBe(JOB_API_BASE);
    expect(body).toMatchObject({ code: 'JOB_ENG', name: '工程师', level: 5, idempotencyKey: 'job:JOB_ENG:5' });
  });

  it('参数非法：不发起请求直接返回错误码', async () => {
    const client = makeClient();
    const res = await createJobGrade(client, { code: 'bad code', name: '', level: 0 });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe('INVALID_CODE');
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交：409 冲突映射为 DUPLICATE_CODE', async () => {
    const client = makeClient({
      post: vi.fn(async () => {
        throw { status: 409, message: 'conflict' };
      }),
    });
    const res = await createJobGrade(client, { code: 'JOB_ENG', name: '工程师', level: 5 });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe('DUPLICATE_CODE');
  });
});
