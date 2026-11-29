import { describe, expect, it } from 'vitest';
import { BizNavError, createBizNav } from './index.js';

function createDemoChain() {
  return {
    id: 'chain-demo',
    name: '演示链路',
    description: '演示用业务链路',
    nodes: [
      {
        id: 'node-demo-a',
        name: '演示节点A',
        module: 'TNET',
        route: '/tnet/demo/a',
        roles: ['buyer']
      },
      {
        id: 'node-demo-b',
        name: '演示节点B',
        module: 'TNET',
        route: '/tnet/demo/b',
        roles: ['buyer', 'warehouse'],
        dependsOn: ['node-demo-a']
      }
    ]
  };
}

describe('F.biz-nav 业务链路导航', () => {
  it('正常路径：按岗位返回链路可见节点与入口节点', () => {
    const nav = createBizNav();
    const result = nav.navigate({ chainId: 'chain-procure-to-pay', role: 'warehouse' });
    expect(result.chainId).toBe('chain-procure-to-pay');
    expect(result.nodes.map((node) => node.id)).toEqual(['node-goods-receipt']);
    expect(result.entryNodeId).toBe('node-goods-receipt');
  });

  it('参数非法：空 chainId 抛出 INVALID_ARGUMENT', () => {
    const nav = createBizNav();
    let caught: unknown;
    try {
      nav.navigate({ chainId: '   ' });
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(BizNavError);
    expect((caught as BizNavError).code).toBe('INVALID_ARGUMENT');
  });

  it('重复提交：registerChain 幂等，同 id 内容变更抛 CONFLICT', () => {
    const nav = createBizNav();
    const chain = createDemoChain();
    const first = nav.registerChain(chain);
    const second = nav.registerChain(chain);
    expect(second.id).toBe(first.id);
    expect(nav.listChains().filter((item) => item.id === 'chain-demo')).toHaveLength(1);

    let caught: unknown;
    try {
      nav.registerChain({ ...chain, name: '演示链路（改名）' });
    } catch (error) {
      caught = error;
    }
    expect((caught as BizNavError).code).toBe('CONFLICT');
  });

  it('业务目录：岗位过滤 + 关键字检索 + 跨岗公共工作区', () => {
    const nav = createBizNav();
    const catalog = nav.catalog({ role: 'finance', keyword: '付款' });
    expect(catalog.chains.map((chain) => chain.id)).toEqual(['chain-procure-to-pay']);
    expect(catalog.workspaces.map((entry) => entry.id)).toEqual(['ws-shared-planning']);

    const hits = nav.search({ keyword: '收货', role: 'warehouse' });
    expect(hits.some((hit) => hit.id === 'node-goods-receipt')).toBe(true);
  });
});
