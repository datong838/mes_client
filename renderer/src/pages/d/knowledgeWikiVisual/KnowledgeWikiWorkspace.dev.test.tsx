import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import KnowledgeWikiWorkspace, { KW_BOUNDARY } from './KnowledgeWikiWorkspace';
import KnowledgeRealityReview from './KnowledgeRealityReview';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const ENTRY_SRC = readSource('KnowledgeWikiWorkspace.tsx');
const REVIEW_SRC = readSource('KnowledgeRealityReview.tsx');
const HOOK_SRC = readSource('useKnowledgeReality.ts');
const CSS_SRC = readSource('wiki.css');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];

describe('N53 DOC-02 岗位知识库（增量改造）', () => {
  it('P17 子链路去重：源码与渲染均无 KW_NODE_STEPS/NodeStepper', () => {
    expect(ENTRY_SRC).not.toContain('KW_NODE_STEPS');
    expect(ENTRY_SRC).not.toContain('NodeStepper');
    expect(ENTRY_SRC).not.toContain('KW_STEPPER_GOAL');
    expect(ENTRY_SRC).not.toContain('KW_STEPPER_HINT');
    const html = renderToStaticMarkup(React.createElement(KnowledgeWikiWorkspace));
    expect(html).not.toContain('node-stepper');
    expect(html).not.toContain('子链路');
    expect(html).not.toContain('当前节点 1/4');
    // RealityReview 仍挂入口
    expect(ENTRY_SRC).toContain('<KnowledgeRealityReview />');
    expect(html).toContain('knowledge-reality-review');
  });

  it('页头一句话只读范围说明', () => {
    expect(typeof KW_BOUNDARY).toBe('string');
    expect(KW_BOUNDARY).toContain('只读核对岗位知识库的现有文章与来源文件');
    expect(KW_BOUNDARY).toContain('在对应页签办理');
    const html = renderToStaticMarkup(React.createElement(KnowledgeWikiWorkspace));
    expect(html).toContain('data-testid="kw-boundary"');
    expect(html).toContain(KW_BOUNDARY);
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

  it('渲染输出含核对区（SSR 首屏）', () => {
    const html = renderToStaticMarkup(React.createElement(KnowledgeWikiWorkspace));
    expect(html).toContain('knowledge-reality-review');
  });

  it('口径业务化：渲染正文无 kb_article/kb_acl_binding/真无源/真底数/真口径', () => {
    const html = renderToStaticMarkup(React.createElement(KnowledgeWikiWorkspace));
    const textOnly = html.replace(/(?:class|data-testid|aria-label)="[^"]*"/g, '');
    expect(textOnly).not.toContain('kb_article');
    expect(textOnly).not.toContain('kb_acl_binding');
    expect(textOnly).not.toContain('真无源');
    expect(textOnly).not.toContain('真底数');
    expect(textOnly).not.toContain('真口径');
    // 空态业务话（SSR 首屏为 loading 态，空态句在数据返回后出现——源码断言）
    expect(REVIEW_SRC).toContain('当前没有知识库文章');
  });
});
