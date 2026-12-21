import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ReceivingWorkspace from './ReceivingWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'ReceivingWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useReceivingLedger.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'ReceivingLedgerReview.tsx'), 'utf-8');
const SUMMARY_SRC = readFileSync(join(HERE, '..', 'shared', 'useTodaySummaries.ts'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

/**
 * P07 · WH-01 暂收实收与计价（#/page/warehouse）
 * 子链路 4 死节点整条不画；口径说明业务化并下沉折叠「数据说明」；抽屉/表单字段名翻业务话（原标识收进折叠数据出处）；
 * 待定价队列空态去接口名；AI 块保留。
 */
describe('P07 子链路去重：RC 四死节点整条不画', () => {
  it('源码无 RC_NODE_STEPS / RC_STEPPER_* / NodeStepper 残留', () => {
    expect(ENTRY_SRC).not.toContain('RC_NODE_STEPS');
    expect(ENTRY_SRC).not.toContain('RC_STEPPER_GOAL');
    expect(ENTRY_SRC).not.toContain('RC_STEPPER_HINT');
    expect(ENTRY_SRC).not.toContain('NodeStepper');
  });

  it('首屏不渲染节点条，页头无真口径/新库口径', () => {
    const html = renderToStaticMarkup(<ReceivingWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('本页办理动作');
    expect(html).not.toContain('子链路');
    expect(html).not.toContain('当前节点 1/4');
    expect(html).not.toContain('本页真口径');
    expect(html).not.toContain('新库');
  });
});

describe('P07 口径业务化：页头一句人话 + 数字下沉折叠数据说明', () => {
  it('RcRealSummary 首句为业务话，且带折叠「数据说明」', () => {
    const html = renderToStaticMarkup(<ReceivingWorkspace />);
    expect(html).toContain('已有真实收货记录可核；本页只核对实物与来源，质量放行、计价与付款分别由对应岗位办理。');
    expect(html).toContain('<summary>数据说明</summary>');
    expect(html).toContain('当前系统内可查收货单');
    const idx = SUMMARY_SRC.indexOf('export function describeReceiving');
    expect(idx).toBeGreaterThan(0);
    const fn = SUMMARY_SRC.slice(idx, idx + 420);
    expect(fn).not.toMatch(/现有数据|真实数据|真口径|新库/);
    expect(fn).toContain('当前系统内可查收货单');
  });

  it('收货与入库核对面板：业务标题/说明 + 底数折叠进数据说明', () => {
    expect(PANEL_SRC).toContain('收货与入库记录（只读核对）');
    expect(PANEL_SRC).toContain('按入库单号、供应商与收货日期核对现有入库记录');
    expect(PANEL_SRC).toContain('<summary>数据说明</summary>');
    expect(PANEL_SRC).not.toContain('真数据');
    const html = renderToStaticMarkup(<ReceivingWorkspace />);
    expect(html).toContain('data-testid="receiving-ledger-review"');
    expect(html).toContain('收货与入库记录（只读核对）');
    expect(html).toContain('正在核对现有收货记录');
    const hookIdx = HOOK_SRC.indexOf('export function describeReceivingLedger');
    const hookFn = HOOK_SRC.slice(hookIdx, hookIdx + 600);
    expect(hookFn).toContain('当前系统内可查收货单');
    expect(hookFn).toContain('待定价');
    expect(hookFn).not.toMatch(/真数据/);
  });

  it('待定价队列空态去接口名、不摆样例；接口名只在折叠数据说明', () => {
    const html = renderToStaticMarkup(<ReceivingWorkspace />);
    expect(html).toContain('当前没有「已收货但价格未定」的记录，本处不摆示例。');
    expect(ENTRY_SRC).not.toContain('material-inbound-list 返回的收货单');
    expect(ENTRY_SRC).toContain('<summary>数据说明</summary>');
    expect(ENTRY_SRC).toContain('待定价');
  });
});

describe('P07 表单/抽屉字段名翻业务话（原标识收进折叠数据出处）', () => {
  it('表单可见串无开发字段写法', () => {
    for (const dev of [
      'sourceBinding=',
      'quantityRevision=',
      'schema-v1',
      'parentPricingScope.kind=',
      '含税13%（taxRate',
      'scope前价版',
      'NULL（本scope首价）',
      '原code',
      '准确AV',
    ]) {
      expect(ENTRY_SRC).not.toContain(dev);
    }
  });

  it('改为业务话：采购来源绑定/数量版本/沿用原范围/含税13%/首次定价/动作编号', () => {
    expect(ENTRY_SRC).toContain('采购来源绑定：');
    expect(ENTRY_SRC).toContain('采购数量版本与原始依据');
    expect(ENTRY_SRC).toContain('沿用原总范围的定价范围');
    expect(ENTRY_SRC).toContain('含税 13%、按重量计价、单位 kg');
    expect(ENTRY_SRC).toContain('价格政策 v4、舍入规则 v2、影响记录 04');
    expect(ENTRY_SRC).toContain('本范围首次定价（暂无前价）');
    expect(ENTRY_SRC).toContain('动作编号');
    expect(ENTRY_SRC).toContain('动作标识');
    expect(ENTRY_SRC).toContain('结果记录位置见下方数据出处');
    expect(ENTRY_SRC).toContain('本次补认的来源记录');
    expect(ENTRY_SRC).toContain('<summary>数据出处</summary>');
    expect(ENTRY_SRC).toContain('含税税率 taxRate=0.13');
  });

  it('AI 助手保留且边界说明可见', () => {
    const html = renderToStaticMarkup(<ReceivingWorkspace />);
    expect(html).toContain('AI 辅助核对 · 暂收与实收登记');
    expect(html).toContain('AI 只做单据与实物要素的比对提示，不替代称重、不开隔离位、不做实收确认或质量放行。');
    expect(html).toContain('AI 核对助手只帮你比对单据与实物要素，不替代称重、不开隔离位、不做实收确认或质量放行。');
  });
});

describe('P07 原能力保留与源码接线', () => {
  it('保留原办理能力（RcRealSummary + 5 动作/缺价队列/办理路线）', () => {
    expect(ENTRY_SRC).toContain('useReceivingSummary');
    expect(ENTRY_SRC).toContain('RcRealSummary');
    expect(ENTRY_SRC).toContain('receiving-stages');
    const html = renderToStaticMarkup(<ReceivingWorkspace />);
    expect(html).toContain('收货、实收与计价');
    expect(html).toContain('办理全程与岗位职责');
    expect(html).toContain('待定价收货队列');
  });

  it('方案指定端点已在收货目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/receiving-summary');
    expect(HOOK_SRC).toContain('/api/tnet/page/material-inbound-list');
    expect(HOOK_SRC).toContain('Accept');
  });

  it('核对面板只读：无写端点、不登记收货/计价', () => {
    expect(HOOK_SRC).not.toContain('POST');
    expect(HOOK_SRC).not.toMatch(/receiving\/create|inbound\/create|price\/confirm/);
    expect(PANEL_SRC).not.toContain('POST');
  });

  it('新增文件无 DRILL 样张、无禁词', () => {
    expect(HOOK_SRC).not.toContain('DRILL-');
    expect(PANEL_SRC).not.toContain('DRILL-');
    for (const w of BANNED) {
      expect(HOOK_SRC).not.toContain(w);
      expect(PANEL_SRC).not.toContain(w);
    }
  });
});
