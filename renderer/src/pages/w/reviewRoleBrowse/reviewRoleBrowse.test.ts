import { describe, expect, it, vi } from 'vitest';
import {
  ERROR_CODES,
  loadUsers,
  validateKeyword,
  type ReviewRoleBrowseApi,
  type ReviewRoleUser,
} from './reviewRoleBrowse.js';

/**
 * 2026-12-02 契约变更（接线台账 §6.4）：服务端给的是 sys_czy 操作员（含权限位掩码长度），
 * 老库没有"评审角色统计"概念 → 页面改为「用户与权限浏览」。
 */

function makeUser(overrides: Partial<ReviewRoleUser> = {}): ReviewRoleUser {
  return {
    id: '210219003', userId: '0421sanjie', userName: '翁紫依', workerId: '210219003',
    barcode: '8210219003', permissionBitCount: 84, permissionMaskLength: 213,
    stopped: false, boundComputers: ['BFEBFBFF000A0653/5C-BA-EF-EF-21-F2'],
    ...overrides,
  };
}

function makeApi(users: ReviewRoleUser[] = [makeUser()]): ReviewRoleBrowseApi {
  return { listUsers: vi.fn(async () => users) };
}

describe('validateKeyword', () => {
  it('接受空关键词（= 查全部）与普通关键词并裁剪', () => {
    expect(validateKeyword('')).toEqual({ ok: true, value: '' });
    const r = validateKeyword('  翁紫依  ');
    expect(r.ok && r.value).toBe('翁紫依');
  });

  it('拒绝超长关键词', () => {
    const r = validateKeyword('x'.repeat(65));
    expect(!r.ok && r.code).toBe(ERROR_CODES.INVALID_KEYWORD);
  });
});

describe('loadUsers', () => {
  it('正常路径：返回用户列表', async () => {
    const api = makeApi();
    const outcome = await loadUsers(api, '');
    expect(outcome.ok).toBe(true);
    if (outcome.ok) {
      expect(outcome.users).toHaveLength(1);
      expect(outcome.users[0].permissionBitCount).toBe(84);
      expect(outcome.users[0].permissionMaskLength).toBe(213);
    }
    expect(api.listUsers).toHaveBeenCalledWith(undefined);
  });

  it('关键词透传（去空格后非空才传）', async () => {
    const api = makeApi();
    await loadUsers(api, ' 0421 ');
    expect(api.listUsers).toHaveBeenCalledWith({ keyword: '0421' });
  });

  it('参数非法：接口缺失返回 EMPTY_API', async () => {
    const outcome = await loadUsers(undefined as unknown as ReviewRoleBrowseApi, '');
    expect(!outcome.ok && outcome.code).toBe(ERROR_CODES.EMPTY_API);
  });

  it('接口异常返回 FETCH_FAILED（不抛到页面）', async () => {
    const api: ReviewRoleBrowseApi = { listUsers: vi.fn(async () => { throw new Error('db down'); }) };
    const outcome = await loadUsers(api, '');
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) {
      expect(outcome.code).toBe(ERROR_CODES.FETCH_FAILED);
      expect(outcome.message).toBe('db down');
    }
  });

  it('重复调用结果一致（幂等）', async () => {
    const api = makeApi();
    const a = await loadUsers(api, '翁');
    const b = await loadUsers(api, '翁');
    expect(a).toEqual(b);
  });
});
