import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AppShell } from './AppShell';

/**
 * 左侧域菜单选中态（用户 2026-12-20 要求）：
 * 所有的主链路节点点开后，左边的域菜单都要有选中；域首页（/page/warehouse 等）之外的主链节点页
 * （/page/inventory、/page/stocktake …）按所属域回退到左侧域菜单项，不能出现「无选中」。
 */

const navActive = (html: string): string[] => {
  const out: string[] = [];
  const re = /class="nav-item active"[^>]*aria-label="([^"]+)"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) out.push(m[1]);
  return out;
};

describe('左侧域菜单选中态', () => {
  it('仓储主链节点页无精确菜单项时回退到「物料与仓储」', () => {
    for (const p of ['/page/inventory', '/page/stocktake', '/page/shipping', '/page/transport-delivery']) {
      const html = renderToStaticMarkup(<AppShell path={p}><div /></AppShell>);
      expect(navActive(html), p).toEqual(['物料与仓储']);
    }
  });

  it('域首页与其它域节点同样有选中', () => {
    expect(navActive(renderToStaticMarkup(<AppShell path="/page/warehouse"><div /></AppShell>))).toEqual(['物料与仓储']);
    expect(navActive(renderToStaticMarkup(<AppShell path="/page/quality-task-route"><div /></AppShell>))).toEqual(['质量与处置']);
    expect(navActive(renderToStaticMarkup(<AppShell path="/page/equipment-task-route"><div /></AppShell>))).toEqual(['设备与资源']);
  });

  it('已有精确菜单项不被打乱（我的工作 / 总览）；账表路由按方案 A 统一归物料与仓储', () => {
    expect(navActive(renderToStaticMarkup(<AppShell path="/workbench"><div /></AppShell>))).toEqual(['我的工作']);
    expect(navActive(renderToStaticMarkup(<AppShell path="/overview"><div /></AppShell>))).toEqual(['全站总览']);
    // 2026-12-20 方案 A：删「库存账表」菜单项后，6 条账表路由全部按域回退高亮「物料与仓储」
    expect(navActive(renderToStaticMarkup(<AppShell path="/stock/flow-balance"><div /></AppShell>))).toEqual(['物料与仓储']);
    expect(navActive(renderToStaticMarkup(<AppShell path="/stock/receipts"><div /></AppShell>))).toEqual(['物料与仓储']);
  });
});
