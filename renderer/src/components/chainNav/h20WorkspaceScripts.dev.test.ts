import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

/**
 * H20 · 跨页语义块-工作区 AI 剧本预置结论与硬编码值清除（方案 §2.1/§2.2）
 */
const HERE = dirname(fileURLToPath(import.meta.url));
const WS = readFileSync(join(HERE, 'workspaceReviewScripts.ts'), 'utf-8');
const LINK = readFileSync(join(HERE, 'AiReviewLink.tsx'), 'utf-8');
const WS_BODY = WS.split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');

describe('H20 工作区 AI 剧本去预置结论与硬编码值', () => {
  it('33 条剧本非注释部分无「核对完成」预置结论', () => {
    expect(WS_BODY).not.toContain('核对完成');
  });

  it('33 条剧本无具体单号/数值/日期/版本（GJ-2026-101 / TR-1022 / MEM-0518 / 6063 等）', () => {
    for (const w of ['GJ-2026-101', 'TR-1022', 'MEM-0518', 'PO-2026-26', 'YL-2026-INTERVAL-A', '6063', '100 支', '1.02 吨', '2,790', '第 7 版', '2026-10-26', '10:00']) {
      expect(WS_BODY, w).not.toContain(w);
    }
    expect(WS_BODY).not.toMatch(/\d{4}-\d{2}-\d{2}|[A-Z]{2,}-\d{2,}|\d+:\d{2}/);
  });

  it('33 条全部保留 key/title/why/prompt，source/suggestion 改占位描述', () => {
    const entries = WS_BODY.match(/^  \w+: \{$/gm) || [];
    expect(entries.length).toBe(33);
    expect((WS_BODY.match(/title: '/g) || []).length).toBe(33);
    expect((WS_BODY.match(/why: '/g) || []).length).toBe(33);
    expect((WS_BODY.match(/prompt: '/g) || []).length).toBe(33);
    expect((WS_BODY.match(/source: '本页当前单据与当前对象（执行核对后按当前单据取数）'/g) || []).length).toBe(33);
    expect((WS_BODY.match(/suggestion: '待按当前单据核对：点「执行核对」后按当前提示词生成结论；无据项写「未取得」。'/g) || []).length).toBe(33);
  });

  it('prompt 去具体对象（生产订单 A / 6063 铝棒）', () => {
    expect(WS_BODY).toContain('核对本页当前生产订单本次挤出的产出要求');
    expect(WS_BODY).not.toContain('生产订单 A');
  });

  it('AiWorkspaceReview 未执行时用中性兜底 + pending 状态「尚未执行核对」', () => {
    const wsPart = LINK.slice(LINK.indexOf('export function AiWorkspaceReview'), LINK.indexOf('export function AiReviewPanel'));
    expect(wsPart).toContain('source={NEUTRAL_SOURCE}');
    expect(wsPart).toContain('suggestion={result || NEUTRAL_SUGGESTION}');
    expect(wsPart).toContain('pending={!result}');
    expect(wsPart).not.toContain('script.source');
    expect(wsPart).not.toContain('script.suggestion');
    // 状态话术
    expect(LINK).toContain("pending ? '尚未执行核对 · 点「执行核对」后由 AI 按当前提示词生成' : 'AI 已生成 · 待责任岗采纳'");
    // 真执行/未启用提示/采纳留档保留
    expect(LINK).toContain('AI 模块未启用');
    expect(LINK).toContain('本次核对结论已留档');
  });
});
