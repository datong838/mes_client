import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import KnowledgeWikiWorkspace, { KW_NODE_STEPS, KW_STEPPER_GOAL } from './KnowledgeWikiWorkspace';
import KnowledgeRealityReview from './KnowledgeRealityReview';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const ENTRY_SRC = readSource('KnowledgeWikiWorkspace.tsx');
const REVIEW_SRC = readSource('KnowledgeRealityReview.tsx');
const HOOK_SRC = readSource('useKnowledgeReality.ts');
const CSS_SRC = readSource('wiki.css');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];

describe('N53 DOC-02 岗位知识库（增量改造）', () => {
  it('四节点定位条定义完整且当前第 1 节点', () => {
    expect(KW_NODE_STEPS.length).toBe(4);
    expect(KW_NODE_STEPS[0].state).toBe('current');
    expect(KW_NODE_STEPS.map((s) => s.label)).toEqual(['维护岗位知识库', '资料编写', '发布与停用', '阅读与确认']);
    expect(KW_STEPPER_GOAL).toContain('岗位知识库');
  });

  it('入口已挂 NodeStepper 与 KnowledgeRealityReview', () => {
    expect(ENTRY_SRC).toContain('NodeStepper steps={KW_NODE_STEPS}');
    expect(ENTRY_SRC).toContain('<KnowledgeRealityReview />');
    expect(ENTRY_SRC).toContain("from './KnowledgeRealityReview'");
  });

  it('hook 接三个真实只读端点（无写请求）', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/knowledge-reality');
    expect(HOOK_SRC).toContain('/api/tnet/page/wiki-drafts');
    expect(HOOK_SRC).toContain('/api/tnet/page/knowledgeScope');
    expect(HOOK_SRC).not.toMatch(/method:\s*['"]POST|\/post|\/put|\/del|\/patch/i);
  });

  it('页面目录含 /api/tnet/ 真实请求（基线要求）', () => {
    expect(HOOK_SRC + REVIEW_SRC).toContain('/api/tnet/');
  });

  it('面板声明只读核对与 testid，覆盖真口径字段', () => {
    expect(REVIEW_SRC).toContain('data-testid="knowledge-reality-review"');
    expect(REVIEW_SRC).toContain('岗位知识库当前记录（只读查看）');
    for (const label of ['知识库文章', '文章修订', '已发布', 'Wiki 草稿', '可检索文件']) {
      expect(REVIEW_SRC).toContain(label);
    }
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.kw-reality-review');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含节点条与核对区（SSR 首屏）', () => {
    const html = renderToStaticMarkup(React.createElement(KnowledgeWikiWorkspace));
    expect(html).toContain('knowledge-reality-review');
    expect(html).toContain('node-stepper');
  });
});
