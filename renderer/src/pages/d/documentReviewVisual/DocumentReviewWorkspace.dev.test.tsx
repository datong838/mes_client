import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import DocumentReviewWorkspace, { DOC_NODE_STEPS, DOC_STEPPER_GOAL } from './DocumentReviewWorkspace';
import DocumentRealityReview from './DocumentRealityReview';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const ENTRY_SRC = readSource('DocumentReviewWorkspace.tsx');
const REVIEW_SRC = readSource('DocumentRealityReview.tsx');
const HOOK_SRC = readSource('useDocumentReality.ts');
const CSS_SRC = readSource('document.css');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];

describe('N52 DOC-01 文件与审阅（增量改造）', () => {
  it('四节点定位条定义完整且当前第 1 节点', () => {
    expect(DOC_NODE_STEPS.length).toBe(4);
    expect(DOC_NODE_STEPS[0].state).toBe('current');
    expect(DOC_NODE_STEPS.map((s) => s.label)).toEqual(['文件与修订', '上传检疫', '独立审阅', '发布与受控读取']);
    expect(DOC_STEPPER_GOAL).toContain('文件与修订');
  });

  it('入口已挂 NodeStepper 与 DocumentRealityReview', () => {
    expect(ENTRY_SRC).toContain('NodeStepper steps={DOC_NODE_STEPS}');
    expect(ENTRY_SRC).toContain('<DocumentRealityReview />');
    expect(ENTRY_SRC).toContain("from './DocumentRealityReview'");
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
    for (const label of ['文档（新库）', '非占位文档', '修订', '已发布', '老库文件', '待审', '已审', '审阅任务']) {
      expect(REVIEW_SRC).toContain(label);
    }
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.doc-reality-review');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('渲染输出含节点条与核对区（SSR 首屏）', () => {
    const html = renderToStaticMarkup(React.createElement(DocumentReviewWorkspace));
    expect(html).toContain('document-reality-review');
    expect(html).toContain('node-stepper');
  });
});
