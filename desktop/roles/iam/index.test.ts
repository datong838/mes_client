import { describe, expect, it } from 'vitest';
import {
  IamError,
  IamService,
  InMemoryIamRepository,
  createIamService,
  fetchRoleView,
  type IamApiClient,
  type RoleView,
} from './index.js';

function setup(): IamService {
  const svc = createIamService(new InMemoryIamRepository());
  svc.createTenant({
    tenantId: 't1',
    name: '租户一',
    enabledModules: ['m.order', 'm.stock', 'm.report'],
  });
  svc.createPosition({
    tenantId: 't1',
    positionId: 'p1',
    name: '仓管',
    moduleWhitelist: ['m.stock'],
  });
  svc.createActor({
    tenantId: 't1',
    actorId: 'a1',
    displayName: '张三',
    positionIds: ['p1'],
  });
  svc.createRole({
    tenantId: 't1',
    roleId: 'r1',
    name: '仓管角色',
    moduleWhitelist: ['m.stock', 'm.secret'],
    endpointTypes: ['desktop'],
  });
  return svc;
}

describe('T-D3-iam 角色权限模型', () => {
  it('正常路径：角色可视图只包含已授权 module', () => {
    const svc = setup();
    const view = svc.getRoleView({ tenantId: 't1', roleId: 'r1' });
    expect(view.roleId).toBe('r1');
    expect(view.modules).toEqual(['m.stock']);
    expect(view.modules).not.toContain('m.secret');
  });

  it('正常路径：授权判定通过', () => {
    const svc = setup();
    const res = svc.authorize({
      tenantId: 't1',
      actorId: 'a1',
      roleId: 'r1',
      moduleId: 'm.stock',
      endpointType: 'desktop',
    });
    expect(res.allowed).toBe(true);
    expect(res.reason).toBe('ok');
    expect(res.grantedModules).toEqual(['m.stock']);
  });

  it('参数非法：空 tenantId 抛 IAM_INVALID_INPUT', () => {
    const svc = setup();
    expect(() => svc.getRoleView({ tenantId: '', roleId: 'r1' })).toThrowError(IamError);
    try {
      svc.getRoleView({ tenantId: '', roleId: 'r1' });
    } catch (e) {
      expect((e as IamError).code).toBe('IAM_INVALID_INPUT');
    }
  });

  it('参数非法：非法端型抛 IAM_INVALID_INPUT', () => {
    const svc = setup();
    expect(() =>
      svc.authorize({
        tenantId: 't1',
        actorId: 'a1',
        roleId: 'r1',
        moduleId: 'm.stock',
        endpointType: 'tv' as never,
      }),
    ).toThrowError(IamError);
  });

  it('重复提交：同内容创建角色幂等', () => {
    const svc = setup();
    const again = svc.createRole({
      tenantId: 't1',
      roleId: 'r1',
      name: '仓管角色',
      moduleWhitelist: ['m.secret', 'm.stock'],
      endpointTypes: ['desktop'],
    });
    expect(again.id).toBe('r1');
    expect(svc.listRoleViews('t1')).toHaveLength(1);
  });

  it('重复提交：同 id 不同内容抛 IAM_DUPLICATE_ROLE', () => {
    const svc = setup();
    try {
      svc.createRole({
        tenantId: 't1',
        roleId: 'r1',
        name: '另一个名字',
        moduleWhitelist: ['m.stock'],
        endpointTypes: ['desktop'],
      });
      throw new Error('should have thrown');
    } catch (e) {
      expect(e).toBeInstanceOf(IamError);
      expect((e as IamError).code).toBe('IAM_DUPLICATE_ROLE');
    }
  });

  it('未授权 module 不出现在角色可视图（端型不匹配时为空）', () => {
    const svc = setup();
    const view = svc.getRoleView({ tenantId: 't1', roleId: 'r1', endpointType: 'mobile' });
    expect(view.modules).toEqual([]);
  });

  it('授权判定：module 未在租户启用时拒绝', () => {
    const svc = setup();
    const res = svc.authorize({
      tenantId: 't1',
      actorId: 'a1',
      roleId: 'r1',
      moduleId: 'm.secret',
      endpointType: 'desktop',
    });
    expect(res.allowed).toBe(false);
    expect(res.reason).toBe('module_not_enabled');
  });

  it('fetchRoleView 通过注入的 api client 拉取', async () => {
    const expected: RoleView = {
      roleId: 'r1',
      roleName: '仓管角色',
      tenantId: 't1',
      endpointTypes: ['desktop'],
      modules: ['m.stock'],
    };
    const client: IamApiClient = {
      get: async <T>(path: string): Promise<T> => {
        expect(path).toBe('/tnet/iam/tenants/t1/roles/r1/view');
        return expected as unknown as T;
      },
      post: async <T>(): Promise<T> => {
        throw new Error('not used');
      },
    };
    const view = await fetchRoleView(client, 't1', 'r1');
    expect(view).toEqual(expected);
  });
});
