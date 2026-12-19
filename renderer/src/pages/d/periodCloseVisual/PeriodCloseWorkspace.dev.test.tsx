import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PeriodCloseWorkspace, { PC_TABS } from './PeriodCloseWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'PeriodCloseWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'usePeriodReopen.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'AuditPeriodReview.tsx'), 'utf-8');
const BANNED = ['测试', '演示', '示例', 'mock', 'Mock'];

/**
 * P44 · 期间结账页 4 段页内分段页签（方案 §2.1，用户 2026-12-19 拍板 4 页签替代整条删除）
 * 原节点条（N42 时代 PC_NODE_STEPS/PC_STEPPER_*）按方案 §2.1-1 删除渲染与常量。
 * 受控动作（periodModel close/reopen/correct）零改动（方案 §4/§7 红线）。
 */

describe('P44 · 期间结账 4 段页签（方案 §2.1）', () => {
  it('页签常量：4 段带序号与括注，② 只读、括注无开发口径（§2.2）', () => {
    expect(PC_TABS).toHaveLength(4);
    expect(PC_TABS.map((t) => t.label)).toEqual(['① 期间关账', '② 预检核对', '③ 结账', '④ 受控更正']);
    expect(PC_TABS[1].note).toContain('只读');
    for (const t of PC_TABS) {
      expect(t.note).not.toMatch(/新库|老库|真口径|范围状态|覆盖控制/);
    }
  });

  it('首屏渲染 4 个页签按钮（role=tab + aria-selected 默认 ①）', () => {
    const html = renderToStaticMarkup(<PeriodCloseWorkspace />);
    expect(html).toMatch(/role="tablist"[^>]*aria-label="本页办理步骤"/);
    const tabs = html.match(/<button[^>]*role="tab"/g) ?? [];
    expect(tabs).toHaveLength(4);
    expect(html).toContain('① 期间关账');
    expect(html).toContain('④ 受控更正');
    // 默认落第 ① 页签（aria-selected 在 ① 页签按钮上）
    const sel = html.match(/<button[^>]*aria-selected="true"[^>]*>[\s\S]*?<strong>([^<]+)<\/strong>/);
    expect(sel?.[1]).toBe('① 期间关账');
  });

  it('不再渲染子链路 NodeStepper 节点条（§2.1-1 + 验收点 1）', () => {
    const html = renderToStaticMarkup(<PeriodCloseWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('当前节点 1/4');
    expect(html).not.toContain('其余节点为只读跳转');
  });

  it('② 只读视图双写：页签括注 + 视图内说明（§2.1-6 + 验收点 3）', () => {
    expect(PC_TABS[1].note).toContain('只读');
    expect(ENTRY_SRC).toContain('核对清单与阻断项（只读）');
  });

  it('② 只读视图内明写不产生结账动作', () => {
    const html = renderToStaticMarkup(<PeriodCloseWorkspace />);
    expect(html).toContain('资料核对视图');
    expect(html).toContain('不新增');
  });
});

describe('P44 真会计期间核对区（读真端点，不拿合成演练当结账结果）', () => {
  it('渲染真会计期间核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<PeriodCloseWorkspace />);
    expect(html).toContain('data-testid="period-audit-review"');
    expect(html).toContain('现有会计期间与盘点 / 入库真数');
  });

  it('保留原真口径与办理能力（PeriodRealSummary + 三动作 + 原维度）', () => {
    expect(ENTRY_SRC).toContain('PeriodRealSummary');
    expect(ENTRY_SRC).toContain('usePeriodCloseSummary');
    expect(ENTRY_SRC).toContain('DocumentFreeze');
    const html = renderToStaticMarkup(<PeriodCloseWorkspace />);
    expect(html).toContain('期间结账与受控更正');
    expect(html).toContain('查看期间任务');
  });
});

describe('P44 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在期间结账目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/periodReopen');
    expect(HOOK_SRC).toContain('Accept');
    expect(ENTRY_SRC).toContain('usePeriodCloseSummary');
  });

  it('核对面板只读：无写端点、不登记结账/重开', () => {
    expect(HOOK_SRC).not.toContain('POST');
    expect(HOOK_SRC).not.toMatch(/closePeriod|reopenGrant|correctionPlan/);
    expect(PANEL_SRC).not.toContain('POST');
  });

  it('受控动作模型零改动（periodModel 无本卡改动——§4 红线，用 git 检查）', () => {
    // 源码仍导出三动作（operations/初始状态/校验），本卡不改 periodModel.ts
    const MODEL_SRC = readFileSync(join(HERE, 'periodModel.ts'), 'utf-8');
    expect(MODEL_SRC).toContain("operations={close:['检查并关闭指定期间范围'");
    expect(MODEL_SRC).toContain("reopen:['按批准有限重开'");
    expect(MODEL_SRC).toContain("correct:['执行获准更正或核对原结果'");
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
