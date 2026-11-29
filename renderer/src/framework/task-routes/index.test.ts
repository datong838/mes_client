import { describe, expect, it } from 'vitest';

import {
  TASK_ROUTE_COUNT,
  TaskRouteError,
  TaskRouteErrorCode,
  createTaskRoutes,
  getTaskRouteDefinitions,
  taskRoutes,
} from './index.js';

describe('task-routes 正常路径', () => {
  it('默认注册 13 条任务路由', () => {
    expect(TASK_ROUTE_COUNT).toBe(13);
    expect(getTaskRouteDefinitions()).toHaveLength(13);
    expect(taskRoutes.count()).toBe(13);
  });

  it('按岗位与工作区过滤', () => {
    const qaRoutes = taskRoutes.list({ role: 'qa' });
    expect(qaRoutes.map((r) => r.id)).toEqual(['task.review', 'task.verify']);

    const commonRoutes = taskRoutes.list({ workspace: 'common' });
    expect(commonRoutes).toHaveLength(4);
    expect(commonRoutes.every((r) => r.workspace === 'common')).toBe(true);
  });

  it('解析路径参数并反向构建路径', () => {
    const resolved = taskRoutes.resolve('/tasks/t-42/design');
    expect(resolved.route.id).toBe('task.design');
    expect(resolved.params).toEqual({ taskId: 't-42' });

    const path = taskRoutes.buildPath('workspace.common.handoff', {
      taskId: 't 42',
    });
    expect(path).toBe('/workspace/common/handoff/t%2042');
    expect(taskRoutes.resolve(path).route.id).toBe('workspace.common.handoff');
  });
});

describe('task-routes 参数非法', () => {
  it('拒绝非法路由定义', () => {
    const api = createTaskRoutes({ seed: false });
    expect(() => api.register(null)).toThrowError(TaskRouteError);
    expect(() =>
      api.register({ id: '', title: 'x', path: '/x', role: 'qa', workspace: 'shared' }),
    ).toThrowError(/id/);
    expect(() =>
      api.register({ id: 'a', title: 'x', path: 'x', role: 'qa', workspace: 'shared' }),
    ).toThrowError(/path/);
  });

  it('未知岗位/工作区返回明确错误码', () => {
    const api = createTaskRoutes({ seed: false });
    try {
      api.register({
        id: 'a',
        title: 'x',
        path: '/a',
        role: 'unknown',
        workspace: 'shared',
      });
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(TaskRouteError);
      expect((err as TaskRouteError).code).toBe(TaskRouteErrorCode.UNKNOWN_ROLE);
    }

    expect(() => api.list({ workspace: 'nope' as never })).toThrowError(
      TaskRouteError,
    );
  });

  it('未匹配路径与缺失参数报错', () => {
    expect(() => taskRoutes.resolve('/nope')).toThrowError(TaskRouteError);
    expect(() => taskRoutes.resolve('tasks')).toThrowError(TaskRouteError);
    expect(() => taskRoutes.buildPath('task.detail', {})).toThrowError(
      /taskId/,
    );
    expect(() => taskRoutes.get('missing.route')).toThrowError(TaskRouteError);
  });
});

describe('task-routes 重复提交（幂等）', () => {
  it('相同定义重复注册为幂等成功', () => {
    const api = createTaskRoutes({ seed: false });
    const def = {
      id: 'task.list',
      title: '任务列表',
      path: '/tasks',
      role: 'planner' as const,
      workspace: 'shared' as const,
      dependsOn: [],
    };
    const first = api.register(def);
    expect(first.idempotent).toBe(false);
    const second = api.register(def);
    expect(second.idempotent).toBe(true);
    expect(api.count()).toBe(1);
  });

  it('同 id 内容冲突报 DUPLICATE_CONFLICT', () => {
    const api = createTaskRoutes({ seed: false });
    api.register({
      id: 'task.list',
      title: '任务列表',
      path: '/tasks',
      role: 'planner',
      workspace: 'shared',
      dependsOn: [],
    });
    try {
      api.register({
        id: 'task.list',
        title: '另一个标题',
        path: '/tasks',
        role: 'planner',
        workspace: 'shared',
        dependsOn: [],
      });
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(TaskRouteError);
      expect((err as TaskRouteError).code).toBe(
        TaskRouteErrorCode.DUPLICATE_CONFLICT,
      );
    }
  });

  it('批量重复注册 13 条冻结路由保持幂等', () => {
    const api = createTaskRoutes();
    const results = api.registerMany(getTaskRouteDefinitions());
    expect(results).toHaveLength(13);
    expect(results.every((r) => r.idempotent)).toBe(true);
    expect(api.count()).toBe(13);
  });
});
