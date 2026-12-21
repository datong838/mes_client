import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PeopleFollowWorkspace, PEOPLE_SEGMENTS } from './PeopleFollowWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROUTER_SRC = readFileSync(join(HERE, '..', 'router.tsx'), 'utf-8');

/**
 * F109 · 人事族 2 散页合并「人事跟进」（六域同构方案 §2）
 * 只并 2 个散页宿主（people-qualifications/personnel-history）；people A 层 3 页签不并。
 * 点段不跳页、主链锚 HR-01 不变；两路由注入完整 panels，不再出现点段空白或旧跨页页签残留。
 */
describe('F109 人事族 2 散页合并「人事跟进」', () => {
  it('两段按人事链顺序，旧跨页页签不并、每个分段有说明', () => {
    expect(PEOPLE_SEGMENTS.map((s) => s.path)).toEqual([
      '/page/people-qualifications',
      '/page/personnel-history',
    ]);
    expect(PEOPLE_SEGMENTS.every((s) => s.note.length > 0)).toBe(true);
  });

  it('渲染 2 个分段按钮（role=tab，仅当前选中）', () => {
    const html = renderToStaticMarkup(
      <PeopleFollowWorkspace initial="/page/personnel-history" panels={{}} />,
    );
    expect(html).toContain('role="tablist"');
    expect((html.match(/role="tab"/g) ?? []).length).toBe(2);
    expect((html.match(/aria-selected="true"/g) ?? []).length).toBe(1);
    expect(html).toContain('aria-label="人事跟进展分段"');
    expect(html).toContain('② 岗位调动历史');
    expect(html).toContain('data-ledger-active="/page/personnel-history"');
  });

  it('两条人事路由都接到合并页，且两个 panel 键齐全无 null（点段不空白）', () => {
    for (const seg of PEOPLE_SEGMENTS) {
      expect(ROUTER_SRC, seg.path).toContain(`'${seg.path}',`);
    }
    const block = ROUTER_SRC.slice(
      ROUTER_SRC.indexOf('F109 · 人事族'),
      ROUTER_SRC.indexOf('F108 · 模具族'),
    );
    expect(block).toContain('<PeopleFollowWorkspace');
    expect(block).toContain('initial={path}');
    for (const seg of PEOPLE_SEGMENTS) {
      expect(block, seg.path).toContain(`'${seg.path}':`);
      expect(block, seg.path).not.toContain(`'${seg.path}': null`);
    }
  });

  it('两个 ProtoPage 页支持 embedded：合并页内撤掉旧跨页页签与自写人事链', () => {
    const files = [
      'pages/d/peopleQualifications/peopleQualifications.tsx',
      'pages/d/personnelHistory/personnelHistory.tsx',
    ];
    for (const rel of files) {
      const src = readFileSync(join(HERE, '..', rel), 'utf-8');
      expect(src, rel).toMatch(/embedded/);
      expect(src, rel).toMatch(/props\.embedded \? undefined : \[/);
      expect(src, rel).toMatch(/props\.embedded \? undefined : \{/);
    }
  });

  it('people-qualifications 段位锚登记在 people 域（消除 special）', () => {
    const map = readFileSync(join(HERE, 'chainNav', 'workspacePageMap.ts'), 'utf-8');
    const peopleStart = map.indexOf('people:[');
    const anchorPos = map.indexOf("['people-qualifications','HR-01']");
    // 锚必须存在，且落在 people 域块内（块起点之后、下一个域块之前）
    expect(anchorPos).toBeGreaterThan(peopleStart);
    const nextDomainPos = map.indexOf('\n ],', peopleStart);
    expect(anchorPos).toBeLessThan(nextDomainPos);
  });

  it('render 时按 initial 选段、切段只改 state 不改 hash（无 location/navigate 写入）', () => {
    const src = readFileSync(join(HERE, 'PeopleFollowWorkspace.tsx'), 'utf-8');
    expect(src).not.toMatch(/window\.location/);
    expect(src).not.toMatch(/navigate\(/);
    expect(src).toMatch(/onClick=\{\(\) => setState\(\{ route: initial, active: seg\.path \}\)\}/);
  });
});
