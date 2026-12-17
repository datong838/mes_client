import { describe, expect, it } from 'vitest';
import { flowDefinitions, workspaceShortTitles } from './businessChainMap';
import { buildChainNavigation } from './businessChainNavigation';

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
