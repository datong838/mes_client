import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { resolvePageKind, PAGE_KIND_LABEL, chainNavModeFor } from './pageKind';

const HERE = dirname(fileURLToPath(import.meta.url));
const RENDERER_ROOT = join(HERE, '..');
const DOMAINS_SRC = readFileSync(join(RENDERER_ROOT, 'routes/domains.tsx'), 'utf-8');
const APPSHELL_SRC = readFileSync(join(RENDERER_ROOT, 'components/AppShell.tsx'), 'utf-8');

/**
 * H01 · 三未扫页面族共性（方案《三未扫页面族共性-导航壳页型豁免与隐性越界-域级方案-20261219》）
 * 共享层三件：页型元数据（§2.1）、窄屏链收敛（§2.2）、title 批量中文化（§2.3）。
 */

describe('H01 §2.1 页型元数据（导航壳引入页型概念）', () => {
  it('移动端作业页（page/m/ 前缀与 mobile-* 路由）→ mobile', () => {
    expect(resolvePageKind('/page/mobile-approvals')).toBe('mobile');
    expect(resolvePageKind('/page/mobile-inspection')).toBe('mobile');
    expect(resolvePageKind('/page/warehouse-mobile-receiving')).toBe('mobile');
  });

  it('评审目录页（review-*）→ review', () => {
    expect(resolvePageKind('/page/review-portal')).toBe('review');
    expect(resolvePageKind('/page/review-walkthrough')).toBe('review');
    expect(resolvePageKind('/page/people-review-walkthrough')).toBe('review');
  });

  it('设计演示页（design-* / selector-review / preview 类）→ design', () => {
    expect(resolvePageKind('/page/design-overview')).toBe('design');
    expect(resolvePageKind('/page/customer-selector-review')).toBe('design');
    expect(resolvePageKind('/page/engineering-change-preview')).toBe('design');
  });

  it('业务办理页 → business（默认，不误伤）', () => {
    expect(resolvePageKind('/page/period-close')).toBe('business');
    expect(resolvePageKind('/page/quotation')).toBe('business');
    expect(resolvePageKind('/page/quality')).toBe('business');
    expect(resolvePageKind('/')).toBe('business');
  });

  it('页型标识话（§2.4 边界分级）：四种页型各一句标准话', () => {
    expect(PAGE_KIND_LABEL.mobile).toContain('正式办理在工作区');
    expect(PAGE_KIND_LABEL.review).toContain('界面预览');
    expect(PAGE_KIND_LABEL.design).toContain('界面演示');
    expect(PAGE_KIND_LABEL.business).toBe('');
  });

  it('页型 → 链导航形态（§2.1：业务全链/移动收敛/评审设计豁免）', () => {
    expect(chainNavModeFor('business')).toBe('full');
    expect(chainNavModeFor('mobile')).toBe('compact');
    expect(chainNavModeFor('review')).toBe('none');
    expect(chainNavModeFor('design')).toBe('none');
  });
});

describe('H01 §2.2 AppShell 按页型豁免链导航（根因一次改）', () => {
  it('AppShell 注入 BusinessChainNavigation 前判页型（评审/设计页不挂业务链）', () => {
    expect(APPSHELL_SRC).toMatch(/resolvePageKind|pageKind/);
    expect(APPSHELL_SRC).toMatch(/chainNavModeFor/);
  });
});

describe('H01 §2.3 title 批量中文化（三族约 60 页英文 slug → 中文）', () => {
  it('三族代表页 title 已中文化（domains.tsx）', () => {
    expect(DOMAINS_SRC).not.toMatch(/title: 'mobile-approvals'/);
    expect(DOMAINS_SRC).not.toMatch(/title: 'review-portal'/);
    expect(DOMAINS_SRC).not.toMatch(/title: 'design-overview'/);
    expect(DOMAINS_SRC).toMatch(/path: '\/page\/mobile-approvals',\s*\n\s*title: '([^m][^']*)'/);
  });

  it('评审族 walkthrough 页 title 中文化', () => {
    expect(DOMAINS_SRC).not.toMatch(/title: 'review-walkthrough'/);
    expect(DOMAINS_SRC).not.toMatch(/title: 'review-order-walkthrough'/);
  });

  it('设计族 title 中文化', () => {
    expect(DOMAINS_SRC).not.toMatch(/title: 'design-forms'/);
    expect(DOMAINS_SRC).not.toMatch(/title: 'customer-selector-review'/);
  });

  it('移动端族 14 页 title 全中文化', () => {
    for (const slug of [
      'mobile-approvals', 'mobile-inspection', 'mobile-pick', 'mobile-receiving',
      'mobile-tasks', 'mobile-payroll-question', 'mobile-notice-todo', 'mobile-approval-view',
      'mobile-inspection-draft', 'mobile-document-comment', 'mobile-expense-draft',
      'mobile-improvement-progress', 'mobile-task-handoff-draft', 'warehouse-mobile-receiving',
    ]) {
      expect(DOMAINS_SRC).not.toMatch(new RegExp(`title: '${slug}'`));
    }
  });

  it('中文名非空且不为纯 ASCII（防改空/改错）', () => {
    const pairs = DOMAINS_SRC.match(/path: '(\/page\/(?:mobile|design|review|customer-selector|supplier-selector|engineering-change-preview|expense-preview)[\w-]*)',\s*\n\s*title: '([^']+)'/g) ?? [];
    for (const pair of pairs) {
      const title = pair.match(/title: '([^']+)'/)?.[1] ?? '';
      expect(title.length).toBeGreaterThan(1);
      expect(title).toMatch(/[\u4e00-\u9fff]/);
    }
  });
});
