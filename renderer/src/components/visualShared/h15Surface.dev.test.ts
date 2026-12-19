import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

/**
 * H15 · 表层共享件-业务目录自曝话与库位提示标点（方案 §2）
 * 断言：BusinessDirectory 两页 note 无演示态自曝；LocationPicker 提示句无「文本节点以标点开头」写法；
 *       搜索/空态/清除与位置过滤逻辑未动。
 */
const HERE = dirname(fileURLToPath(import.meta.url));
const R = join(HERE, '../..');

describe('H15 表层共享件文案', () => {
  it('业务目录两页 note 改为「以下为常用业务入口；进入工作区后请按当前单据办理。」', () => {
    for (const f of [
      'pages/d/reviewProductionIndexVisual/ReviewProductionIndex.tsx',
      'pages/d/reviewSupportIndexVisual/ReviewSupportIndex.tsx',
    ]) {
      const src = readFileSync(join(R, f), 'utf-8');
      expect(src).toContain('以下为常用业务入口；进入工作区后请按当前单据办理。');
      expect(src).not.toContain('不表示该领域的全部页面或业务能力已完成');
      expect(src).not.toContain('不表示所有业务页面或交互均已完成');
      expect(src).not.toContain('代表性业务对照');
    }
  });

  it('BusinessDirectory 组件搜索/空态/清除逻辑保持（组件本身未改）', () => {
    const src = readFileSync(join(HERE, 'BusinessDirectory.tsx'), 'utf-8');
    expect(src).toContain('清除搜索');
    expect(src).toContain('没有找到相关业务');
    expect(src).toContain('显示 {visible.length} 个入口');
  });

  it('LocationPicker 提示：冒号并入链接文字，文本节点不以标点开头', () => {
    const src = readFileSync(join(HERE, 'LocationPicker.tsx'), 'utf-8');
    expect(src).toContain('取自<a href="#location-master">库位主数据</a>。仅列在用库位，停用与已合并的不出现。');
    expect(src).not.toContain('</a>：只列在用库位');
    expect(src).not.toContain('>库位主数据</a>：');
  });

  it('LocationPicker 只列在用库位的过滤与当前库位显示保持', () => {
    const src = readFileSync(join(HERE, 'LocationPicker.tsx'), 'utf-8');
    // 过滤在用与当前值展示仍在（结构与逻辑不动）
    expect(src).toContain('当前：');
    expect(src).toMatch(/options/);
  });

  it('LocationPicker 被 /page/aux-material 使用（方案点名 1 页）', () => {
    const src = readFileSync(join(R, 'pages/d/auxMaterialVisual/AuxMaterial.tsx'), 'utf-8');
    expect(src).toContain('LocationPicker');
  });
});
