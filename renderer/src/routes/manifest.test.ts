import { describe, expect, it } from 'vitest';
import {
  RouteError,
  RouteTable,
  ROUTES,
  SURFACES,
  createRouteTable,
  manifest,
  resolveSurfaceEntry,
  routeTable,
  serializeManifest,
  validateRoute,
  validateSurfaces,
  type RouteDef,
} from './manifest.js';

const sample: RouteDef = {
  id: 'tnet.sample.list',
  domain: 'tnet',
  path: '/tnet/sample',
  kind: 'list',
  title: 'tnet.sample.list',
  requiresAuth: true,
};

describe('manifest 正常路径', () => {
  it('内置路由表可创建且包含六端入口', () => {
    const table = createRouteTable();
    expect(table.size).toBe(ROUTES.length);
    expect(SURFACES).toHaveLength(6);
    for (const s of SURFACES) {
      const entry = resolveSurfaceEntry(s.id, table);
      expect(entry.route.id).toBe(s.entryRouteId);
      expect(entry.path.startsWith('/')).toBe(true);
    }
  });

  it('按域与按端查询路由', () => {
    const table = createRouteTable();
    const tnet = table.listByDomain('tnet');
    expect(tnet.length).toBeGreaterThan(0);
    expect(tnet.every((r) => r.domain === 'tnet')).toBe(true);
    const kiosk = table.listBySurface('kiosk');
    expect(kiosk.every((r) => r.surfaces === undefined || r.surfaces.includes('kiosk'))).toBe(true);
  });

  it('路径匹配与参数填充', () => {
    const table = createRouteTable();
    const m = table.match('/tnet/device/42');
    expect(m.route.id).toBe('tnet.device.detail');
    expect(m.params).toEqual({ id: '42' });
    expect(table.buildPath('tnet.device.detail', { id: '42' })).toBe('/tnet/device/42');
  });

  it('序列化清单包含版本与路由', () => {
    const json = serializeManifest(routeTable);
    const parsed = JSON.parse(json) as { version: number; routes: unknown[] };
    expect(parsed.version).toBe(1);
    expect(parsed.routes.length).toBe(ROUTES.length);
    expect(manifest.version).toBe(1);
  });
});

describe('manifest 参数非法', () => {
  it('空 id 抛 E_ROUTE_ID_EMPTY', () => {
    expect(() => validateRoute({ ...sample, id: '' })).toThrowError(RouteError);
    try {
      validateRoute({ ...sample, id: '' });
    } catch (e) {
      expect((e as RouteError).code).toBe('E_ROUTE_ID_EMPTY');
    }
  });

  it('非法 path 抛 E_ROUTE_PATH_INVALID', () => {
    try {
      validateRoute({ ...sample, path: 'tnet/sample' });
      throw new Error('should throw');
    } catch (e) {
      expect((e as RouteError).code).toBe('E_ROUTE_PATH_INVALID');
    }
  });

  it('未知域 / 未知端 / 未知路由 / 缺参', () => {
    const table = createRouteTable();
    expect(() => table.listByDomain('nope' as never)).toThrowError(RouteError);
    expect(() => table.listBySurface('nope' as never)).toThrowError(RouteError);
    expect(() => table.get('nope.nope')).toThrowError(RouteError);
    expect(() => table.match('/nope/nope')).toThrowError(RouteError);
    try {
      table.buildPath('tnet.device.detail', {});
      throw new Error('should throw');
    } catch (e) {
      expect((e as RouteError).code).toBe('E_PARAM_MISSING');
    }
  });

  it('端定义校验：入口缺失抛 E_SURFACE_ENTRY_MISSING', () => {
    const table = new RouteTable();
    table.register(sample);
    expect(() =>
      validateSurfaces(
        [{ id: 'kiosk', entryRouteId: 'missing.route', domains: ['tnet'] }],
        table,
      ),
    ).toThrowError(RouteError);
  });
});

describe('manifest 重复提交幂等', () => {
  it('同 id 同内容重复注册不报错且数量不变', () => {
    const table = new RouteTable();
    table.register(sample);
    table.register(sample);
    expect(table.size).toBe(1);
  });

  it('同 id 不同内容抛 E_ROUTE_ID_DUPLICATE', () => {
    const table = new RouteTable();
    table.register(sample);
    try {
      table.register({ ...sample, title: 'changed' });
      throw new Error('should throw');
    } catch (e) {
      expect((e as RouteError).code).toBe('E_ROUTE_ID_DUPLICATE');
    }
  });

  it('重复创建内置路由表结果一致', () => {
    const a = createRouteTable();
    const b = createRouteTable();
    expect(a.size).toBe(b.size);
    expect(a.all().map((r) => r.id)).toEqual(b.all().map((r) => r.id));
  });
});
