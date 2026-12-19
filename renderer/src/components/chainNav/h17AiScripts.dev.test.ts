import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

/**
 * H17 · 跨页语义块（一）：AI 核对剧本兜底与采纳措辞（方案 §2.1/§2.2/§2.3）
 * 断言：① 岗位剧本无编造值（单号/人名/金额/日期），仅留提示词骨架
 *       ② AiRoleReview 不再回显剧本 source/suggestion，未核对显示中性话
 *       ③ 采纳措辞「已留档」不再声称回写业务记录；按钮「采纳并留档」
 *       ④ JourneyReview 台账无「本机留档」
 */
const HERE = dirname(fileURLToPath(import.meta.url));

const SCRIPTS = readFileSync(join(HERE, 'roleReviewScripts.ts'), 'utf-8');
const LINK = readFileSync(join(HERE, 'AiReviewLink.tsx'), 'utf-8');
const JOURNEY = readFileSync(join(HERE, '../visualShared/JourneyReview.tsx'), 'utf-8');

// 编造值词表（方案 §7 验收要点 + 原剧本内典型编造：单号/人名/金额/日期/批次）
const FABRICATED = /BJ-2026|PP-2026|FG-2026|GZ-11|LF-11|RW-2026|TS-2026|RangBu-11|ZS-11|PJ-2026|FH-2026|FP-2026|CK-11|SP-11|DB-1107|HY-11|WX-11|BH-11|KB-2026|GP-2026|XS-0|SP-2026|M-A01|M-B04|GP-2026|A-01|6063|252,720|252720|21,060|21060|19,850|19850|286,000|152,400|120,000|172,400|张伟|李芳|王强|王超|2026-11-\d|11-2\d|11-1\d/;

describe('H17 AI 核对剧本兜底与采纳措辞', () => {
  it('岗位剧本 26 岗 + 2 域无编造单号/人名/金额/日期', () => {
    // 只查非注释行（注释里的日期是文档署名日期，不是剧本内容）
    const body = SCRIPTS.split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');
    const m = body.match(FABRICATED);
    expect(m, m ? `命中「${m[0]}」` : undefined).toBeNull();
  });

  it('剧本只留提示词骨架（source/suggestion 字段已移除）', () => {
    expect(SCRIPTS).not.toMatch(/^\s*source:\s/m);
    expect(SCRIPTS).not.toMatch(/^\s*suggestion:\s/m);
    expect(SCRIPTS).toContain("'ROLE-01': {");
    expect(SCRIPTS).toContain("'ROLE-26': {");
  });

  it('典型岗位提示词保留核对要点（去值保值）', () => {
    expect(SCRIPTS).toContain('审价核对：本单报价的工价取数、铝价基准、折让边界是否在授权内；承诺条款是否越过商业批准权限。');
    expect(SCRIPTS).toContain('核对本单交付链路：拣配是否完成、发货通知是否开立、运输是否在窗、客户回签是否齐，梳理未完协调项。');
    // 域剧本 2 个仍在
    expect(SCRIPTS).toContain('finance: {');
    expect(SCRIPTS).toContain('document: {');
  });

  it('AiRoleReview 兜底为中性话：不回显剧本 source/suggestion', () => {
    expect(LINK).toContain("const NEUTRAL_SOURCE = '尚未核对：执行核对后取自当前单据原文';");
    expect(LINK).toContain("const NEUTRAL_SUGGESTION = '尚未核对：点「执行核对」由 AI 按当前提示词生成；无据项写「未取得」。';");
    // AiRoleReview 段内不再引用 script.source/script.suggestion
    const rolePart = LINK.slice(LINK.indexOf('export function AiRoleReview'), LINK.indexOf('export function AiWorkspaceReview'));
    expect(rolePart).not.toContain('script.source');
    expect(rolePart).not.toContain('script.suggestion');
    expect(rolePart).toContain('source={sourceText || NEUTRAL_SOURCE}');
    expect(rolePart).toContain('suggestion={result || NEUTRAL_SUGGESTION}');
    // 真执行/未启用提示/无据写未取得保留
    expect(rolePart).toContain('执行核对');
    expect(rolePart).toContain('AI 模块未启用');
    expect(LINK).toContain('无据项写「未取得」');
  });

  it('采纳措辞准确：已留档而非已回写业务记录；按钮「采纳并留档」', () => {
    expect(LINK).toContain('本次核对结论已留档');
    expect(LINK).toContain('采纳并留档');
    expect(LINK).not.toContain('已回写业务记录`');
    expect(LINK).not.toContain('>采纳并回写<');
    expect(LINK).toContain('AI 只给建议；采纳后留档本次核对结论，业务办理仍由责任岗完成');
    // 退回/撤销逻辑保留
    expect(LINK).toContain('退回修改');
    expect(LINK).toContain('撤销本次');
  });

  it('JourneyReview 台账改「本次留档」，无「本机留档」', () => {
    expect(JOURNEY).toContain('核对台账 · 本次留档 {ledger.length} 条');
    expect(JOURNEY).not.toContain('本机留档');
  });
});
