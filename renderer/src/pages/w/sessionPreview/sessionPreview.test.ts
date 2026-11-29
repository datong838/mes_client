import { describe, expect, it, vi } from 'vitest';
import {
  SessionPreviewErrorCode,
  advanceTask,
  loadSessionPreview,
  submitKey,
  validateAction,
  validateSessionId,
  type ApiResponse,
  type SessionPreview,
  type TypedHttpClient,
} from './sessionPreview.js';

function makeClient(overrides: Partial<Record<keyof TypedHttpClient, unknown>> = {}): TypedHttpClient {
  return {
    get: vi.fn(async () => ({ ok: true, status: 200, data: undefined }) as ApiResponse<unknown>),
    post: vi.fn(async () => ({ ok: true, status: 200, data: undefined }) as ApiResponse<unknown>),
    ...overrides,
  } as TypedHttpClient;
}

const samplePreview: SessionPreview = {
  session: { id: 'sess-1', name: '会话一', taskCount: 1, updatedAt: '2024-01-01T00:00:00Z' },
  tasks: [
    {
      id: 'task-1',
      title: '生成工单',
      status: 'pending',
      nextStep: '开始生产',
      nextAction: 'start',
      updatedAt: '2024-01-01T00:00:00Z',
    },
  ],
} as unknown as SessionPreview;

describe('validateSessionId', () => {
  it('接受合法 sessionId', () => {
    expect(validateSessionId('sess-1')).toBeNull();
  });

  it('拒绝非法 sessionId', () => {
    const err = validateSessionId('bad id!');
    expect(err?.code).toBe(SessionPreviewErrorCode.INVALID_SESSION_ID);
  });

  it('拒绝非字符串', () => {
    expect(validateSessionId(123)?.code).toBe(SessionPreviewErrorCode.INVALID_SESSION_ID);
  });
});

describe('validateAction', () => {
  it('接受合法 action', () => {
    expect(validateAction('start')).toBeNull();
  });

  it('拒绝大写开头 action', () => {
    expect(validateAction('Start')?.code).toBe(SessionPreviewErrorCode.INVALID_ACTION);
  });

  it('拒绝空 action', () => {
    expect(validateAction('')?.code).toBe(SessionPreviewErrorCode.INVALID_ACTION);
  });
});

describe('loadSessionPreview', () => {
  it('正常路径返回数据', async () => {
    const client = makeClient({
      get: vi.fn(async () => ({ ok: true, status: 200, data: samplePreview })),
    });
    const result = await loadSessionPreview(client, 'sess-1');
    expect(result.error).toBeUndefined();
    expect(result.data?.session.id).toBe('sess-1');
    expect(client.get).toHaveBeenCalledWith('/api/tnet/page/session-preview', { sessionId: 'sess-1' });
  });

  it('参数非法时不发请求', async () => {
    const client = makeClient();
    const result = await loadSessionPreview(client, 'bad id!');
    expect(result.error?.code).toBe(SessionPreviewErrorCode.INVALID_SESSION_ID);
    expect(client.get).not.toHaveBeenCalled();
  });

  it('接口异常返回 API_ERROR', async () => {
    const client = makeClient({
      get: vi.fn(async () => ({ ok: false, status: 500, error: { code: 'E', message: 'boom' } })),
    });
    const result = await loadSessionPreview(client, 'sess-1');
    expect(result.error?.code).toBe(SessionPreviewErrorCode.API_ERROR);
    expect(result.error?.message).toBe('boom');
  });
});

describe('advanceTask', () => {
  it('正常路径返回更新后的任务', async () => {
    const updated = { ...samplePreview.tasks[0], status: 'running' as const };
    const client = makeClient({
      post: vi.fn(async () => ({ ok: true, status: 200, data: { task: updated } })),
    });
    const result = await advanceTask(client, 'sess-1', 'task-1', 'start');
    expect(result.error).toBeUndefined();
    expect(result.data?.task.status).toBe('running');
    expect(client.post).toHaveBeenCalledWith('/api/tnet/page/session-preview/advance', {
      sessionId: 'sess-1',
      taskId: 'task-1',
      action: 'start',
    });
  });

  it('参数非法时不发请求', async () => {
    const client = makeClient();
    const result = await advanceTask(client, 'sess-1', 'task-1', 'Bad Action');
    expect(result.error?.code).toBe(SessionPreviewErrorCode.INVALID_ACTION);
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交使用相同幂等键', () => {
    const k1 = submitKey('sess-1', 'task-1', 'start');
    const k2 = submitKey('sess-1', 'task-1', 'start');
    const k3 = submitKey('sess-1', 'task-1', 'retry');
    expect(k1).toBe(k2);
    expect(k1).not.toBe(k3);
  });
});
