import { describe, expect, it, vi } from 'vitest';
import {
  DesktopStore,
  StateError,
  createDesktopStore,
} from './store.js';

describe('DesktopStore', () => {
  it('正常路径：设置租户/岗位/任务并通知订阅者', () => {
    const store = createDesktopStore();
    const listener = vi.fn();
    store.subscribe(listener);

    store.setTenant({ tenantId: 't-1', tenantName: '租户一' });
    store.setPost({ postId: 'p-1', postName: '收银岗' });
    const state = store.setTask({ taskId: 'task-1', title: '盘点任务' });

    expect(state.tenant).toEqual({ tenantId: 't-1', tenantName: '租户一' });
    expect(state.post).toEqual({ postId: 'p-1', postName: '收银岗', tenantId: 't-1' });
    expect(state.task).toEqual({
      taskId: 'task-1',
      title: '盘点任务',
      tenantId: 't-1',
      postId: 'p-1',
    });
    expect(state.revision).toBe(3);
    expect(listener).toHaveBeenCalledTimes(3);
  });

  it('参数非法：空 id / 非字符串 / 未设租户即设岗位', () => {
    const store = new DesktopStore();

    expect(() => store.setTenant({ tenantId: '', tenantName: 'x' })).toThrow(StateError);
    expect(() => store.setTenant({ tenantId: 't-1', tenantName: '   ' })).toThrow(StateError);
    expect(() =>
      store.setTenant({ tenantId: 123 as unknown as string, tenantName: 'x' }),
    ).toThrow(StateError);

    try {
      store.setPost({ postId: 'p-1', postName: '岗' });
      throw new Error('should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(StateError);
      expect((err as StateError).code).toBe('TENANT_REQUIRED');
    }

    store.setTenant({ tenantId: 't-1', tenantName: '租户' });
    try {
      store.setTask({ taskId: 'task-1', title: '任务' });
      throw new Error('should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(StateError);
      expect((err as StateError).code).toBe('POST_NOT_IN_TENANT');
    }
  });

  it('重复提交（幂等）：相同上下文不产生新快照、不重复通知', () => {
    const store = createDesktopStore();
    const listener = vi.fn();
    store.subscribe(listener);

    const first = store.setTenant({ tenantId: 't-1', tenantName: '租户' });
    const second = store.setTenant({ tenantId: 't-1', tenantName: '租户' });
    expect(second).toBe(first);
    expect(second.revision).toBe(1);

    store.setPost({ postId: 'p-1', postName: '岗' });
    const postAgain = store.setPost({ postId: 'p-1', postName: '岗' });
    expect(postAgain.revision).toBe(2);

    store.setTask({ taskId: 'task-1', title: '任务' });
    const taskAgain = store.setTask({ taskId: 'task-1', title: '任务' });
    expect(taskAgain.revision).toBe(3);

    expect(listener).toHaveBeenCalledTimes(3);
  });

  it('切换租户会清空岗位与任务上下文', () => {
    const store = createDesktopStore();
    store.setTenant({ tenantId: 't-1', tenantName: '租户一' });
    store.setPost({ postId: 'p-1', postName: '岗' });
    store.setTask({ taskId: 'task-1', title: '任务' });

    const state = store.setTenant({ tenantId: 't-2', tenantName: '租户二' });
    expect(state.tenant?.tenantId).toBe('t-2');
    expect(state.post).toBeNull();
    expect(state.task).toBeNull();
  });

  it('取消订阅后不再收到通知', () => {
    const store = createDesktopStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.setTenant({ tenantId: 't-1', tenantName: '租户' });
    unsubscribe();
    store.setPost({ postId: 'p-1', postName: '岗' });
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
