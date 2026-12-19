import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const HERE = dirname(fileURLToPath(import.meta.url));
const DOMAINS_SRC = readFileSync(join(HERE, '..', 'routes/domains.tsx'), 'utf-8');

/**
 * H03 · 六遗漏域共性（方案《六遗漏域共性-隐性越界英文标题与支撑页-域级方案-20261219》）
 * ① 5 支撑页 title 中文化（§2.2，path 不变）；② 隐性越界由 H01 页型/链收敛共享层承接（§2.1 登记项）；
 * ③ AI 入口不补空壳（§2.3，登记不动）。
 */

describe('H03 §2.2 英文 slug title 改中文（5 支撑页，path 不变）', () => {
  const cases: Array<[string, string]> = [
    // 注：review-role-browse / report-correction-preview 在 H01 批量中文化时已按组件 h1 取名
    // （按岗位浏览 / 报工数量更正——一词一义，不双名），本卡不重复改名
    ['role-todo-browse', '角色待办查看'],
    ['collaboration-conversation-workspace', '协同会话工作区'],
    ['task-filter-recovery-workspace', '任务筛选恢复工作区'],
  ];
  it.each(cases)('%s → %s（title 中文、path 原样）', (slug, cn) => {
    expect(DOMAINS_SRC).toMatch(new RegExp(`path: '/page/${slug}',\\s*\\n\\s*title: '${cn}',`));
  });

  it('六域不再有英文 slug title 残留（方案 §1.2 五页 + 顺带扫描）', () => {
    const pairs = DOMAINS_SRC.match(/path: '(\/page\/[\w-]+)',\s*\n\s*title: '([^']+)'/g) ?? [];
    const sixDomains = ['role-todo-browse', 'review-role-browse', 'collaboration-conversation-workspace',
      'task-filter-recovery-workspace', 'report-correction-preview'];
    for (const pair of pairs) {
      const slug = pair.match(/path: '\/page\/([\w-]+)'/)?.[1] ?? '';
      if (sixDomains.includes(slug)) {
        const title = pair.match(/title: '([^']+)'/)?.[1] ?? '';
        expect(title).toMatch(/[\u4e00-\u9fff]/);
      }
    }
  });
});

describe('H03 §2.1/§2.3 登记项（隐性越界共享层承接 / AI 不补空壳）', () => {
  it('链收敛共享层已存在（H01 pageKind + BusinessChainNavigation 窄屏规则承接，不逐页改）', () => {
    const pageKindSrc = readFileSync(join(HERE, 'pageKind.ts'), 'utf-8');
    expect(pageKindSrc).toContain('chainNavModeFor');
  });

  it('AI 登记口径：本卡零 AI 组件改动（不补空壳，源码无新增 AI 块）', () => {
    // H03 不引入任何 AI 组件/脚本（E12/E15：判据是"能核当前任务"而非外观强同）
    expect(DOMAINS_SRC).not.toMatch(/AiReviewPanel|AiWorkspaceReview.*H03/);
  });
});
