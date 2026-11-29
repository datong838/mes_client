import { describe, expect, it } from 'vitest';

import {
  DictStateError,
  DictStateErrorCode,
  DictStateStore,
  InMemoryDictStatePersistence,
  createDictStateStore,
  resolveLabel,
  toLabelMap,
  type DictEntry,
} from './index.js';

describe('DictStateStore 字典写入', () => {
  it('正常路径：新增并读取字典项', () => {
    const store = createDictStateStore({ now: () => 1000 });
    const result = store.upsertDictEntry({
      group: 'status',
      key: 'active',
      value: 1,
      label: '启用',
      order: 2,
    });

    expect(result.idempotent).toBe(false);
    expect(result.entry).toMatchObject({
      group: 'status',
      key: 'active',
      value: 1,
      label: '启用',
      order: 2,
      enabled: true,
      updatedAt: 1000,
    });

    const fetched = store.getDictEntry('status', 'active');
    expect(fetched.label).toBe('启用');
    expect(store.listDictEntries('status')).toHaveLength(1);
  });

  it('参数非法：空 group 抛出 INVALID_ARGUMENT', () => {
    const store = createDictStateStore();
    expect(() =>
      store.upsertDictEntry({ group: '  ', key: 'k', value: 1, label: 'L' }),
    ).toThrowError(DictStateError);

    try {
      store.upsertDictEntry({ group: '', key: 'k', value: 1, label: 'L' });
    } catch (err) {
      expect(err).toBeInstanceOf(DictStateError);
      expect((err as DictStateError).code).toBe(
        DictStateErrorCode.INVALID_ARGUMENT,
      );
    }
  });

  it('重复提交：相同内容幂等命中，不改变 updatedAt', () => {
    let clock = 1000;
    const store = createDictStateStore({ now: () => clock });
    const input = {
      group: 'unit',
      key: 'kg',
      value: 'kg' as const,
      label: '千克',
      order: 1,
    };

    const first = store.upsertDictEntry(input);
    expect(first.idempotent).toBe(false);

    clock = 2000;
    const second = store.upsertDictEntry(input);
    expect(second.idempotent).toBe(true);
    expect(second.entry.updatedAt).toBe(1000);
    expect(store.listDictEntries('unit')).toHaveLength(1);
  });
});

describe('DictStateStore 持久状态', () => {
  it('正常路径：写入并读取状态', () => {
    const store = createDictStateStore({ now: () => 500 });
    const res = store.setState({ key: 'theme', value: { mode: 'dark' } });
    expect(res.idempotent).toBe(false);
    expect(res.record.updatedAt).toBe(500);
    expect(store.getState<{ mode: string }>('theme')).toEqual({ mode: 'dark' });
    expect(store.listStateKeys()).toEqual(['theme']);
  });

  it('参数非法：undefined 值抛出 INVALID_ARGUMENT', () => {
    const store = createDictStateStore();
    expect(() =>
      store.setState({ key: 'x', value: undefined as unknown }),
    ).toThrowError(DictStateError);

    try {
      store.setState({ key: '', value: 1 });
    } catch (err) {
      expect((err as DictStateError).code).toBe(
        DictStateErrorCode.INVALID_ARGUMENT,
      );
    }
  });

  it('重复提交：深比较相等则幂等', () => {
    let clock = 10;
    const store = createDictStateStore({ now: () => clock });
    store.setState({ key: 'layout', value: { cols: [1, 2, 3] } });
    clock = 20;
    const again = store.setState({ key: 'layout', value: { cols: [1, 2, 3] } });
    expect(again.idempotent).toBe(true);
    expect(again.record.updatedAt).toBe(10);
  });
});

describe('持久化与工具函数', () => {
  it('跨实例共享持久化适配器', () => {
    const persistence = new InMemoryDictStatePersistence();
    const a = new DictStateStore({ persistence, now: () => 1 });
    a.upsertDictEntry({ group: 'g', key: 'k', value: true, label: '是' });
    a.setState({ key: 's', value: 42 });

    const b = new DictStateStore({ persistence });
    expect(b.getDictEntry('g', 'k').label).toBe('是');
    expect(b.getState<number>('s')).toBe(42);
  });

  it('参数非法：读取不存在的字典项抛 NOT_FOUND', () => {
    const store = createDictStateStore();
    try {
      store.getDictEntry('nope', 'nope');
      throw new Error('should not reach');
    } catch (err) {
      expect((err as DictStateError).code).toBe(DictStateErrorCode.NOT_FOUND);
    }
  });

  it('重复提交：删除后再删除返回 false（幂等）', () => {
    const store = createDictStateStore();
    store.upsertDictEntry({ group: 'g', key: 'k', value: 1, label: 'L' });
    expect(store.removeDictEntry('g', 'k')).toBe(true);
    expect(store.removeDictEntry('g', 'k')).toBe(false);
  });

  it('工具函数：toLabelMap 与 resolveLabel 仅处理启用项', () => {
    const entries: DictEntry[] = [
      {
        group: 'g',
        key: 'a',
        value: 1,
        label: 'A',
        order: 0,
        enabled: true,
        updatedAt: 0,
      },
      {
        group: 'g',
        key: 'b',
        value: 2,
        label: 'B',
        order: 1,
        enabled: false,
        updatedAt: 0,
      },
    ];
    expect(toLabelMap(entries)).toEqual({ a: 'A' });
    expect(resolveLabel(entries, 'a')).toBe('A');
    expect(resolveLabel(entries, 'b', 'fallback')).toBe('fallback');
  });
});
