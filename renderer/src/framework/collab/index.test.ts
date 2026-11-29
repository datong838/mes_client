import { describe, expect, it } from 'vitest';
import {
  CollabErrorCode,
  CollabHandler,
  InMemoryCollabRepo,
  createCollabHandler,
} from './index.js';

function setup(): CollabHandler {
  return createCollabHandler(new InMemoryCollabRepo());
}

function createSession(handler: CollabHandler): void {
  const res = handler.createSession({
    id: 's1',
    title: '跨岗公共工作区',
    ownerId: 'u-owner',
    ownerName: 'Owner',
    now: 1000,
  });
  expect(res.ok).toBe(true);
}

describe('collab session', () => {
  it('正常路径：创建会话并加入参与者', () => {
    const handler = setup();
    createSession(handler);

    const join = handler.joinSession({
      sessionId: 's1',
      participantId: 'u-editor',
      participantName: 'Editor',
      role: 'editor',
      now: 2000,
    });
    expect(join.ok).toBe(true);
    if (!join.ok) return;
    expect(join.data.participants).toHaveLength(2);
    expect(join.data.status).toBe('open');
  });

  it('参数非法：缺少 title 返回 INVALID_ARGUMENT', () => {
    const handler = setup();
    const res = handler.createSession({
      id: 's1',
      ownerId: 'u-owner',
      ownerName: 'Owner',
    });
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.code).toBe(CollabErrorCode.INVALID_ARGUMENT);
  });

  it('重复提交：重复创建同一会话返回 CONFLICT', () => {
    const handler = setup();
    createSession(handler);
    const again = handler.createSession({
      id: 's1',
      title: 'dup',
      ownerId: 'u-owner',
      ownerName: 'Owner',
    });
    expect(again.ok).toBe(false);
    if (again.ok) return;
    expect(again.code).toBe(CollabErrorCode.CONFLICT);
  });
});

describe('collab workspace', () => {
  it('正常路径：写入工作区并读取', () => {
    const handler = setup();
    createSession(handler);

    const put = handler.putWorkspace({
      sessionId: 's1',
      actorId: 'u-owner',
      key: 'shared.doc',
      value: { text: 'hello' },
      requestId: 'req-1',
      now: 3000,
    });
    expect(put.ok).toBe(true);
    if (!put.ok) return;
    expect(put.data.version).toBe(1);

    const got = handler.getWorkspace({ sessionId: 's1', key: 'shared.doc' });
    expect(got.ok).toBe(true);
    if (!got.ok) return;
    expect(got.data).toMatchObject({ key: 'shared.doc', version: 1 });
  });

  it('参数非法：空 key 返回 INVALID_ARGUMENT', () => {
    const handler = setup();
    createSession(handler);
    const res = handler.putWorkspace({
      sessionId: 's1',
      actorId: 'u-owner',
      key: '   ',
      value: 1,
      requestId: 'req-x',
    });
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.code).toBe(CollabErrorCode.INVALID_ARGUMENT);
  });

  it('重复提交：同一 requestId 幂等返回首次结果', () => {
    const handler = setup();
    createSession(handler);

    const first = handler.putWorkspace({
      sessionId: 's1',
      actorId: 'u-owner',
      key: 'shared.doc',
      value: 'v1',
      requestId: 'req-1',
      now: 3000,
    });
    expect(first.ok).toBe(true);

    const second = handler.putWorkspace({
      sessionId: 's1',
      actorId: 'u-owner',
      key: 'shared.doc',
      value: 'v2',
      requestId: 'req-1',
      now: 4000,
    });
    expect(second.ok).toBe(true);
    if (!first.ok || !second.ok) return;
    expect(second.data).toEqual(first.data);
    expect(second.data.version).toBe(1);
  });
});
