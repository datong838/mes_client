import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import QualityCaseWorkspace from './QualityCaseWorkspace';
import QualityCaseWorkspaceView, {
  CASE_ACTIONS,
  CASE_CLOSE_CHECKS,
  CASE_NODE_STEPS,
  CASE_BOUNDARY,
  CASE_STEP_TABS,
  CASE_ROLES,
  CASE_ROUTE_STEPS,
  CASE_STATUS_FILTERS,
  formatNumber,
  type QualityCaseViewProps,
} from './QualityCaseWorkspaceView';
import {
  EMPTY_QUALITY_CASE_SUMMARY,
  fetchQualityCaseSummary,
  normalizeQualityCaseSummary,
  QUALITY_CASE_SUMMARY_ENDPOINT,
  type JsonFetcher,
  type QualityCaseSummaryResponse,
} from './caseApi';

// 样本取自 2026-12-17 真实接口返回：
// GET /api/tnet/page/quality-case-summary →
//   cases 0 / measures 0 / dispositions 0 / effectiveness 0 / nonconformances 0
//   inspections 1 / inspectionResults 0 / physicalCases 0 / dispositionScopes 0 / dispositionEvidence 0
//   observations 0 / characteristics 1 / measurementAttempts 0
//   legacyItemTypes 7 / legacyInspectionProbe 1 / legacyFinishRows 307199
//   legacyQaPass1 3509 / legacyQaState2 26070 / legacyQaZero 277620
const REAL_SUMMARY: QualityCaseSummaryResponse = {
  summary: {
    cases: 0,
    measures: 0,
    dispositions: 0,
    effectiveness: 0,
    nonconformances: 0,
    inspections: 1,
    inspectionResults: 0,
    physicalCases: 0,
    dispositionScopes: 0,
    dispositionEvidence: 0,
    observations: 0,
    characteristics: 1,
    measurementAttempts: 0,
    legacyItemTypes: 7,
    legacyInspectionProbe: 1,
    legacyFinishRows: 307199,
    legacyQaPass1: 3509,
    legacyQaState2: 26070,
    legacyQaZero: 277620,
  },
  note: '客诉与质量案件的库全是空的；检验单头只有 1 张、没有检验结果行。',
};

function makeProps(overrides: Partial<QualityCaseViewProps> = {}): QualityCaseViewProps {
  return {
    tab: 'ledger',
    onTabChange: () => {},
    loading: false,
    error: null,
    onReload: () => {},
    summary: REAL_SUMMARY,
    statusFilter: 'all',
    onStatusFilterChange: () => {},
    drawerOpen: false,
    onDrawerOpenChange: () => {},
    ...overrides,
  };
}

describe('QualityCaseWorkspaceView（N37 · 客诉调查与效果验证）', () => {
  it('默认首屏：加载态、节点条、三页签与真实口径，无禁词', () => {
    const html = renderToStaticMarkup(<QualityCaseWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('当前节点 1/4');
    expect(html).toContain('data-testid="case-boundary"');
    expect(CASE_BOUNDARY).toContain('办理动作尚未开放');
    expect(html).toContain('aria-label="本页办理步骤"');
    expect(html).toContain('compact-tabs qcs-step-tabs');
    expect(html).toContain('1. 客诉登记');
    expect(html).toContain('2. 调查');
    expect(html).toContain('3. 措施');
    expect(html).toContain('4. 效果验证');
    expect(html).toContain('客诉台账（登记 / 列表）');
    expect(html).toContain('调查与措施（计划 / 证据）');
    expect(html).toContain('效果验证（复验 / 关案）');
    expect(html).toContain('正在读取客诉与质量案件数据');
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('真实数据渲染：零值真实空态、锚点 1 张、字典 7 类、qaState 原值计数', () => {
    const html = renderToStaticMarkup(<QualityCaseWorkspaceView {...makeProps()} />);
    expect(html).toContain('客诉调查与效果验证');
    expect(html).toContain('客诉 0 件 · 共 0 条');
    expect(html).toContain('暂无客诉（客诉 0 件');
    expect(html).toContain('检验单 1 条历史迁移记录（不是本批正式检验单）');
    expect(html).toContain('检验结果 0 行');
    expect(html).toContain('compact-dense');
    expect(html).toContain('＋ 新建客诉');
    expect(html).toContain('新建草稿');
    expect(html).toContain('提交登记');
    expect(html).not.toContain('客诉A');
    expect(html).not.toContain('DRILL');
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
    // 筛选 chips 齐全
    for (const f of CASE_STATUS_FILTERS) expect(html).toContain(f.label);
    // 4 岗位身份
    for (const r of CASE_ROLES) expect(html).toContain(r);
  });

  it('R35 甲档 4 段步骤条：自指节点已清除、4 个 tab 可点、常量保留；1/3 段 3 页签与上/下节点链接在', () => {
    const html = renderToStaticMarkup(<QualityCaseWorkspaceView {...makeProps()} />);
    expect(CASE_NODE_STEPS.map((s) => s.label)).toEqual(['客诉登记', '调查', '措施', '效果验证']);
    expect(CASE_NODE_STEPS[0].route).toBe('/page/quality-case');
    expect(CASE_STEP_TABS.map((t) => `${t.no}. ${t.label}`)).toEqual(['1. 客诉登记', '2. 调查', '3. 措施', '4. 效果验证']);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('aria-current="step"');
    expect(html).not.toContain('data-role="next"');
    expect(html).not.toContain('客诉登记 → 调查 → 措施 → 效果验证');
    expect((html.match(/role="tab"/g) || []).length).toBe(7); // 4 步骤 + 3 页签
    expect((html.match(/aria-selected="true"/g) || []).length).toBe(2); // 步骤条 1 段 + 页签 1 个
    expect(html).toContain('href="#/page/quality-scope"');
    expect(html).toContain('href="#/page/procurement"');
    expect(html).not.toContain('href="#/page/quality-case"');
    expect(html).not.toContain('QLT-04');
    expect(html).not.toContain('N37');
  });

  it('调查与措施页签：六步路线、7 列表格占位、规则与禁用的保存调查结论 / 添加措施', () => {
    const html = renderToStaticMarkup(<QualityCaseWorkspaceView {...makeProps({ tab: 'measure' })} />);
    expect(CASE_ROUTE_STEPS).toHaveLength(6);
    expect(CASE_ACTIONS).toHaveLength(6);
    expect(html).toContain('措施与执行证据');
    expect(html).toContain('保存调查结论');
    expect(html).toContain('添加措施');
    expect(html).toMatch(/disabled=""[^>]*>保存调查结论|<button[^>]*disabled[^>]*>保存调查结论/);
    for (const s of ['客诉登记', '调查', '措施计划', '执行证据', '独立效果复验', '关案']) {
      expect(html).toContain(s);
    }
    for (const h of ['#', '措施', '责任人', '计划完成', '实际完成', '执行证据', '状态']) {
      expect(html).toContain(`>${h}</th>`);
    }
    expect(html).toContain('规则：调查与措施分离（计划≠完成）');
    expect(html).toContain('措施 0 条、客户回应记录 0 条');
  });

  it('效果验证页签：复验表单、关案前核对 5 项与 qaState 原值计数', () => {
    const html = renderToStaticMarkup(<QualityCaseWorkspaceView {...makeProps({ tab: 'verify' })} />);
    expect(CASE_CLOSE_CHECKS).toHaveLength(5);
    expect(html).toContain('独立效果复验');
    expect(html).toContain('待复验 0');
    expect(html).toContain('复验人');
    expect(html).toContain('独立复验岗');
    expect(html).toContain('复验窗口');
    expect(html).toContain('复发范围');
    for (const c of ['有效', '无效', '暂不能确定']) expect(html).toContain(c);
    expect(html).toContain('保存复验');
    expect(html).toContain('提交关案批准');
    expect(html).toContain('关案前核对');
    expect(html).toContain('5 项');
    for (const c of CASE_CLOSE_CHECKS) expect(html).toContain(c);
    expect(html.match(/未开始/g)?.length).toBeGreaterThanOrEqual(5);
    expect(html).toContain('关案不代办退款或质量放行');
    expect(html).toContain('完工明细 307,199 行');
    expect(html).toContain('质量原值=1 3,509 行');
    expect(html).toContain('质量原值=2 26,070 行');
    expect(html).toContain('质量原值=0（未检）277,620 行');
    expect(html).toContain('检验项目字典 7 类');
    expect(html).toContain('完工质量原值口径尚未统一');
  });

  it('状态筛选：当前筛选 chip 高亮，客诉台账仍为真实空态', () => {
    const html = renderToStaticMarkup(
      <QualityCaseWorkspaceView {...makeProps({ statusFilter: 'closed' })} />,
    );
    expect(html).toMatch(/class="qcs-chip is-active" aria-pressed="true">已关案/);
    expect(html).toContain('暂无客诉（客诉 0 件');
    expect(html).toContain('共 0 条');
  });

  it('口径与来源抽屉：六节完整、写命令未挂 HTTP 如实说明', () => {
    const html = renderToStaticMarkup(<QualityCaseWorkspaceView {...makeProps({ drawerOpen: true })} />);
    expect(html).toContain('口径与来源');
    expect(html).toContain('真实来源与当前计数');
    expect(html).toContain('6 动作与边界');
    expect(html).toContain('6 步路线（责任岗与完成边界）');
    expect(html).toContain('未知回执与缺源');
    expect(html).toContain('后继岗位与不能越过的责任');
    expect(html).toContain('身份覆盖与待办推送口径');
    expect(html).toContain('现有数据：客诉 0 件');
    expect(html).toContain('处置范围 0、处置证据 0、检验观察 0');
    expect(html).toContain('完工明细上：完工 307,199 行');
    expect(html).toContain('六个办理动作尚未开放');
    expect(html).not.toContain('GET /api');
    expect(html).not.toContain('读 1 已接');
    expect(html).not.toContain('写 6 待接');
    expect(html).not.toMatch(/临时|测试|演示|示例|mock|Mock/);
  });

  it('错误态：业务化提示 + 重新读取', () => {
    const html = renderToStaticMarkup(
      <QualityCaseWorkspaceView {...makeProps({ error: '服务暂时不可用（HTTP 503）' })} />,
    );
    expect(html).toContain('role="alert"');
    expect(html).toContain('客诉口径读取失败');
    expect(html).toContain('服务暂时不可用（HTTP 503）');
    expect(html).toContain('重新读取');
  });

  it('真实请求路径与数字归一：唯一读端点、503/404 业务化报错', async () => {
    const urls: string[] = [];
    const fetcher: JsonFetcher = async (url) => {
      urls.push(url);
      return { ok: true, status: 200, json: async () => REAL_SUMMARY };
    };
    const res = await fetchQualityCaseSummary(fetcher);
    expect(urls).toEqual([QUALITY_CASE_SUMMARY_ENDPOINT]);
    expect(urls[0]).toBe('/api/tnet/page/quality-case-summary');
    expect(res.summary).toEqual(REAL_SUMMARY.summary);
    expect(res.note).toBe(REAL_SUMMARY.note);

    const strSummary = normalizeQualityCaseSummary({
      cases: '0',
      measures: '0',
      inspections: '1',
      legacyFinishRows: '307199',
      legacyQaZero: 'abc',
    });
    expect(strSummary.cases).toBe(0);
    expect(strSummary.inspections).toBe(1);
    expect(strSummary.legacyFinishRows).toBe(307199);
    expect(strSummary.legacyQaZero).toBe(0);
    expect(normalizeQualityCaseSummary(null)).toEqual(EMPTY_QUALITY_CASE_SUMMARY);

    const failing: JsonFetcher = async () => ({ ok: false, status: 503, json: async () => ({}) });
    await expect(fetchQualityCaseSummary(failing)).rejects.toThrow('服务暂时不可用（HTTP 503）');
    const missing: JsonFetcher = async () => ({ ok: false, status: 404, json: async () => ({}) });
    await expect(fetchQualityCaseSummary(missing)).rejects.toThrow('未找到对应记录');

    expect(formatNumber(307199)).toBe('307,199');
    expect(formatNumber(null)).toBe('—');
  });

  it('生产源码：接入真端点、无合成样张残留、无绿色状态色', () => {
    const dir = dirname(fileURLToPath(import.meta.url));
    const prod = ['caseApi.ts', 'QualityCaseWorkspace.tsx', 'QualityCaseWorkspaceView.tsx'];
    const source = prod.map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
    expect(source).toContain('/api/tnet/page/quality-case-summary');
    expect(source).not.toMatch(/DRILL|fixtures\.json|客诉A|客诉B|useWorkspaceReducer|useWorkspaceState|caseModel|typedCaseSources|张伟/);
    expect(source).not.toMatch(/#22c55e|#16a34a|#10b981|#0f766e|#047857/);
    const css = readFileSync(join(dir, 'qualityCaseWorkspace.css'), 'utf8');
    expect(css).not.toMatch(/#22c55e|#16a34a|#10b981|#0f766e|#047857/);
    expect(css).toContain('qcs-page');
  });
});
