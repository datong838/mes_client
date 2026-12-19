import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import AccountAccessWorkspace, { AC_NODE_STEPS, AC_STEPPER_GOAL, AC_BOUNDARY } from './AccountAccessWorkspace';
import AccountAccessRealityReview from './AccountAccessRealityReview';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const ENTRY_SRC = readSource('AccountAccessWorkspace.tsx');
const REVIEW_SRC = readSource('AccountAccessRealityReview.tsx');
const HOOK_SRC = readSource('useAccountAccessReality.ts');
const CSS_SRC = readSource('accountAccess.css');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];

describe('P36 死节点子链路清除与真值口径业务化（账号与权限）', () => {
  it('常量导出保留供测试；首屏不再渲染子链路节点条，边界句在页', () => {
    expect(AC_NODE_STEPS.length).toBe(4);
    expect(AC_NODE_STEPS[0].state).toBe('current');
    expect(AC_NODE_STEPS.map((s) => s.label)).toEqual(['账号与角色', '角色规则', '权限与范围', '授权与委托']);
    expect(AC_STEPPER_GOAL).toContain('账号与角色');
    const html = renderToStaticMarkup(React.createElement(AccountAccessWorkspace));
    expect(html).not.toContain('node-stepper');
    expect(html).toContain('data-testid="ac-boundary"');
    expect(AC_BOUNDARY).toContain('办理权限草稿');
    expect(AC_BOUNDARY).toContain('写动作尚未开放');
    expect(ENTRY_SRC).not.toContain('<NodeStepper steps={AC_NODE_STEPS}');
    expect(ENTRY_SRC).toContain('<AccountAccessRealityReview />');
    expect(ENTRY_SRC).toContain("from './AccountAccessRealityReview'");
  });

  it('正文无一次都没生效/办理流程演练/只做只读核对/真口径与 // 裸值', () => {
    const html = renderToStaticMarkup(React.createElement(AccountAccessWorkspace));
    const txt = html.replace(/<[^>]+>/g, ' ');
    for (const w of ['一次都没生效', '一次都没落库', '办理流程演练', '只做只读核对', '本页真口径', '用户账号 / /']) {
      expect(txt).not.toContain(w);
    }
    expect(ENTRY_SRC).toContain('尚未建立');
    expect(ENTRY_SRC).toContain('均有现有数据');
    expect(ENTRY_SRC).not.toContain('一次都没生效');
    // 常量 hint 仍含「一次都没落库」（不渲染，保留供引用）
  });

  it('hook 接两个真实只读端点（含 accounts，无写请求）', () => {
    expect(HOOK_SRC).toContain('/api/tnet/accounts');
    expect(HOOK_SRC).toContain('/api/tnet/page/account-access-summary');
    expect(HOOK_SRC).not.toMatch(/method:\s*['"]POST|\/post|\/put|\/del|\/patch/i);
  });

  it('页面目录含 /api/tnet/accounts 与 account-access-summary（基线要求）', () => {
    expect(HOOK_SRC + REVIEW_SRC).toContain('/api/tnet/accounts');
    expect(HOOK_SRC + REVIEW_SRC).toContain('/api/tnet/page/account-access-summary');
  });

  it('面板声明只读核对与 testid，覆盖真口径字段', () => {
    expect(REVIEW_SRC).toContain('data-testid="account-access-reality-review"');
    expect(REVIEW_SRC).toContain('账号与权限当前记录（只读查看）');
    for (const label of ['账号', '启用账号', '禁用账号', '角色绑定', '权限', '员工', '角色版', '角色规则', '派任', '范围版', '范围选择器', '委托', '紧急授权', '所有权复核']) {
      expect(REVIEW_SRC).toContain(label);
    }
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.ac-reality-review');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含节点条与核对区（SSR 首屏）', () => {
    const html = renderToStaticMarkup(React.createElement(AccountAccessWorkspace));
    expect(html).toContain('account-access-reality-review');
    expect(html).not.toContain('node-stepper');
    expect(html).toContain('ac-boundary');
  });
});
