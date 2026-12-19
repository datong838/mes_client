import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import OriginalFacts from './OriginalFacts';

/**
 * H19 · 跨页语义块（三）：原记录要点翻译块裸值与开发话（方案 §2.1/§2.2/§2.3）
 */
const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(join(HERE, 'OriginalFacts.tsx'), 'utf-8');

describe('H19 原记录要点翻译块', () => {
  it('空值不再裸「—」，给中性业务兜底「暂无」', () => {
    expect(SRC).not.toContain("return '—'");
    expect(SRC).toContain("if (v === null || v === undefined || v === '') return '暂无';");
    const html = renderToStaticMarkup(React.createElement(OriginalFacts, { value: { status: 'pending', note: null, reason: '' }, fields: {} }));
    expect(html).toContain('待处理');
    expect(html).toContain('暂无');
    expect(html).not.toMatch(/<dd>—<\/dd>/);
  });

  it('未命中英文状态值兜底：可译则逐词翻译，否则标「其他」不直达', () => {
    const html = renderToStaticMarkup(React.createElement(OriginalFacts, { value: { status: 'in_progress', note: 'hold_count', reason: 'zzzUnknown' }, fields: {} }));
    expect(html).toContain('办理中');   // 扩充枚举
    expect(html).toContain('占用数量'); // 词表逐词翻译
    expect(html).toContain('其他');     // 翻不出兜底
    expect(html).not.toContain('zzzUnknown');
  });

  it('常见英文枚举已扩充（in_progress/submitted/dispatched 等）', () => {
    for (const kv of ["in_progress: '办理中'", "submitted: '已提交'", "dispatched: '已派工'", "confirmed: '已确认'", "retired: '已退役'"]) {
      expect(SRC).toContain(kv);
    }
  });

  it('脚注去「字段原名/技术原文」，改业务指引', () => {
    expect(SRC).toContain('原始记录以对应单据为准；此处只列便于核对的中文要点。');
    expect(SRC).not.toContain('字段原名与完整结构见下方技术原文');
  });

  it('字段翻译表与只读边界保留（不改写业务记录）', () => {
    expect(SRC).toContain('只做展示，不读取、不保存、不改写任何业务记录');
    expect(SRC).toContain('FIELD_LABELS');
    expect(SRC).toContain('VALUE_LABELS');
    // 有值文本仍原样（长文本截断保留）
    const html = renderToStaticMarkup(React.createElement(OriginalFacts, { value: { note: '现场已核对完毕', status: 'approved' }, fields: {} }));
    expect(html).toContain('现场已核对完毕');
    expect(html).toContain('已批准');
  });
});
