import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MoldFollowWorkspace, MOLD_SEGMENTS } from './MoldFollowWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROUTER_SRC = readFileSync(join(HERE, '..', 'router.tsx'), 'utf-8');

/**
 * F108 · 模具族 3 散页合并「模具跟进」（六域同构方案 §2）
 * 只并 3 个散页宿主（mold-life/tooling-journey/mold-retirement）；tooling A 层 3 页签不并。
 * 点段不跳页、主链锚 MOLD-01 不变；三路由注入完整 panels，不再出现点段空白或旧跨页页签残留。
 */
describe('F108 模具族 3 散页合并「模具跟进」', () => {
  it('三段按模具链顺序，旧跨页页签不并、每个分段有说明', () => {
    expect(MOLD_SEGMENTS.map((s) => s.path)).toEqual([
      '/page/mold-life',
      '/page/tooling-journey',
      '/page/mold-retirement',
    ]);
    expect(MOLD_SEGMENTS.every((s) => s.note.length > 0)).toBe(true);
  });

  it('渲染 3 个分段按钮（role=tab，仅当前选中）', () => {
    const html = renderToStaticMarkup(
      <MoldFollowWorkspace initial="/page/tooling-journey" panels={{}} />,
    );
    expect(html).toContain('role="tablist"');
    expect((html.match(/role="tab"/g) ?? []).length).toBe(3);
    expect((html.match(/aria-selected="true"/g) ?? []).length).toBe(1);
    expect(html).toContain('aria-label="模具跟进展分段"');
    expect(html).toContain('② 交接与维护跟进');
    expect(html).toContain('data-ledger-active="/page/tooling-journey"');
  });

  it('三条模具路由都接到合并页，且三个 panel 键齐全无 null（点段不空白）', () => {
    // 三条路由以 map 数组注入 <MoldFollowWorkspace initial={path}>，覆盖 domains/generatedClient 同路径
    for (const seg of MOLD_SEGMENTS) {
      expect(ROUTER_SRC, seg.path).toContain(`'${seg.path}',`);
    }
    const block = ROUTER_SRC.slice(
      ROUTER_SRC.indexOf('F108 · 模具族'),
      ROUTER_SRC.indexOf('F101 · 委外族'),
    );
    expect(block).toContain('<MoldFollowWorkspace');
    expect(block).toContain('initial={path}');
    // panels 三键必须都在，且没有 `'/page/x': null` 这种半截注入
    for (const seg of MOLD_SEGMENTS) {
      expect(block, seg.path).toContain(`'${seg.path}':`);
      expect(block, seg.path).not.toContain(`'${seg.path}': null`);
    }
  });

  it('两个 ProtoPage 页支持 embedded：合并页内撤掉旧跨页页签与自写模具链', () => {
    const files = [
      'pages/d/moldLife/moldLife.tsx',
      'pages/d/moldRetirement/moldRetirement.tsx',
    ];
    for (const rel of files) {
      const src = readFileSync(join(HERE, '..', rel), 'utf-8');
      expect(src, rel).toMatch(/embedded/);
      expect(src, rel).toMatch(/tabs=\{embedded \? undefined : \[/);
      expect(src, rel).toMatch(/stepLabel=\{embedded \? undefined : \{/);
      expect(src, rel).toMatch(/steps=\{embedded \? undefined : \[/);
    }
  });

  it('render 时按 initial 选段、切段只改 state 不改 hash（无 location/navigate 写入）', () => {
    const src = readFileSync(join(HERE, 'MoldFollowWorkspace.tsx'), 'utf-8');
    // 分段按钮只 setState，不写 window.location / hash
    expect(src).not.toMatch(/window\.location/);
    expect(src).not.toMatch(/navigate\(/);
    expect(src).toMatch(/onClick=\{\(\) => setState\(\{ route: initial, active: seg\.path \}\)\}/);
  });
});
