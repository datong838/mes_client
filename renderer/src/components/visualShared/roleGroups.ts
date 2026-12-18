// @ts-nocheck — 视觉稿通用件移植（九十五节）
// 岗位分组：按主业务链路顺序给 25 岗分组，只影响下拉的显示分组，不改岗位数据本身。
// 顺序与 roleViews.json 一致：需求→报价→订单→工程→计划→生产→质量→模具→采购委外→收发货→结算→经营→支撑。
export const roleGroups = [
  {id: 'sales', label: '需求、报价与订单', roles: ['ROLE-01', 'ROLE-02', 'ROLE-03']},
  {id: 'engineering', label: '产品与工程', roles: ['ROLE-04', 'ROLE-05']},
  {id: 'planning', label: '计划与排程', roles: ['ROLE-06']},
  {id: 'production', label: '生产执行', roles: ['ROLE-07', 'ROLE-08', 'ROLE-09']},
  {id: 'quality', label: '质量与检验', roles: ['ROLE-10', 'ROLE-11']},
  {id: 'tooling', label: '模具与工装', roles: ['ROLE-12']},
  {id: 'purchase', label: '采购与委外', roles: ['ROLE-13', 'ROLE-14']},
  {id: 'warehouse', label: '收发货与仓储', roles: ['ROLE-15', 'ROLE-16']},
  {id: 'finance', label: '结算、资金与成本', roles: ['ROLE-17', 'ROLE-18', 'ROLE-19']},
  {id: 'management', label: '经营管理', roles: ['ROLE-25']},
  {id: 'support', label: '人事、设备、能源与平台', roles: ['ROLE-20', 'ROLE-21', 'ROLE-22', 'ROLE-23', 'ROLE-24', 'ROLE-26']}
];

// 把 roleViews.roles 按组切开；未在分组里出现的岗位归到最后，避免漏岗。
export function groupRoles(roles = []) {
  const byId = new Map(roles.map(role => [role.id, role]));
  const used = new Set();
  const groups = roleGroups.map(group => {
    const items = group.roles.map(id => byId.get(id)).filter(Boolean);
    items.forEach(item => used.add(item.id));
    return {id: group.id, label: group.label, items};
  }).filter(group => group.items.length > 0);
  const rest = roles.filter(role => !used.has(role.id));
  if (rest.length) groups.push({id: 'other', label: '其他岗位', items: rest});
  return groups;
}
