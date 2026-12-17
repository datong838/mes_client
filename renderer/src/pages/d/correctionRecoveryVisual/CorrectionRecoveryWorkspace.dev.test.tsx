import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import CorrectionRecoveryWorkspace, {
  CREC_NODE_STEPS, CREC_STEPPER_GOAL, CREC_STEPPER_HINT,
} from './CorrectionRecoveryWorkspace';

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
describe('N61 顶部节点条（审计恢复四节点，当前=恢复执行）', () => {
  it('节点定义：当前第 4 节点，相邻前节点只读跳转', () => {
    expect(CREC_NODE_STEPS.map(s => s.label)).toEqual(['审计发现', '更正申请', '独立批准', '恢复执行']);
    expect(CREC_NODE_STEPS.filter(s => s.state === 'current').map(s => s.no)).toEqual([4]);
    expect(CREC_NODE_STEPS[0].state).toBe('done');
    expect(CREC_NODE_STEPS[2].state).toBe('todo');
    expect(CREC_STEPPER_GOAL).toBe('审计发现 → 更正申请 → 独立批准 → 恢复执行');
    expect(CREC_STEPPER_HINT).toContain('14');
    expect(CREC_STEPPER_HINT).toContain('459,860');
  });

  it('首屏渲染节点条：当前节点 4/4、只读说明', () => {
    const html = renderToStaticMarkup(<CorrectionRecoveryWorkspace />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 4/4');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('前后节点为只读跳转');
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

  it('保留原真口径面板与办理区（CrecRealSummary + 更正恢复主区仍在）', () => {
    expect(ENTRY_SRC).toContain('CrecRealSummary');
    expect(ENTRY_SRC).toContain('Recovery');
    expect(ENTRY_SRC).toContain("'./correctionRecovery.css'");
    expect(SUMMARY_SRC).toContain('correction-recovery-summary');
    const html = renderToStaticMarkup(<CorrectionRecoveryWorkspace />);
    expect(html).toContain('现有数据更正与恢复口径');
    expect(html).toContain('受准更正与临时占用恢复');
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
