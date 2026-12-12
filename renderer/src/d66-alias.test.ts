import { describe, expect, it } from 'vitest';
import { resolveAliasPath, resolveRoute } from './router.js';

describe('D-66 去掉 -demo 后缀 + 旧链接兼容 + 壳下线', () => {
  it('新路径能解析到页面（129 条之一）', () => {
    for (const p of ['/page/quote-review', '/page/sales-demand', '/page/print-fallback', '/page/customer-confirm']) {
      const r = resolveRoute(p);
      expect(r, `新路径应可解析: ${p}`).toBeTruthy();
      expect(r!.path).toBe(p);
    }
  });

  it('旧 -demo 地址回退到新路径，不 404', () => {
    for (const [oldP, newP] of [
      ['/page/quote-review-demo', '/page/quote-review'],
      ['/page/sales-demand-demo', '/page/sales-demand'],
      ['/page/print-fallback-demo', '/page/print-fallback'],
    ]) {
      expect(resolveAliasPath(oldP)).toBe(newP);
      expect(resolveRoute(oldP)?.path, `旧地址应能打开: ${oldP}`).toBe(newP);
    }
  });

  it('裸 id 形式（#xxx-demo）也能回退', () => {
    expect(resolveAliasPath('/sales-demand-demo')).toBe('/page/sales-demand');
    expect(resolveRoute('/sales-demand-demo')?.path).toBe('/page/sales-demand');
  });

  it('撞车 40 条的 -demo 已下线：旧地址回退到正式页，不再有壳路由', () => {
    for (const [oldP, formal] of [
      ['/page/aluminium-exchange-demo', '/page/aluminium-exchange'],
      ['/page/document-review-demo', '/page/document-review'],
      ['/page/production-remainder-demo', '/page/production-remainder'],
    ]) {
      // 正式页仍在且可解析
      expect(resolveRoute(formal), `正式页应存在: ${formal}`).toBeTruthy();
      // 旧 -demo 地址经别名回退到正式页
      expect(resolveAliasPath(oldP)).toBe(formal);
      expect(resolveRoute(oldP)?.path).toBe(formal);
    }
  });

  it('带 query 时保留 query', () => {
    expect(resolveAliasPath('/page/sales-demand-demo?tab=2')).toBe('/page/sales-demand?tab=2');
  });

  it('真 404 不被掩盖', () => {
    expect(resolveRoute('/page/definitely-not-exists-xyz')).toBeUndefined();
  });
});
