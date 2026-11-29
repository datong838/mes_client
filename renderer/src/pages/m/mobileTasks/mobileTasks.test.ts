import { describe, expect, it, vi } from 'vitest';
import {
  ERROR_CODES,
  createHttpMobileTasksApi,
  validateTaskId,
  type MobileTask,
  type MobileTasksApi,
} from './mobileTasks.js';

function makeTask(overrides: Partial<MobileTask> = {}): MobileTask {
  return {
    id: 't-1',
    title: '巡检设备',
    status: 'pending',
    assignee: 'alice',
    updatedAt: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('validateTaskId', () => {
  it('接受合法 ID 并去除空白', () => {
    expect(validateTaskId('  t-1  ')).toEqual({ ok: true, id: 't-1' });
  });

  it('拒绝空字符串与非字符串', () => {
    expect(validateTaskId('')).toMatchObject({ ok: false, code: ERROR_CODES.INVALID_ID });
    expect(validateTaskId(42)).toMatchObject({ ok: false, code: ERROR_CODES.INVALID_ID });
  });

  it('重复校验同一 ID 结果稳定（幂等）', () => {
    const first = validateTaskId('t-1');
    const second = validateTaskId('t-1');
    expect(first).toEqual(second);
  });
});

describe('createHttpMobileTasksApi', () => {
  it('正常路径：拉取任务列表', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ tasks: [makeTask()] })) as unknown as typeof fetch;
    const api: MobileTasksApi = createHttpMobileTasksApi('http://localhost:3000/', fetchImpl);
    const tasks = await api.listTasks();
    expect(tasks).toHaveLength(1);
    expect(tasks[0]?.id).toBe('t-1');
    expect(fetchImpl).toHaveBeenCalledWith('http://localhost:3000/api/tnet/mobile/tasks', expect.any(Object));
  });

  it('参数非法：completeTask 拒绝空 ID 且不发请求', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({})) as unknown as typeof fetch;
    const api = createHttpMobileTasksApi('http://localhost:3000', fetchImpl);
    await expect(api.completeTask('   ')).rejects.toThrow(ERROR_CODES.INVALID_ID);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('重复提交：同一 ID 两次调用均命中同一端点（幂等）', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse(makeTask({ status: 'done' }))) as unknown as typeof fetch;
    const api = createHttpMobileTasksApi('http://localhost:3000', fetchImpl);
    const first = await api.completeTask('t-1');
    const second = await api.completeTask('t-1');
    expect(first.status).toBe('done');
    expect(second.status).toBe('done');
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    const calls = (fetchImpl as unknown as { mock: { calls: unknown[][] } }).mock.calls;
    expect(calls[0]?.[0]).toBe('http://localhost:3000/api/tnet/mobile/tasks/t-1/complete');
    expect(calls[1]?.[0]).toBe('http://localhost:3000/api/tnet/mobile/tasks/t-1/complete');
  });

  it('网络错误：非 2xx 抛出 E_NETWORK', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({}, 500)) as unknown as typeof fetch;
    const api = createHttpMobileTasksApi('http://localhost:3000', fetchImpl);
    await expect(api.listTasks()).rejects.toThrow(ERROR_CODES.NETWORK);
  });
});
