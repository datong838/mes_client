import { describe, expect, it } from 'vitest';

import {
  InMemoryTodoSearchRepo,
  TodoSearchErrorCode,
  createTodoSearchModule,
  type SharedBridge,
  type SharedSearchRecord,
} from './index.js';

function makeBridge(records: readonly SharedSearchRecord[] = []): SharedBridge {
  let tick = 0;
  return {
    now(): string {
      tick += 1;
      return new Date(Date.UTC(2024, 0, 1, 0, 0, tick)).toISOString();
    },
    async searchGlobal(query: string, limit: number): Promise<readonly SharedSearchRecord[]> {
      const q = query.toLowerCase();
      return records
        .filter((r) => `${r.title} ${r.body ?? ''}`.toLowerCase().includes(q))
        .slice(0, limit);
    },
  };
}

function setup(records: readonly SharedSearchRecord[] = []) {
  const repo = new InMemoryTodoSearchRepo();
  const mod = createTodoSearchModule({ bridge: makeBridge(records), repo });
  return mod;
}

describe('todo-search 正常路径', () => {
  it('创建待办、搜索合并待办与全局结果、日历聚合', async () => {
    const mod = setup([{ id: 'doc-1', title: '设计评审纪要', body: '包含待办事项' }]);

    const created = await mod.handler.createTodo({
      id: 'todo-1',
      title: '完成设计评审',
      dueAt: '2024-05-02T09:00:00.000Z',
      tags: ['review'],
    });
    expect(created.ok).toBe(true);
    expect(created.data?.status).toBe('open');

    const search = await mod.handler.search('评审');
    expect(search.ok).toBe(true);
    const hits = search.data ?? [];
    expect(hits.length).toBe(2);
    expect(hits.map((h) => h.kind).sort()).toEqual(['global', 'todo']);

    const cal = await mod.handler.calendar('2024-05-01', '2024-05-31');
    expect(cal.ok).toBe(true);
    expect(cal.data?.entries).toHaveLength(1);
    expect(cal.data?.entries[0]?.date).toBe('2024-05-02');
    expect(cal.data?.entries[0]?.todos[0]?.id).toBe('todo-1');
  });

  it('更新待办状态为 done', async () => {
    const mod = setup();
    await mod.handler.createTodo({ id: 'todo-2', title: '写周报' });
    const updated = await mod.handler.updateTodo({ id: 'todo-2', status: 'done' });
    expect(updated.ok).toBe(true);
    expect(updated.data?.status).toBe('done');
  });
});

describe('todo-search 参数非法', () => {
  it('非法 id 返回 INVALID_ARGUMENT', async () => {
    const mod = setup();
    const res = await mod.handler.createTodo({ id: 'bad id!', title: 'x' });
    expect(res.ok).toBe(false);
    expect(res.error?.code).toBe(TodoSearchErrorCode.INVALID_ARGUMENT);
  });

  it('空查询与非法日期范围被拒绝', async () => {
    const mod = setup();
    const emptyQuery = await mod.handler.search('   ');
    expect(emptyQuery.ok).toBe(false);
    expect(emptyQuery.error?.code).toBe(TodoSearchErrorCode.INVALID_ARGUMENT);

    const badRange = await mod.handler.calendar('2024-06-01', '2024-05-01');
    expect(badRange.ok).toBe(false);
    expect(badRange.error?.code).toBe(TodoSearchErrorCode.INVALID_ARGUMENT);
  });

  it('更新不存在的待办返回 NOT_FOUND', async () => {
    const mod = setup();
    const res = await mod.handler.updateTodo({ id: 'missing', title: 'x' });
    expect(res.ok).toBe(false);
    expect(res.error?.code).toBe(TodoSearchErrorCode.NOT_FOUND);
  });
});

describe('todo-search 重复提交（幂等）', () => {
  it('相同 id 重复创建返回 DUPLICATE 且不覆盖原数据', async () => {
    const mod = setup();
    const first = await mod.handler.createTodo({ id: 'todo-3', title: '原始标题' });
    expect(first.ok).toBe(true);

    const second = await mod.handler.createTodo({ id: 'todo-3', title: '覆盖标题' });
    expect(second.ok).toBe(false);
    expect(second.error?.code).toBe(TodoSearchErrorCode.DUPLICATE);

    const list = await mod.handler.listTodos();
    expect(list.data).toHaveLength(1);
    expect(list.data?.[0]?.title).toBe('原始标题');
  });

  it('重复更新同一状态结果稳定', async () => {
    const mod = setup();
    await mod.handler.createTodo({ id: 'todo-4', title: '任务' });
    const a = await mod.handler.updateTodo({ id: 'todo-4', status: 'done' });
    const b = await mod.handler.updateTodo({ id: 'todo-4', status: 'done' });
    expect(a.ok && b.ok).toBe(true);
    expect(a.data?.status).toBe('done');
    expect(b.data?.status).toBe('done');
    expect(b.data?.createdAt).toBe(a.data?.createdAt);
  });
});
