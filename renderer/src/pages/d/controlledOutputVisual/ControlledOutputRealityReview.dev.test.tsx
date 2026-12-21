import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ControlledOutputRealityReview from './ControlledOutputRealityReview';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const HOOK_SRC = readSource('useControlledOutputReality.ts');
const REVIEW_SRC = readSource('ControlledOutputRealityReview.tsx');
const ENTRY_SRC = readSource('ControlledOutputWorkspace.tsx');
const CSS_SRC = readSource('output.css');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];

describe('N65 DOC-03 模板与受控输出真口径底数核对区（增量）', () => {
  it('hook 接五个真实只读端点（含 reportPreview / outputHistory / output/jobs）', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/reportPreview');
    expect(HOOK_SRC).toContain('/api/tnet/page/reportColumnsDraft');
    expect(HOOK_SRC).toContain('/api/tnet/page/outputHistory?pageSize=1');
    expect(HOOK_SRC).toContain('/api/tnet/output/jobs?pageSize=1');
    expect(HOOK_SRC).toContain('/api/tnet/page/report-correction-reality-summary');
  });

  it('hook 只读、不带写方法', () => {
    expect(HOOK_SRC).not.toMatch(/method:\s*['"](POST|PUT|DELETE|PATCH)/i);
    expect(HOOK_SRC).not.toMatch(/\/post|\/put|\/del|\/patch/i);
  });

  it('入口已挂载核对区', () => {
    expect(ENTRY_SRC).toContain("from './ControlledOutputRealityReview'");
    expect(ENTRY_SRC).toContain('<ControlledOutputRealityReview />');
  });

  it('面板声明 testid 与只读来源说明', () => {
    expect(REVIEW_SRC).toContain('data-testid="controlled-output-reality-review"');
    expect(REVIEW_SRC).toContain('数据模板与受控输出 · 输出侧当前记录（只读查看）');
    expect(REVIEW_SRC).toContain('以上数据取自本页现有业务记录，仅供核对，不会修改任何数据。');
  });

  it('面板覆盖五个底数标签且无禁词', () => {
    for (const label of ['报工产出历史', '产出批次', '生产报工', '报工更正申请', '报表预览三表行数']) {
      expect(REVIEW_SRC).toContain(label);
    }
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
    expect(HOOK_SRC).not.toContain('DRILL-');
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.cout-reality-review');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('SSR 首屏渲染出核对区且处于加载态', () => {
    const html = renderToStaticMarkup(<ControlledOutputRealityReview />);
    expect(html).toContain('data-testid="controlled-output-reality-review"');
    expect(html).toContain('数据模板与受控输出 · 输出侧当前记录（只读查看）');
    expect(html).toContain('正在读取报工与产出底数');
  });
});
