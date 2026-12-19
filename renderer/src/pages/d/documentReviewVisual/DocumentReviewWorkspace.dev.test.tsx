import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import DocumentReviewWorkspace, { DOC_BOUNDARY } from './DocumentReviewWorkspace';
import DocumentRealityReview from './DocumentRealityReview';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const ENTRY_SRC = readSource('DocumentReviewWorkspace.tsx');
const REVIEW_SRC = readSource('DocumentRealityReview.tsx');
const HOOK_SRC = readSource('useDocumentReality.ts');
const CSS_SRC = readSource('document.css');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];

describe('N52 DOC-01 文件与审阅（增量改造）', () => {
  it('P18 子链路去重：源码与渲染均无 DOC_NODE_STEPS/NodeStepper', () => {
    expect(ENTRY_SRC).not.toContain('DOC_NODE_STEPS');
    expect(ENTRY_SRC).not.toContain('NodeStepper');
    expect(ENTRY_SRC).not.toContain('DOC_STEPPER_GOAL');
    expect(ENTRY_SRC).not.toContain('DOC_STEPPER_HINT');
    const html = renderToStaticMarkup(React.createElement(DocumentReviewWorkspace));
    expect(html).not.toContain('node-stepper');
    expect(html).not.toContain('子链路');
    expect(html).not.toContain('当前节点 1/4');
    // RealityReview 仍挂入口
    expect(ENTRY_SRC).toContain('<DocumentRealityReview />');
    expect(html).toContain('document-reality-review');
  });

  it('页头一句话只读范围说明', () => {
    expect(typeof DOC_BOUNDARY).toBe('string');
    expect(DOC_BOUNDARY).toContain('只读核对现有文件、修订与上传检疫底数');
    expect(DOC_BOUNDARY).toContain('在各对应页签办理');
    const html = renderToStaticMarkup(React.createElement(DocumentReviewWorkspace));
    expect(html).toContain('data-testid="doc-boundary"');
    expect(html).toContain(DOC_BOUNDARY);
  });

  it('hook 接三个真实只读端点（无写请求）', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/document-revision-reality');
    expect(HOOK_SRC).toContain('/api/tnet/page/document-journey-summary');
    expect(HOOK_SRC).toContain('/api/tnet/page/knowledgeTask');
    expect(HOOK_SRC).not.toMatch(/method:\s*['"]POST|\/post|\/put|\/del|\/patch/i);
  });

  it('页面目录含 /api/tnet/ 真实请求（基线要求）', () => {
    expect(HOOK_SRC + REVIEW_SRC).toContain('/api/tnet/');
  });

  it('面板声明只读核对与 testid，覆盖真口径字段', () => {
    expect(REVIEW_SRC).toContain('data-testid="document-reality-review"');
    expect(REVIEW_SRC).toContain('文件与审阅当前记录（只读查看）');
    for (const label of ['文档', '非历史默认文档', '修订', '已发布', '现有文件', '待审', '已审', '审阅任务']) {
      expect(REVIEW_SRC).toContain(label);
    }
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.doc-reality-review');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含核对区（SSR 首屏）', () => {
    const html = renderToStaticMarkup(React.createElement(DocumentReviewWorkspace));
    expect(html).toContain('document-reality-review');
  });

  it('口径业务化：渲染正文无表名/真口径/老库', () => {
    const html = renderToStaticMarkup(React.createElement(DocumentReviewWorkspace));
    const textOnly = html.replace(/(?:class|data-testid|aria-label)="[^"]*"/g, '');
    for (const w of ['document_revision','docFileDetails','knowledgeTask','ai_review_audit','kb_acl_binding','LEGACY','真口径','只做只读核对','老库']) {
      expect(textOnly).not.toContain(w);
    }
    // 数据卡业务名（源码断言，SSR 首屏 loading）
    expect(REVIEW_SRC).toContain('现有文件');
  });
});
