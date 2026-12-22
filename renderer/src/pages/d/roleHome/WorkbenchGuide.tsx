import React from 'react';

/**
 * 工作台引导态域直达卡片（F112 · 治理六域方案 §4：上线门面）
 * 12 业务域首页直达（简单卡片，不用链卡——E35-13「两种可点不混」的再应用）。
 * 未选人员/无角色视图两种空态共用。
 */
const DOMAINS: Array<{ href: string; name: string; note: string }> = [
  { href: '#/page/customer-demand', name: '客户与需求', note: '需求、报价与订单' },
  { href: '#/page/product-specification', name: '工程与规格', note: '路线、BOM 与规格' },
  { href: '#/page/planning', name: '计划与排程', note: '齐套、排产与派工' },
  { href: '#/page/procurement', name: '采购与供应', note: '请购、委外与到货' },
  { href: '#/page/warehouse', name: '物料与仓储', note: '库存、领料与盘点' },
  { href: '#/page/production', name: '生产执行', note: '开工、报工与现场' },
  { href: '#/page/inspection-standards', name: '质量管理', note: '检验、处置与客诉' },
  { href: '#/page/equipment', name: '设备与能源', note: '台账、维修与计量' },
  { href: '#/page/tooling', name: '模具管理', note: '资格、保管与寿命' },
  { href: '#/page/people', name: '人事与工资', note: '人员、考勤与工资' },
  { href: '#/page/period-close', name: '资金与核销', note: '结算、发票与期间' },
  { href: '#/page/document-review', name: '文件与审阅', note: '文件、知识与审批' },
];

export function WorkbenchGuideCards() {
  return (
    <div className="workbench-guide-cards" data-testid="workbench-guide-cards">
      {DOMAINS.map((d) => (
        <a key={d.href} className="workbench-guide-card" href={d.href}>
          <strong>{d.name}</strong>
          <small>{d.note}</small>
        </a>
      ))}
    </div>
  );
}

export default WorkbenchGuideCards;
