import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

/**
 * H13 · 服务端文案-运行痕迹与系统词外露清除（方案 §3.1/§3.2/§3.3）
 * 断言：9 页来源（服务端 4 + 前端 8）可见文案不再含 系统词/运行痕迹/原码直出标签；
 * 原码值本身保留（不猜码表）。
 */
const HERE = dirname(fileURLToPath(import.meta.url));
const SERVER = join(HERE, '../../../../cloud/server/src/page');
const RENDERER = join(HERE, '..');

const BANNED = /探针|库内|真无源|只读真库|无写入服务|逐表实测|迁移占位|非占位|实测全为 0|状态码 0|状态码按原值|真实值在|schema 探针|本页真口径|本页只做仅供参考|九张表|六张表|读取端点/;

function chineseLiterals(src: string): string {
  const out: string[] = [];
  const noComments = src
    .split('\n')
    .filter((l) => !l.trim().startsWith('//') && !l.trim().startsWith('*') && !l.trim().startsWith('/*'))
    .join('\n');
  for (const re of [/`([^`]*)`/g, /'((?:[^'\\]|\\.)*)'/g, /"((?:[^"\\]|\\.)*)"/g]) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(noComments))) {
      if (/[\u4e00-\u9fa5]/.test(m[1])) out.push(m[1]);
    }
  }
  return out.join('\n');
}

describe('H13 运行痕迹与系统词外露清除', () => {
  for (const f of ['misc-flow.page.ts', 'spec-masters.page.ts', 'finance-reality.page.ts', 'people-reality.page.ts']) {
    it(`server/${f} 中文文案不含系统词/运行痕迹`, () => {
      const src = chineseLiterals(readFileSync(join(SERVER, f), 'utf-8'));
      const m = src.match(BANNED);
      expect(m, m ? `命中「${m[0]}」` : undefined).toBeNull();
    });
  }

  for (const f of [
    'pages/d/moldUsageVisual/MoldUsage.tsx',
    'pages/d/managementMetricsVisual/ManagementMetrics.tsx',
    'pages/d/qualityScopeVisual/QualityScopeWorkspace.tsx',
    'pages/d/qualityScopeVisual/QualityScopeReview.tsx',
    'pages/d/knowledgeWikiVisual/KnowledgeWikiWorkspace.tsx',
    'pages/d/improvementCasesVisual/ImprovementCasesWorkspace.tsx',
    'pages/d/masterImportsVisual/MasterImportsWorkspace.tsx',
    'pages/d/peopleVisual/PersonAttachments.tsx',
  ]) {
    it(`renderer/${f.split('/').pop()} 中文文案不含系统词`, () => {
      const src = chineseLiterals(readFileSync(join(RENDERER, f), 'utf-8'));
      const m = src.match(BANNED);
      expect(m, m ? `命中「${m[0]}」` : undefined).toBeNull();
    });
  }

  it('模具使用页：徽标用 C1 mjzt 字典业务词（B110 落地后口径）', () => {
    const src = readFileSync(join(RENDERER, 'pages/d/moldUsageVisual/MoldUsage.tsx'), 'utf-8');
    // B110（C1 字典落地）：状态徽标从「状态未明（代码 X）」改为 mjzt 字典业务词（共享库 domainStatusLabel）
    expect(src).toContain('statusLabel(item.statusRaw)');
    expect(src).toContain('statusLabel(mold.statusRaw)');
    expect(src).not.toContain('状态码 {dash(');
    expect(src).toContain('维护参考值尚未录入，因此不显示剩余次数');
  });

  it('misc-flow 模具状态说明：6 种取值不推断含义（不猜码表）', () => {
    const src = readFileSync(join(SERVER, 'misc-flow.page.ts'), 'utf-8');
    expect(src).toContain('模具状态有 6 种取值（01、02、03、08、13、14），现有资料没有对应的中文名称；页面按原代码展示，不推断含义。');
  });

  it('管理指标：截至时间未标注（现有记录未提供）', () => {
    const src = readFileSync(join(RENDERER, 'pages/d/managementMetricsVisual/ManagementMetrics.tsx'), 'utf-8');
    expect(src).toContain('截至时间未标注（现有记录未提供）');
  });
});
