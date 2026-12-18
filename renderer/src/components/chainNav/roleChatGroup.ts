// @ts-nocheck — 视觉稿原样移植（七十六节）
// 岗位 → 协作群：页面上的 AI 核对块「转交责任岗」按这个表落到对应群，
// 不再统一丢到生产协作群。分组口径与 `25岗位角色职责.md · 协作群人员分配` 一致。
export const chatGroupOfRole = {
  'ROLE-01': 'sales',
  'ROLE-02': 'sales',
  'ROLE-03': 'sales',
  'ROLE-04': 'engineering',
  'ROLE-05': 'engineering',
  'ROLE-06': 'production',
  'ROLE-07': 'production',
  'ROLE-08': 'production',
  'ROLE-09': 'production',
  'ROLE-10': 'quality',
  'ROLE-11': 'quality',
  'ROLE-12': 'tooling',
  'ROLE-13': 'purchasing',
  'ROLE-14': 'purchasing',
  'ROLE-15': 'warehouse',
  'ROLE-16': 'warehouse',
  'ROLE-17': 'finance',
  'ROLE-18': 'finance',
  'ROLE-19': 'finance',
  'ROLE-20': 'people',
  'ROLE-21': 'equipment',
  'ROLE-22': 'equipment',
  'ROLE-23': 'document',
  'ROLE-24': 'document',
  'ROLE-25': 'management',
  'ROLE-26': 'document'
};

// 群名以 cloud/im/group/pilot-groups.json 的 `name` 为真值（IM 群显示名也用它）。
// 2026-12-12 F12 建群后对齐了 3 个不一致项：production「生产协作群→生产管理协作群」、
// warehouse「仓储协作群→仓库协作群」、tooling「模具协作群→技术与工装协作群」。
export const chatGroupName = {
  finance: '财务协作群',
  engineering: '工程协作群',
  sales: '销售协作群',
  production: '生产管理协作群',
  quality: '质量协作群',
  purchasing: '采购协作群',
  warehouse: '仓库协作群',
  tooling: '技术与工装协作群',
  equipment: '设备能源协作群',
  people: '人事薪资协作群',
  document: '文件协作群',
  management: '经营协作群'
};

export function groupOfRole(roleId) {
  return chatGroupOfRole[roleId] || 'production';
}
