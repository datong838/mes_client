import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import TransportDeliveryWorkspace, { TD_NODE_STEPS, TD_STEPPER_GOAL, TD_STEPPER_HINT } from './TransportDeliveryWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'TransportDeliveryWorkspace.tsx'), 'utf-8');
const LIST_SRC = readFileSync(join(HERE, 'TransportShipmentList.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N32 · WH-05 运输、签收、退回与费用（#/page/transport-delivery）
describe('N32 顶部节点条（运输交付四节点，当前=运输）', () => {
  it('节点定义：当前第 2 节点，前节点只读跳转 shipping', () => {
    expect(TD_NODE_STEPS.map(s => s.label)).toEqual(['实际出库', '运输', '签收/退回', '费用结算']);
    expect(TD_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([2]);
    expect(TD_NODE_STEPS[0].state).toBe('done');
    expect(TD_NODE_STEPS[0].route).toBe('/page/shipping');
    expect(TD_STEPPER_GOAL).toBe('实际出库 → 运输 → 签收/退回 → 费用结算');
    expect(TD_STEPPER_HINT).toContain('7,359');
    expect(TD_STEPPER_HINT).toContain('31,661');
  });

  it('首屏渲染节点条：当前节点 2/4、只读说明', () => {
    const html = renderToStaticMarkup(<TransportDeliveryWorkspace />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 2/4');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('href="#/page/shipping"');
    expect(html).toContain('其余节点为只读跳转');
  });
});

describe('N32 承接发货真对象区（读真端点，不拿合成会话当发货结果）', () => {
  it('渲染真发货核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<TransportDeliveryWorkspace />);
    expect(html).toContain('data-testid="transport-shipment-list"');
    expect(html).toContain('承接发货');
    expect(html).toContain('正在核对真实发货单');
  });

  it('保留原真口径与办理能力（TdRealSummary + 运输路线/签收 + 真实阻断 hook）', () => {
    expect(ENTRY_SRC).toContain('TdRealSummary');
    expect(ENTRY_SRC).toContain('useTransportReality');
    expect(ENTRY_SRC).toContain('transport-heading');
    expect(ENTRY_SRC).toContain('FinanceReturnTasks');
    const html = renderToStaticMarkup(<TransportDeliveryWorkspace />);
    expect(html).toContain('现有数据发货与运输口径');
    expect(html).toContain('运输交付与客户签收');
  });
});

describe('N32 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在运输目录调真实请求', () => {
    expect(LIST_SRC).toContain('/api/tnet/page/shipping');
    expect(LIST_SRC).toContain('Accept');
    expect(ENTRY_SRC).toContain('useTransportDeliverySummary');
  });

  it('核对面板只读：无写端点、不登记运输/签收', () => {
    expect(LIST_SRC).not.toContain('POST');
    expect(LIST_SRC).not.toMatch(/transportCreate|signFor|returnAuth|freightApply/);
  });

  it('新增文件无 DRILL 样张、无禁词', () => {
    expect(LIST_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(LIST_SRC).not.toContain(w);
  });
});
