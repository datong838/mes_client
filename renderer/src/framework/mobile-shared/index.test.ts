import { describe, expect, it } from 'vitest';

import {
  DEFAULT_SHARED_MODULES,
  MobileSharedError,
  MobileSharedErrorCode,
  MobileSharedWorkspace,
  buildWorkspaceSnapshot,
  createMobileSharedWorkspace,
  type SharedModuleDefinition,
} from './index.js';

function makeModule(overrides: Partial<SharedModuleDefinition> = {}): SharedModuleDefinition {
  return {
    id: 'shared/custom',
    title: '自定义模块',
    source: 'prototype-shared',
    roles: [],
    version: '1.0.0',
    defaultExpanded: false,
    ...overrides,
  };
}

describe('MobileSharedWorkspace', () => {
  it('正常路径：注册模块并按岗位生成快照', () => {
    const workspace = new MobileSharedWorkspace();
    expect(workspace.register(makeModule())).toBe(true);
    expect(workspace.register(makeModule({ id: 'workspace/only-admin', source: 'cross-role-workspace', roles: ['admin'] }))).toBe(true);

    const operatorSnapshot = workspace.snapshot('operator');
    expect(operatorSnapshot.role).toBe('operator');
    expect(operatorSnapshot.total).toBe(1);
    expect(operatorSnapshot.entries.map((e) => e.id)).toEqual(['shared/custom']);

    const adminSnapshot = workspace.snapshot('admin');
    expect(adminSnapshot.total).toBe(2);
    expect(adminSnapshot.entries.map((e) => e.id)).toEqual(['shared/custom', 'workspace/only-admin']);
  });

  it('参数非法：非法定义与非法岗位均抛出带错误码的异常', () => {
    const workspace = new MobileSharedWorkspace();

    expect(() => workspace.register(makeModule({ id: '' }))).toThrowError(MobileSharedError);
    try {
      workspace.register(makeModule({ id: '' }));
    } catch (err) {
      expect((err as MobileSharedError).code).toBe(MobileSharedErrorCode.INVALID_ARGUMENT);
    }

    expect(() => workspace.snapshot('ghost' as never)).toThrowError(MobileSharedError);
    try {
      workspace.snapshot('ghost' as never);
    } catch (err) {
      expect((err as MobileSharedError).code).toBe(MobileSharedErrorCode.INVALID_ROLE);
    }

    expect(() => workspace.get('missing')).toThrowError(MobileSharedError);
    try {
      workspace.get('missing');
    } catch (err) {
      expect((err as MobileSharedError).code).toBe(MobileSharedErrorCode.MODULE_NOT_FOUND);
    }
  });

  it('重复提交：相同定义幂等，不同内容报 DUPLICATE_MODULE', () => {
    const workspace = new MobileSharedWorkspace();
    const def = makeModule();
    expect(workspace.register(def)).toBe(true);
    expect(workspace.register(def)).toBe(false);
    expect(workspace.size).toBe(1);

    expect(() => workspace.register(makeModule({ title: '改名' }))).toThrowError(MobileSharedError);
    try {
      workspace.register(makeModule({ title: '改名' }));
    } catch (err) {
      expect((err as MobileSharedError).code).toBe(MobileSharedErrorCode.DUPLICATE_MODULE);
    }
  });
});

describe('createMobileSharedWorkspace / buildWorkspaceSnapshot', () => {
  it('正常路径：默认模块按来源与 id 稳定排序', () => {
    const snapshot = buildWorkspaceSnapshot('operator');
    expect(snapshot.total).toBe(3);
    expect(snapshot.entries.map((e) => e.id)).toEqual([
      'shared/date-utils',
      'shared/format',
      'workspace/task-board',
    ]);
    expect(snapshot.entries[2]?.defaultExpanded).toBe(true);
  });

  it('参数非法：额外模块非法时创建失败', () => {
    expect(() => createMobileSharedWorkspace([makeModule({ version: '' })])).toThrowError(
      MobileSharedError,
    );
    expect(() => buildWorkspaceSnapshot('nobody' as never)).toThrowError(MobileSharedError);
  });

  it('重复提交：重复注入默认模块保持幂等', () => {
    const workspace = createMobileSharedWorkspace([...DEFAULT_SHARED_MODULES]);
    expect(workspace.size).toBe(DEFAULT_SHARED_MODULES.length);
    expect(workspace.registerAll(DEFAULT_SHARED_MODULES)).toBe(0);
  });
});
