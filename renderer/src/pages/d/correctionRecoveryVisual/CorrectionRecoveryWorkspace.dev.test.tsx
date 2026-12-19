import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import CorrectionRecoveryWorkspace from './CorrectionRecoveryWorkspace';
import { describeCorrectionJourney } from './useCorrectionJourney';
import { describeCorrectionRecovery } from './useCorrectionRecoverySummary';

// 入口是重型办理区（useWorkspaceReducer + useLayoutEffect）。本卡不改它，
// 用 stub 隔离重依赖，单测只验证 N61 增量部分（节点条 + 审计差异真对象区）与入口接线。
vi.mock('./recoveryModel', async (importOriginal) => {
  const mod: any = await importOriginal();
  return {
    ...mod,
    F: { corrections: {}, holds: {} },
    initial: { group: 'correction', target: 'x', hold: 'h', results: {}, releaseResults: {}, resultSeals: {}, releaseSeals: {}, permissions: { read: false }, ack: false },
    currentTaskRecord: () => null,
    visibleRecord: () => null,
    routeFor: () => 'default',
    business: () => ({}),
    nativeBody: () => ({}),
    inputErrors: () => [],
  };
});

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'CorrectionRecoveryWorkspace.tsx'), 'utf-8');
const SUMMARY_SRC = readFileSync(join(HERE, 'useCorrectionRecoverySummary.ts'), 'utf-8');
const JOURNEY_SRC = readFileSync(join(HERE, 'useCorrectionJourney.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'AuditDifferencePanel.tsx'), 'utf-8');
// 「临时占用」是本页业务域名词（卡标题即含），不作为禁词；只禁真正的样张/占位词。
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

// N61 · SHOP-02 审计恢复与安全诊断（#/page/correction-recovery）
// 真读数：14 张契约表全 0 / 审计差异对象 4,778 项 / 业务底数报工 459,860 行。
describe('P10 子链路去重（跨域换名 + 死节点混合，R8/R11/E16/E20）', () => {
  it('源码不再保留四节点定义与 NodeStepper 引用', () => {
    expect(ENTRY_SRC).not.toContain('CREC_NODE_STEPS');
    expect(ENTRY_SRC).not.toContain('CREC_STEPPER_GOAL');
    expect(ENTRY_SRC).not.toContain('CREC_STEPPER_HINT');
    expect(ENTRY_SRC).not.toContain('NodeStepper');
    expect(ENTRY_SRC).not.toContain('/page/configuration-governance');
    expect(ENTRY_SRC).not.toContain('/page/reporting');
  });

  it('首屏无子链路节点条、无跨域假链接与死节点', () => {
    const html = renderToStaticMarkup(<CorrectionRecoveryWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('当前节点 4/4');
    expect(html).not.toContain('子链路');
    expect(html).not.toContain('其余节点为只读跳转');
    expect(html).not.toContain('href="#/page/configuration-governance"');
    expect(html).not.toContain('href="#/page/reporting"');
  });

  it('页头一句话说清只读范围与办理入口', () => {
    const html = renderToStaticMarkup(<CorrectionRecoveryWorkspace />);
    expect(html).toContain('本页只读核对审计差异与更正/恢复底数，按受准计划办理恢复；更正与恢复的写入动作尚未开放。');
  });
});

describe('N61 审计差异真对象区（读真端点，不拿合成案例当差异记录）', () => {
  it('渲染审计差异面板并给出加载口径（SSR 首屏为读取态，不断言真数）', () => {
    const html = renderToStaticMarkup(<CorrectionRecoveryWorkspace />);
    expect(html).toContain('data-testid="audit-difference-panel"');
    expect(html).toContain('审计差异对象');
    expect(html).toContain('正在核对排产项目计划与完工差异');
    expect(html).toContain('排产项目');
  });

  it('保留原底数面板与办理区（CrecRealSummary + 更正恢复主区仍在）', () => {
    expect(ENTRY_SRC).toContain('CrecRealSummary');
    expect(ENTRY_SRC).toContain('Recovery');
    expect(ENTRY_SRC).toContain("'./correctionRecovery.css'");
    expect(SUMMARY_SRC).toContain('correction-recovery-summary');
    const html = renderToStaticMarkup(<CorrectionRecoveryWorkspace />);
    expect(html).toContain('更正与恢复记录说明');
    expect(html).toContain('正在核对现有更正与恢复记录');
    expect(html).toContain('受准更正与临时占用恢复');
    const described = describeCorrectionRecovery({
      loading: false, error: '', correctionPlans: 0, correctionApplications: 0, correctionScopes: 0,
      correctionPayloads: 0, correctionBindings: 0, engineeringPlans: 0, engineeringTargets: 0,
      stockAdjustments: 0, payrollAdjustments: 0, laborCorrections: 0, physicalCorrections: 0,
      laborCostEvents: 0, allocationReversals: 0, reportRows: 459860, laborDays: 95486,
      paymentRows: 8531, stocktakeOrders: 2557, stocktakeLines: 3194,
    });
    expect(described).toContain('按现有数据如实展示：');
    expect(described).toContain('报工 459,860');
    expect(described).toContain('日工时 95,486');
    expect(described).toContain('付款明细 8,531');
    expect(described).toContain('盘点单 2,557（明细 3,194）');
    expect(described).not.toContain('库里');
  });

  it('契约表口径翻业务话：不出现契约表/合成案例/真口径/无记录', () => {
    const html = renderToStaticMarkup(<CorrectionRecoveryWorkspace />);
    expect(html).not.toMatch(/契约表/);
    expect(html).not.toMatch(/合成案例/);
    expect(html).not.toMatch(/真口径/);
    expect(html).not.toMatch(/无记录/);
    expect(ENTRY_SRC).toContain('更正与恢复相关记录尚未建立，暂无更正与恢复记录');
    expect(html).toContain('差异不等于已更正');
  });

  it('审计差异说明与状态列中文化（OPEN → 待处理，只改展示映射）', () => {
    const loading = describeCorrectionJourney({ loading: true, error: '', items: [], total: 0, note: '' });
    expect(loading).toContain('正在核对排产项目计划与完工差异');
    const out = describeCorrectionJourney({ loading: false, error: '', items: [], total: 4778, note: '' });
    expect(out).toContain('排产项目差异 4,778 项');
    expect(out).toContain('更正与恢复记录尚未建立');
    expect(out).not.toContain('契约表');
    expect(out).not.toContain('仍为 0');
    expect(PANEL_SRC).toContain("'OPEN'");
    expect(PANEL_SRC).toContain('待处理');
    expect(PANEL_SRC).toContain('stateLabel');
    expect(PANEL_SRC).not.toMatch(/\{i\.status \|\| '未标注'\}/);
    expect(PANEL_SRC).not.toContain('correction-journey 为空时');
    expect(PANEL_SRC).toContain('审计差异对象（排产项目计划与完工，只读）');
  });
});

describe('N61 源码接线：两端点已接、只读不改状态链、无禁词样张', () => {
  it('两真端点已在报工目录调真实请求', () => {
    expect(SUMMARY_SRC).toContain('/api/tnet/page/correction-recovery-summary');
    expect(JOURNEY_SRC).toContain('/api/tnet/page/correction-journey');
    expect(JOURNEY_SRC).toContain('Accept');
  });

  it('审计差异面板只读：无 fetch/POST、不写更正单', () => {
    expect(PANEL_SRC).not.toContain('fetch(');
    expect(PANEL_SRC).not.toContain('POST');
    expect(PANEL_SRC).not.toMatch(/correctionFollowUp|createCorrection|applyCorrection/);
  });

  it('新增文件无 DRILL 样张、无禁词', () => {
    for (const src of [JOURNEY_SRC, PANEL_SRC]) {
      expect(src).not.toContain('DRILL-');
      for (const w of BANNED) expect(src).not.toContain(w);
    }
  });
});
