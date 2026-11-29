import { describe, expect, it } from 'vitest';
import {
  createWorkbenchHomeModule,
  WorkbenchErrorCode,
  type Clock,
  type WorkbenchAction,
  type WorkspaceSession,
} from './index.js';

const fixedClock: Clock = {
  now: () => new Date('2024-01-01T00:00:00.000Z'),
};

function makeAction(overrides: Partial<WorkbenchAction> = {}): WorkbenchAction {
  return {
    id: 'act-1',
    label: '新建工单',
    domain: 'TNET',
    route: '/tnet/work-orders/new',
    enabled: true,
    ...overrides,
  };
}

function makeSession(overrides: Partial<WorkspaceSession> = {}): WorkspaceSession {
  return {
    sessionId: 'sess-1',
    workspaceId: 'ws-public',
    title: '跨岗公共工作区',
    participants: ['u1', 'u2'],
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('T-F1-workbench-home', () => {
  it('正常路径：新增动作与会话后首页聚合返回', () => {
    const { handler } = createWorkbenchHomeModule(fixedClock);

    const addAction = handler.addAction({ userId: 'u1', action: makeAction() });
    expect(addAction.ok).toBe(true);
    expect(addAction.data?.id).toBe('act-1');

    const openSession = handler.openSession({ userId: 'u1', session: makeSession() });
    expect(openSession.ok).toBe(true);
    expect(openSession.data?.sessionId).toBe('sess-1');

    const home = handler.getHome({ userId: 'u1' });
    expect(home.ok).toBe(true);
    expect(home.data?.userId).toBe('u1');
    expect(home.data?.actions).toHaveLength(1);
    expect(home.data?.sessions).toHaveLength(1);
    expect(home.data?.generatedAt).toBe('2024-01-01T00:00:00.000Z');
  });

  it('参数非法：userId 为空返回 INVALID_INPUT', () => {
    const { handler } = createWorkbenchHomeModule(fixedClock);

    const home = handler.getHome({ userId: '   ' });
    expect(home.ok).toBe(false);
    expect(home.error?.code).toBe(WorkbenchErrorCode.INVALID_INPUT);

    const badAction = handler.addAction({
      userId: 'u1',
      action: makeAction({ route: '' }),
    });
    expect(badAction.ok).toBe(false);
    expect(badAction.error?.code).toBe(WorkbenchErrorCode.INVALID_INPUT);

    const badSession = handler.openSession({
      userId: 'u1',
      session: makeSession({ participants: [''] }),
    });
    expect(badSession.ok).toBe(false);
    expect(badSession.error?.code).toBe(WorkbenchErrorCode.INVALID_INPUT);
  });

  it('重复提交：同 id 动作与会话幂等返回', () => {
    const { handler } = createWorkbenchHomeModule(fixedClock);

    const first = handler.addAction({ userId: 'u1', action: makeAction() });
    const second = handler.addAction({ userId: 'u1', action: makeAction() });
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(second.data?.id).toBe(first.data?.id);

    const s1 = handler.openSession({ userId: 'u1', session: makeSession() });
    const s2 = handler.openSession({ userId: 'u1', session: makeSession() });
    expect(s1.ok).toBe(true);
    expect(s2.ok).toBe(true);
    expect(s2.data?.sessionId).toBe(s1.data?.sessionId);

    const home = handler.getHome({ userId: 'u1' });
    expect(home.data?.actions).toHaveLength(1);
    expect(home.data?.sessions).toHaveLength(1);
  });

  it('重复提交：同 id 但内容冲突返回 DUPLICATE_ACTION', () => {
    const { handler } = createWorkbenchHomeModule(fixedClock);

    handler.addAction({ userId: 'u1', action: makeAction() });
    const conflict = handler.addAction({
      userId: 'u1',
      action: makeAction({ label: '另一个动作' }),
    });
    expect(conflict.ok).toBe(false);
    expect(conflict.error?.code).toBe(WorkbenchErrorCode.DUPLICATE_ACTION);
  });
});
