import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { flowDefinitions, workspaceShortTitles } from './businessChainMap';
import { buildChainNavigation } from './businessChainNavigation';

const HERE = dirname(fileURLToPath(import.meta.url));

// N70 · X-02 / ADM-01 补登：链路归属修正
// customer-service（企业服务与模型额度）与 account-access（账号与权限）职责域不同，
// 不得同挂 ADM-01 段；customer-service 改挂 platform 链独立段 SVC-01。
describe('N70 链路归属修正（customer-service 独立段 SVC-01）', () => {
  it('customer-service 改挂 SVC-01，且段名已登记为「企业服务与模型额度」', () => {
    const nav = buildChainNavigation('customer-service', 'customer-service') as any;
    expect(nav.locator.anchor).toBe('SVC-01');
    expect(workspaceShortTitles['SVC-01']).toBe('企业服务与模型额度');
  });

  it('account-access 仍归 ADM-01（账号与权限，未受本卡影响）', () => {
    const nav = buildChainNavigation('account-access', 'account-access') as any;
    expect(nav.locator.anchor).toBe('ADM-01');
    expect(workspaceShortTitles['ADM-01']).toBe('账号与权限');
  });

  it('SVC-01 挂 platform 链 support（不并入 pages 主干段）', () => {
    const platform = flowDefinitions.find((c) => c.id === 'platform');
    expect(platform).toBeDefined();
    expect(platform?.support).toContain('SVC-01');
    expect(platform?.pages).not.toContain('SVC-01');
    expect(platform?.pages).toContain('ADM-01');
  });

  it('两页不再共享同一段（customer-service ≠ account-access）', () => {
    const a = (buildChainNavigation('account-access', 'account-access') as any).locator.anchor;
    const c = (buildChainNavigation('customer-service', 'customer-service') as any).locator.anchor;
    expect(a).not.toBe(c);
  });
});

// G-WH-1 方向 A · 用户 2026-12-20 复审：同一工作区段两页（库存作业主节点 / 现场领料与材料出库）
// 不能共用「批次库位维度预约领退与移位」的前后步；账表页改读库存账表链，主链样式仍与全站一致。
describe('账表页入口与前后步（库存账表链）', () => {
  const TITLES = ['材料入库台账', '物料收发统计', '物料收发平衡', '现场领料与材料出库', '现场用料', '盘点差异'];

  it('物料收发平衡：当前是第 3/6 本，前一步统计、后一步领料', () => {
    const nav = buildChainNavigation('flow-balance', 'warehouse') as any;
    expect(nav.ledger).toEqual({ index: 2, total: 6, label: '物料收发平衡' });
    expect(nav.steps.map((s: any) => s.title)).toEqual(TITLES);
    expect(nav.currentIndex).toBe(2);
    expect(nav.triplet.trigger.title).toBe('前序 · 物料收发统计');
    expect(nav.triplet.action.title).toBe('物料收发平衡');
    expect(nav.triplet.outcome.title).toBe('下一环节 · 现场领料与材料出库');
  });

  it('现场领料与材料出库：入口是平衡、完成后是用料，不再借库存作业节点', () => {
    const nav = buildChainNavigation('shop-material-pick', 'warehouse') as any;
    expect(nav.ledger.index).toBe(3);
    expect(nav.triplet.action.title).toBe('现场领料与材料出库');
    expect(nav.triplet.trigger.title).toBe('前序 · 物料收发平衡');
    expect(nav.triplet.outcome.title).toBe('下一环节 · 现场用料');
    expect(nav.notes[0].text).toContain('物料与仓储');
    expect(nav.notes[1].text).toContain('现场用料');
  });

  it('库存作业主节点页不受影响，仍是原工作区段前后步', () => {
    const nav = buildChainNavigation('inventory', 'warehouse') as any;
    expect(nav.ledger).toBeNull();
    expect(nav.triplet.action.title).toBe('批次库位维度预约领退与移位');
  });

  it('账表页与视觉页同走 prefixed-style（否则 app.css 的 body 13px 会把主链三段式撑高）', () => {
    const app = readFileSync(join(HERE, '..', '..', 'App.tsx'), 'utf-8');
    const shell = readFileSync(join(HERE, '..', 'AppShell.tsx'), 'utf-8');
    expect(app).toContain('VISUAL_ROUTES.has(route) || ledgerIndexOf(route) >= 0');
    expect(shell).toContain('VISUAL_ROUTES.has(r) || r === \'overview\' || ledgerIndexOf(r) >= 0');
  });
});

// R19 · 规划链：主链路「PLN-02 冻结仿真与排程发布」节点应落到 /page/planning（生产单排程），
// 不是同段散页 production-allocation（安排生产需求）。
describe('R19 规划链 PLN-02 节点入口（代表页）', () => {
  it('PLN-02 链节点 href = #planning', () => {
    const nav = buildChainNavigation('production-sources', 'planning') as any;
    const node = nav.locator.nodes.find((n: any) => n.pageId === 'PLN-02');
    expect(node?.href).toBe('#planning');
    expect(workspaceShortTitles['PLN-02']).toBe('冻结仿真与排程发布');
  });

  it('production-allocation 仍归 PLN-02 段（不丢锚）', () => {
    const nav = buildChainNavigation('production-allocation', 'planning') as any;
    expect(nav.locator.anchor).toBe('PLN-02');
  });

  it('规划域本域页签仍按办理顺序（来源 → 接收 → 排程 → 派工 → 余量）', () => {
    const nav = buildChainNavigation('production-sources', 'planning') as any;
    expect(nav.steps.map((s: any) => s.route)).toEqual([
      'production-sources', 'production-plan-intake', 'planning', 'dispatch-commitments', 'production-remainder',
    ]);
  });
});
