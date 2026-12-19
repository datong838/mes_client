import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

/**
 * H12 · 服务端文案-说明句嵌入表名导致删词留洞（方案 §3.1/3.2）
 * 断言：8 个服务端 .page.ts 与 4 个前端说明常量，返回文案不再含
 *  表名（[a-z]+_[a-z_]+）/驼峰字段（statWorkerMonthly 等）/英文表名直接入句。
 */
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '../../..');
const SERVER = join(REPO, '../cloud/server/src/page');
const RENDERER = join(HERE, '..');

// 服务端 8 文件（H12 方案 3.1 点名）
const SERVER_FILES = [
  'equipment-maintenance-reality.page.ts',
  'futures-book-reality.page.ts',
  'document-revision-reality.page.ts',
  'master-imports-board.page.ts',
  'energy-summary.page.ts',
  'terminal-governance-summary.page.ts',
  'misc-flow.page.ts',
  'cost-monthly.page.ts',
];
// 前端 4 文件说明常量（方案 3.2 点名）
const FRONT_FILES: Array<[string, string]> = [
  ['pages/d/documentReviewVisual/DocumentReviewWorkspace.tsx', 'DocumentReviewWorkspace'],
  ['pages/d/knowledgeWikiVisual/KnowledgeWikiWorkspace.tsx', 'KnowledgeWikiWorkspace'],
  ['pages/d/knowledgeWikiVisual/KnowledgeRealityReview.tsx', 'KnowledgeRealityReview'],
  ['pages/d/costMonthlyVisual/CostMonthly.tsx', 'CostMonthly'],
];

// 方案 §6 词表：删英文 token 后留下的空位/系统词
const BANNED = /取\s*[（(]\s*|本页：\s*\d|；\s*\d|真实值在|非占位|逐表实测|LEGACY_DEFAULT|schema 探针|energy_meter_binding|mjsyjl|statusRaw|clpdbnr|statWorkerMonthly|produceFinishDetails|kb_article|knowledgeTask|ai_review_audit|document_revision|maintenance_order|commodity_trade|settlement_allocation|trade_settlement/;

/** 只抽取「含中文的字符串字面量」（返回给页面的说明句），排除 SQL、标识符、注释。 */
function chineseLiterals(src: string): string {
  const out: string[] = [];
  const noComments = src
    .split('\n')
    .filter((l) => !l.trim().startsWith('//') && !l.trim().startsWith('*') && !l.trim().startsWith('/*'))
    .join('\n');
  // 反引号模板与单/双引号字面量
  for (const re of [/`([^`]*)`/g, /'((?:[^'\\]|\\.)*)'/g, /"((?:[^"\\]|\\.)*)"/g]) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(noComments))) {
      let lit = m[1];
      // 排除内部路径型枚举标识符（legacy.full.produceFinishDetails 等 kind 值，非展示文案）
      lit = lit.replace(/legacy\.full\.[A-Za-z]+/g, '');
      if (/[\u4e00-\u9fa5]/.test(lit)) out.push(lit);
    }
  }
  return out.join('\n');
}

describe('H12 服务端说明句表名改业务对象', () => {
  for (const f of SERVER_FILES) {
    it(`server/${f} 说明句不含表名/驼峰字段`, () => {
      const src = chineseLiterals(readFileSync(join(SERVER, f), 'utf-8'));
      const m = src.match(BANNED);
      expect(m, m ? `命中「${m[0]}」` : undefined).toBeNull();
    });
  }

  it('equipment-maintenance：六类计数各有主语（维修事件/管控/完工/派工/备件领用/设备停机）', () => {
    const src = readFileSync(join(SERVER, 'equipment-maintenance-reality.page.ts'), 'utf-8');
    for (const w of ['维修事件', '管控', '完工', '派工', '备件领用', '设备停机', '历史默认记录']) expect(src).toContain(w);
  });

  it('document-revision：文件记录/文件版本/有效（非占位→有效）', () => {
    const src = readFileSync(join(SERVER, 'document-revision-reality.page.ts'), 'utf-8');
    expect(src).toContain('文件记录');
    expect(src).toContain('文件版本');
    expect(src).toContain('有效');
    expect(src).not.toContain('非占位');
  });

  it('cost-monthly outputNote 与 source 业务化（produceFinishDetails/clpdbnr 去除）', () => {
    const src = chineseLiterals(readFileSync(join(SERVER, 'cost-monthly.page.ts'), 'utf-8'));
    expect(src).toContain('完工产出按完工明细的数量统计');
    // 只检查含中文的返回文案字面量；kind 枚举 legacy.full.* 与注释不属展示面
    expect(src).not.toContain('produceFinishDetails');
    expect(src).not.toContain('clpdbnr');
  });

  for (const [f, label] of FRONT_FILES) {
    it(`renderer/${label} 说明常量不含表名/驼峰字段`, () => {
      const src = chineseLiterals(readFileSync(join(RENDERER, f), 'utf-8'));
      const m = src.match(BANNED);
      expect(m, m ? `命中「${m[0]}」` : undefined).toBeNull();
    });
  }

  it('DocumentReview 口径业务化（P18）：步骤 hint 随子链路删除，真值归核对区', () => {
    const src = readFileSync(join(RENDERER, 'pages/d/documentReviewVisual/DocumentReviewWorkspace.tsx'), 'utf-8');
    const review = readFileSync(join(RENDERER, 'pages/d/documentReviewVisual/DocumentRealityReview.tsx'), 'utf-8');
    expect(src).not.toContain('knowledgeTask');
    expect(src).toContain('DOC_BOUNDARY');
    expect(review).toContain('现有文件');
    expect(review).not.toContain('老库');
  });

  it('KnowledgeWiki 口径业务化（P17）：真值归 KnowledgeRealityReview 展示，工作区无表名', () => {
    const src = readFileSync(join(RENDERER, 'pages/d/knowledgeWikiVisual/KnowledgeWikiWorkspace.tsx'), 'utf-8');
    const review = readFileSync(join(RENDERER, 'pages/d/knowledgeWikiVisual/KnowledgeRealityReview.tsx'), 'utf-8');
    // P17：步骤条常量（含 0 条 hint）已随子链路删除；真值 0 由核对区按记录展示
    expect(src).not.toContain('kb_article');
    expect(src).toContain('KW_BOUNDARY');
    expect(review).toContain('当前没有知识库文章');
  });
});
