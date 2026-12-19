import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

/**
 * H18 · 跨页语义块（二）：任务旅程与核对台账开发话清除（方案 §2.1/§2.2）
 */
const HERE = dirname(fileURLToPath(import.meta.url));
const TJ = readFileSync(join(HERE, 'TaskJourney.tsx'), 'utf-8');
const TJV = readFileSync(join(HERE, 'TaskJourneyView.tsx'), 'utf-8');

const BANNED = /内部读取|内部接续|writer|正式MES|正式 MES|MES API|511|line\//;

describe('H18 任务旅程与核对台账开发话清除', () => {
  it('TaskJourney.tsx 折叠话术去开发话（内部读取/writer/511/line/MES API）', () => {
    expect(TJ).not.toMatch(BANNED);
    expect(TJ).toContain('<summary>核对实际原结果与来源</summary>');
    expect(TJ).toContain('当前读取到的原结果可能缺少额度版本、候选与新安排的发现信息，差异待补；这里只读取本会话已留存的原件供核对，不代表有新的业务记录。');
  });

  it('TaskJourneyView.tsx 折叠话术去「内部接续/不代正式MES服务」', () => {
    expect(TJV).not.toMatch(BANNED);
    expect(TJV).toContain('<summary>核对实际原结果与来源</summary>');
    expect(TJV).toContain('当前只按本会话已留存的原件接续，不改动业务记录；原结果与当前读取权限分别核对。');
  });

  it('技术原文折叠（pre JSON）保留，默认收起', () => {
    for (const src of [TJ, TJV]) {
      expect(src).toContain('<details><summary>核对实际原结果与来源</summary>');
      expect(src).toContain('<pre>{JSON.stringify(handoff');
      expect(src).toContain('</pre></details>');
    }
  });

  it('保留项不动：本次选择已同步到协同对话 / 岗位选择不产生业务许可 等', () => {
    expect(TJV).toContain('本次选择已同步到协同对话');
  });
});
