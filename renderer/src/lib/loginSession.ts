/**
 * loginSession.ts —— 顶栏人员卡片与岗位体系的演示登录态（2026-12-06，视觉稿对齐七十四节）
 *
 * 口径移植自视觉稿交互原型 src/shared/loginSession.js：
 *   - 不是真实账号体系：不存密码、不做鉴权，只记录所选人员/工厂/岗位，刷新后保持；
 *   - 人员按岗位归属：25 个岗位至少各一位在岗人员（一岗可多人）；
 *   - 业务后端 AUTH_MODE=off 时由 DEV_TENANT_ID 注入租户，本模块只管 UI 展示层。
 */
export const ENTERPRISE = '旭德智造';

export interface StaffEntry { name: string; role: string; roleName: string; short: string }

export const staff: StaffEntry[] = [
  { name: '李伟', role: 'ROLE-01', roleName: '销售业务员', short: '销售' },
  { name: '王芳', role: 'ROLE-02', roleName: '客服跟单', short: '跟单' },
  { name: '陈静', role: 'ROLE-03', roleName: '销售主管', short: '销售主管' },
  { name: '刘洋', role: 'ROLE-04', roleName: '产品工程师', short: '产品工程' },
  { name: '赵磊', role: 'ROLE-05', roleName: '工艺负责人', short: '工艺' },
  { name: '张工', role: 'ROLE-06', roleName: '计划员', short: '计划' },
  { name: '孙强', role: 'ROLE-07', roleName: '生产主管', short: '生产主管' },
  { name: '周敏', role: 'ROLE-08', roleName: '班组长', short: '班组' },
  { name: '马涛', role: 'ROLE-08', roleName: '班组长', short: '班组' },
  { name: '吴涛', role: 'ROLE-09', roleName: '操作工', short: '操作' },
  { name: '李海', role: 'ROLE-09', roleName: '操作工', short: '操作' },
  { name: '郑洁', role: 'ROLE-10', roleName: '检验员/化验员', short: '检验' },
  { name: '余敏', role: 'ROLE-10', roleName: '检验员/化验员', short: '检验' },
  { name: '冯雪', role: 'ROLE-11', roleName: '质量负责人', short: '质量' },
  { name: '何军', role: 'ROLE-12', roleName: '模具管理员', short: '模具' },
  { name: '许亮', role: 'ROLE-13', roleName: '采购员', short: '采购' },
  { name: '邓超', role: 'ROLE-14', roleName: '采购主管/委外协调', short: '委外' },
  { name: '曹颖', role: 'ROLE-15', roleName: '收货员/仓管', short: '仓管' },
  { name: '彭飞', role: 'ROLE-16', roleName: '发货员/物流调度', short: '发货' },
  { name: '苏晴', role: 'ROLE-17', roleName: '结算会计', short: '结算' },
  { name: '卢佳', role: 'ROLE-18', roleName: '出纳', short: '出纳' },
  { name: '蒋楠', role: 'ROLE-19', roleName: '财务主管/成本会计', short: '成本' },
  { name: '韩梅', role: 'ROLE-20', roleName: '人事/薪资专员', short: '人事' },
  { name: '谢刚', role: 'ROLE-21', roleName: '维修员/设备主管', short: '设备' },
  { name: '罗琳', role: 'ROLE-22', roleName: '能源管理员', short: '能源' },
  { name: '高翔', role: 'ROLE-23', roleName: '文控员/审阅人', short: '文控' },
  { name: '唐宇', role: 'ROLE-24', roleName: '系统管理员', short: '系统' },
  { name: '刘大海', role: 'ROLE-25', roleName: '厂长/经营管理', short: '厂长' },
];

export interface LoginState { person: string; factory: string; role: string; roleName: string }

export const DEFAULT_LOGIN: LoginState = { person: '张工', factory: '一号工厂', role: 'ROLE-06', roleName: '计划员' };

export function staffOf(name: string): StaffEntry | null {
  return staff.find((item) => item.name === name) ?? null;
}

export function staffByRole(roleId: string): StaffEntry | null {
  return staff.find((item) => item.role === roleId) ?? null;
}

export function roleLabel(roleId: string, roleName: string): string {
  const item = staffByRole(roleId);
  return item ? `${roleName} · ${item.name}` : roleName;
}

const KEY = 'mes-login-v1';

export function readLogin(): LoginState {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_LOGIN;
    const value = JSON.parse(raw) as Partial<LoginState> | null;
    if (!value || !value.person) return DEFAULT_LOGIN;
    const merged = { ...DEFAULT_LOGIN, ...value };
    if (!staffOf(merged.person)) {
      const holder = staffByRole(merged.role) ?? staffByRole(DEFAULT_LOGIN.role);
      if (holder) merged.person = holder.name;
    }
    return merged;
  } catch {
    return DEFAULT_LOGIN;
  }
}

export function writeLogin(login: LoginState): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(login));
  } catch {
    /* 存不了就退化为会话内默认，不阻塞 UI */
  }
  // 同页写入不触发 storage 事件（那是跨 tab 信号）——派发自定义事件让顶栏人员卡即时联动。
  window.dispatchEvent(new CustomEvent('mes-login-changed'));
}

// 显示用：姓名(岗位简称)。查不到人员时原样返回，避免出现 undefined(undefined)。
// 视觉稿同款（八十五节移植，DispatchCommitmentsWorkspace 等引用）。
export function staffLabel(name: string): string {
  const item = staffOf(name);
  return item ? `${item.name}(${item.short})` : (name || '');
}
