import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { EngineeringFollowWorkspace, ENGINEERING_SEGMENTS } from './EngineeringFollowWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROUTER_SRC = readFileSync(join(HERE, '..', 'router.tsx'), 'utf-8');
const APP_SRC = readFileSync(join(HERE, 'AppShell.tsx'), 'utf-8');
const MAP_SRC = readFileSync(join(HERE, 'chainNav', 'workspacePageMap.ts'), 'utf-8');

/**
 * F110 · 工程族 3 散页合并「工程跟进」（六域同构方案 §2）
 * 只并 3 个散页宿主（customer-products/task-route/design-versions）；
 * /page/customer-engineering（销售域 SAL-05）与 A 层页签页不并。
 * 点段不跳页、主链锚 ENG-01 不变。
 */
describe('F110 工程族 3 散页合并「工程跟进」', () => {
  it('三段按工程链顺序，每个分段有说明', () => {
    expect(ENGINEERING_SEGMENTS.map((s) => s.path)).toEqual([
      '/engineering/customer-products',
      '/engineering/task-route',
      '/engineering/design-versions',
    ]);
    expect(ENGINEERING_SEGMENTS.every((s) => s.note.length > 0)).toBe(true);
  });

  it('渲染 3 个分段按钮（role=tab，仅当前选中）', () => {
    const html = renderToStaticMarkup(
      <EngineeringFollowWorkspace initial="/engineering/task-route" panels={{}} />,
    );
    expect(html).toContain('role="tablist"');
    expect((html.match(/role="tab"/g) ?? []).length).toBe(3);
    expect((html.match(/aria-selected="true"/g) ?? []).length).toBe(1);
    expect(html).toContain('aria-label="工程跟进展分段"');
    expect(html).toContain('② 工程任务路线');
    expect(html).toContain('data-ledger-active="/engineering/task-route"');
  });

  it('三条工程路由都接到合并页，且三个 panel 键齐全无 null（点段不空白）', () => {
    for (const seg of ENGINEERING_SEGMENTS) {
      expect(ROUTER_SRC, seg.path).toContain(`'${seg.path}',`);
    }
    const block = ROUTER_SRC.slice(
      ROUTER_SRC.indexOf('F110 · 工程族'),
      ROUTER_SRC.indexOf('F101 · 委外族'),
    );
    expect(block).toContain('<EngineeringFollowWorkspace');
    expect(block).toContain('initial={path}');
    for (const seg of ENGINEERING_SEGMENTS) {
      expect(block, seg.path).toContain(`'${seg.path}':`);
      expect(block, seg.path).not.toContain(`'${seg.path}': null`);
    }
  });

  it('三个 ProtoPage 页支持 embedded：合并页内撤掉旧跨页页签与自写工程链', () => {
    const files = [
      'pages/d/customerEngineering/customerEngineering.tsx',
      'pages/d/engineeringTaskRoute/engineeringTaskRoute.tsx',
      'pages/d/designVersions/designVersions.tsx',
    ];
    for (const rel of files) {
      const src = readFileSync(join(HERE, '..', rel), 'utf-8');
      expect(src, rel).toMatch(/embedded/);
      expect(src, rel).toMatch(/props\.embedded \? undefined : \[/);
      expect(src, rel).toMatch(/props\.embedded \? undefined : \{/);
    }
  });

  it('三条 /engineering/* 路由归 product-specification 域、锚落 ENG 段', () => {
    for (const seg of ENGINEERING_SEGMENTS) {
      expect(APP_SRC, seg.path).toContain(`['${seg.path}', 'product-specification']`);
    }
    for (const key of ['customer-products', 'task-route', 'design-versions']) {
      expect(MAP_SRC, key).toMatch(new RegExp(`\\['${key}','ENG-0[123]']`));
    }
  });

  it('排模号版本从 design 页型词根盲区排除（挂工程链），/page/* 版也归工程域', () => {
    const kind = readFileSync(join(HERE, 'pageKind.ts'), 'utf-8');
    expect(kind).toContain('engineering/design-versions');
    expect(kind).toContain('page/design-versions');
    expect(APP_SRC).toContain("['/page/design-versions', 'product-specification']");
  });

  it('render 时按 initial 选段、切段只改 state 不改 hash（无 location/navigate 写入）', () => {
    const src = readFileSync(join(HERE, 'EngineeringFollowWorkspace.tsx'), 'utf-8');
    expect(src).not.toMatch(/window\.location/);
    expect(src).not.toMatch(/navigate\(/);
    expect(src).toMatch(/onClick=\{\(\) => setState\(\{ route: initial, active: seg\.path \}\)\}/);
  });
});
