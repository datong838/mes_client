import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import TransportDeliveryWorkspace from './TransportDeliveryWorkspace';
import { describeTransportDelivery } from './useTransportDeliverySummary';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'TransportDeliveryWorkspace.tsx'), 'utf-8');
const LIST_SRC = readFileSync(join(HERE, 'TransportShipmentList.tsx'), 'utf-8');
const FIN_SRC = readFileSync(join(HERE, 'FinanceReturnTasks.tsx'), 'utf-8');
const MODEL_SRC = readFileSync(join(HERE, 'transportModel.ts'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

const fnBody = (src: string, name: string, len: number) => {
  const i = src.indexOf(name);
  expect(i).toBeGreaterThan(-1);
  return src.slice(i, i + len);
};

describe('P09 · WH-05 运输签收退回与费用：子链路去重（R8/R11 相邻段换名）', () => {
  it('源码不再保留四节点定义与 NodeStepper 引用', () => {
    expect(ENTRY_SRC).not.toContain('TD_NODE_STEPS');
    expect(ENTRY_SRC).not.toContain('TD_STEPPER_GOAL');
    expect(ENTRY_SRC).not.toContain('TD_STEPPER_HINT');
    expect(ENTRY_SRC).not.toContain('NodeStepper');
  });

  it('首屏无子链路节点条与错位的当前节点 2/4', () => {
    const html = renderToStaticMarkup(<TransportDeliveryWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('当前节点 2/4');
    expect(html).not.toContain('子链路');
    expect(html).not.toContain('其余节点为只读跳转');
    expect(html).not.toContain('href="#/page/shipping"');
  });
});

describe('P09 · 说明业务化：一句业务说明 + 口径差异下沉折叠数据说明', () => {
  it('TdRealSummary 主说明只讲本页办什么，不再直显全 0', () => {
    const html = renderToStaticMarkup(<TransportDeliveryWorkspace />);
    expect(html).toContain('可查到真实发货单作为运输来源；本页按实际发货登记运输、记录签收与退回、核定费用，各项分别办理。');
    const block = fnBody(ENTRY_SRC, 'function TdRealSummary', 900);
    expect(block).not.toContain('全 0');
    expect(block).not.toContain('真口径');
    expect(block).not.toContain('另一口径');
    expect(block).toContain('<details className="transport-data-note"><summary>数据说明</summary>');
  });

  it('describeTransportDelivery 措辞业务化：0 用暂无业务记录、不同统计口径以发货记录为准', () => {
    const loading = describeTransportDelivery({
      loading: true, error: '', pickBalances: 0, freightApplications: 0, shipments: 0, shipmentLines: 0, shipmentFlows: 0,
    });
    expect(loading).toContain('正在核对现有发货与运输记录');
    expect(loading).not.toContain('库里');
    const out = describeTransportDelivery({
      loading: false, error: '', pickBalances: 0, freightApplications: 0, shipments: 7359, shipmentLines: 31661, shipmentFlows: 44176,
    });
    expect(out).toContain('当前暂无运输登记、签收、退回与费用申请记录');
    expect(out).toContain('另一统计口径为发货单 21,063 张、明细 55,007 行');
    expect(out).toContain('不同统计口径的数量以发货记录为准');
    expect(out).not.toContain('全空');
  });

  it('主源不残留真口径/另一口径并列表述', () => {
    expect(ENTRY_SRC).not.toContain('本页真口径');
    expect(ENTRY_SRC).not.toContain('另一口径 21,063/55,007');
  });
});

describe('P09 · 承接发货表：标明运输来源、只选不重发', () => {
  it('表上方一句来源说明且标题/表格业务化', () => {
    const html = renderToStaticMarkup(<TransportDeliveryWorkspace />);
    expect(html).toContain('以下为可承接运输的真实发货单，本页只选其登记运输，不重复发货。');
    expect(LIST_SRC).toContain('以下为可承接运输的真实发货单，本页只选其登记运输，不重复发货。');
    expect(LIST_SRC).toContain('可承接运输的发货单');
    expect(LIST_SRC).not.toContain('新库全 0');
    expect(LIST_SRC).not.toContain('delivery 无记录');
    expect(LIST_SRC).not.toContain('真发货单核对');
  });

  it('发货单加载态使用业务措辞', () => {
    const html = renderToStaticMarkup(<TransportDeliveryWorkspace />);
    expect(html).toContain('正在核对现有发货单');
    expect(LIST_SRC).not.toContain('正在核对真实发货单');
  });
});

describe('P09 · 代码字面量与内部标识清除（E13）', () => {
  it('提交体字面量与标识不渲染到页面（提交机制保持不动）', () => {
    const html = renderToStaticMarkup(<TransportDeliveryWorkspace />);
    expect(html).not.toContain('Explicit local synthetic artifact');
    expect(html).not.toContain('purpose');
    expect(html).not.toContain('identity');
    expect(html).not.toContain('sourceEventKey');
    expect(html).not.toContain('>NULL<');
    expect(html).not.toContain('原code');
    expect(html).not.toContain('准确AV');
    expect(ENTRY_SRC).toContain("purpose:'Explicit local synthetic artifact");
  });

  it('主工作区可见标识翻成业务话并下沉折叠数据出处', () => {
    expect(ENTRY_SRC).not.toContain('>NULL<');
    expect(ENTRY_SRC).not.toContain('原code');
    expect(ENTRY_SRC).not.toContain('准确AV');
    expect(ENTRY_SRC).not.toContain('原key');
    expect(ENTRY_SRC).not.toContain('unknown，不补当前时间');
    expect(ENTRY_SRC).not.toContain('measuredKg未知NULL');
    expect(ENTRY_SRC).not.toContain('transport_delivery 无记录');
    expect(ENTRY_SRC).not.toContain('transport_delivery 0 条');
    expect(ENTRY_SRC).toContain('原始记录标识');
    expect(ENTRY_SRC).toContain('<summary>数据出处</summary>');
    expect(ENTRY_SRC).toContain('动作编号');
    expect(ENTRY_SRC).toContain('动作标识');
  });

  it('进度/费用/退回面板不出现 NULL/unknown/原命令 AV 等开发字面量', () => {
    expect(FIN_SRC).not.toContain('>NULL<');
    expect(FIN_SRC).not.toContain('previousAssessmentId=NULL');
    expect(FIN_SRC).not.toContain('correctionOfExpense=NULL');
    expect(FIN_SRC).not.toContain('原命令 / AV');
    expect(FIN_SRC).not.toContain('原key');
    expect(FIN_SRC).not.toContain("'unknown':cash");
    expect(FIN_SRC).toContain('<summary>数据出处</summary>');
    expect(FIN_SRC).toContain('动作编号');
    expect(FIN_SRC).toContain('动作标识');
  });

  it('校验提示不出现表名与开发字面量', () => {
    expect(MODEL_SRC).not.toContain('transport_delivery 0 条');
    expect(MODEL_SRC).not.toContain('return_authorization 0 条');
    expect(MODEL_SRC).not.toContain('受准namespace/eventKey');
    expect(MODEL_SRC).not.toContain('实际发生时刻unknown');
    expect(MODEL_SRC).not.toContain('自填verified');
  });
});

describe('P09 · 保留真实数据与办理能力', () => {
  it('真值与核心办理组件保留（TdRealSummary / useTransportReality / FinanceReturnTasks）', () => {
    const html = renderToStaticMarkup(<TransportDeliveryWorkspace />);
    expect(ENTRY_SRC).toContain('TdRealSummary');
    expect(ENTRY_SRC).toContain('useTransportReality');
    expect(ENTRY_SRC).toContain('transport-heading');
    expect(ENTRY_SRC).toContain('FinanceReturnTasks');
    expect(html).toContain('运输交付与客户签收');
    expect(html).toContain('data-testid="transport-shipment-list"');
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('核对面板只读：无写请求、无禁词', () => {
    expect(LIST_SRC).toContain('/api/tnet/page/shipping');
    expect(LIST_SRC).not.toContain('POST');
    expect(LIST_SRC).not.toMatch(/transportCreate|signFor|returnAuth|freightApply/);
    expect(LIST_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(LIST_SRC).not.toContain(w);
  });
});
