/**
 * export-surface.golden.test.ts —— renderer/collab 导出符号冻结（波 0 基线）。
 *
 * 端面 collab 层（im-client / group-store / http-im-bridge）的公开导出与类型
 * 在重构中必须保持兼容；本快照失败 = 端面契约被改。
 */
import { describe, expect, it } from 'vitest';

const MODULES = [
  './im-client.ts',
  './group-store.ts',
  './http-im-bridge.ts',
  './index.ts',
] as const;

describe('renderer collab 导出符号冻结', () => {
  for (const path of MODULES) {
    it(`${path} 导出符号不漂移`, async () => {
      const mod = (await import(path)) as Record<string, unknown>;
      expect(Object.keys(mod).sort()).toMatchSnapshot();
    });
  }
});
