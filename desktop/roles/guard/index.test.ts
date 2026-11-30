import { describe, expect, it, vi } from 'vitest';
import {
  Guard,
  createGuard,
  type PermissionSnapshot,
  type PermissionSource,
} from './index.js';

function snapshot(overrides: Partial<PermissionSnapshot> = {}): PermissionSnapshot {
  return {
    version: 'v1',
    subjectId: 'u-1',
    routes: ['tnet.iam.users'],
    actions: ['tnet.iam.users.delete'],
    ...overrides,
  };
}

function sourceOf(initial: PermissionSnapshot): PermissionSource & {
  set(next: PermissionSnapshot): void;
  calls: number;
} {
  let current = initial;
  const source = {
    calls: 0,
    fetchSnapshot: async (): Promise<PermissionSnapshot> => {
      source.calls += 1;
      return current;
    },
    set(next: PermissionSnapshot): void {
      current = next;
    },
  };
  return source;
}

describe('Guard 正常路径', () => {
  it('加载快照后放行已授予的路由与动作', async () => {
    const source = sourceOf(snapshot());
    const guard = createGuard(source);
    await guard.refresh();

    expect(guard.checkRoute({ context: { subjectId: 'u-1' }, route: 'tnet.iam.users' })).toEqual({
      allowed: true,
    });
    expect(
      guard.checkAction({ context: { subjectId: 'u-1' }, action: 'tnet.iam.users.delete' }),
    ).toEqual({ allowed: true });
  });

  it('未授予的路由/动作被拒绝并给出错误码', async () => {
    const guard = new Guard(sourceOf(snapshot()));
    await guard.refresh();

    const routeDecision = guard.checkRoute({ context: { subjectId: 'u-1' }, route: 'tnet.iam.roles' });
    expect(routeDecision.allowed).toBe(false);
    if (!routeDecision.allowed) {
      expect(routeDecision.code).toBe('ROUTE_DENIED');
    }

    const actionDecision = guard.checkAction({
      context: { subjectId: 'u-1' },
      action: 'tnet.iam.users.create',
    });
    expect(actionDecision.allowed).toBe(false);
    if (!actionDecision.allowed) {
      expect(actionDecision.code).toBe('ACTION_DENIED');
    }
  });

  it('撤权后刷新快照即时生效，并通知监听者', async () => {
    const source = sourceOf(snapshot());
    const guard = createGuard(source);
    await guard.refresh();

    const listener = vi.fn();
    guard.onChange(listener);

    source.set(snapshot({ version: 'v2', routes: [], actions: [] }));
    await guard.refresh();

    expect(listener).toHaveBeenCalledTimes(1);
    const decision = guard.checkRoute({ context: { subjectId: 'u-1' }, route: 'tnet.iam.users' });
    expect(decision.allowed).toBe(false);
    if (!decision.allowed) {
      expect(decision.code).toBe('ROUTE_DENIED');
    }
  });

  it('版本号未变化时不重复通知', async () => {
    const source = sourceOf(snapshot());
    const guard = createGuard(source);
    await guard.refresh();
    const listener = vi.fn();
    guard.onChange(listener);
    await guard.refresh();
    expect(listener).not.toHaveBeenCalled();
  });
});

describe('Guard 参数非法', () => {
  it('空路由/空动作被拒绝', async () => {
    const guard = createGuard(sourceOf(snapshot()));
    await guard.refresh();

    const routeDecision = guard.checkRoute({ context: { subjectId: 'u-1' }, route: '' });
    expect(routeDecision.allowed).toBe(false);
    if (!routeDecision.allowed) {
      expect(routeDecision.code).toBe('ROUTE_DENIED');
    }

    const actionDecision = guard.checkAction({ context: { subjectId: 'u-1' }, action: '' });
    expect(actionDecision.allowed).toBe(false);
    if (!actionDecision.allowed) {
      expect(actionDecision.code).toBe('ACTION_DENIED');
    }
  });

  it('缺少主体或主体不匹配被拒绝', async () => {
    const guard = createGuard(sourceOf(snapshot()));
    await guard.refresh();

    const missing = guard.checkRoute({
      context: { subjectId: '' },
      route: 'tnet.iam.users',
    });
    expect(missing.allowed).toBe(false);
    if (!missing.allowed) {
      expect(missing.code).toBe('NOT_AUTHENTICATED');
    }

    const mismatch = guard.checkAction({
      context: { subjectId: 'u-2' },
      action: 'tnet.iam.users.delete',
    });
    expect(mismatch.allowed).toBe(false);
    if (!mismatch.allowed) {
      expect(mismatch.code).toBe('SUBJECT_MISMATCH');
    }
  });

  it('快照未加载时判定为 SNAPSHOT_UNAVAILABLE', () => {
    const guard = createGuard(sourceOf(snapshot()));
    const decision = guard.checkRoute({ context: { subjectId: 'u-1' }, route: 'tnet.iam.users' });
    expect(decision.allowed).toBe(false);
    if (!decision.allowed) {
      expect(decision.code).toBe('SNAPSHOT_UNAVAILABLE');
    }
  });

  it('非法快照被拒绝加载', async () => {
    const badSource: PermissionSource = {
      fetchSnapshot: async () => ({ version: '', subjectId: null, routes: [], actions: [] }),
    };
    const guard = createGuard(badSource);
    await expect(guard.refresh()).rejects.toThrow(TypeError);
  });
});

describe('Guard 重复提交/幂等', () => {
  it('并发 refresh 共享同一在途请求', async () => {
    const source = sourceOf(snapshot());
    const guard = createGuard(source);
    const [a, b] = await Promise.all([guard.refresh(), guard.refresh()]);
    expect(source.calls).toBe(1);
    expect(a.version).toBe('v1');
    expect(b.version).toBe('v1');
  });

  it('重复判定结果稳定且无副作用', async () => {
    const guard = createGuard(sourceOf(snapshot()));
    await guard.refresh();
    const first = guard.checkAction({
      context: { subjectId: 'u-1' },
      action: 'tnet.iam.users.delete',
    });
    const second = guard.checkAction({
      context: { subjectId: 'u-1' },
      action: 'tnet.iam.users.delete',
    });
    expect(first).toEqual(second);
    expect(first).toEqual({ allowed: true });
  });

  it('取消订阅后不再收到通知', async () => {
    const source = sourceOf(snapshot());
    const guard = createGuard(source);
    await guard.refresh();
    const listener = vi.fn();
    const unsubscribe = guard.onChange(listener);
    unsubscribe();
    source.set(snapshot({ version: 'v2' }));
    await guard.refresh();
    expect(listener).not.toHaveBeenCalled();
  });
});
