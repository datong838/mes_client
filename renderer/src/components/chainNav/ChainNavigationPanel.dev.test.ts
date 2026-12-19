import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

/**
 * H11 · 属性文本-链路导航悬停提示路由锚点业务化（方案 §3 单处改动）
 * 断言：非当前节点 title 不再拼 node.href（#anchor），改为「点击前往」；
 * href/data-href/当前节点 title 不变。
 */

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(join(HERE, 'ChainNavigationPanel.tsx'), 'utf-8');

describe('H11 链路导航悬停提示路由锚点业务化', () => {
  it('非当前节点 title 用「点击前往」不再拼锚点', () => {
    expect(SRC).toContain('${node.scope} · 点击前往');
    expect(SRC).not.toContain('· 去 ${node.href}');
    expect(SRC).not.toContain('去 ${node.href}');
  });

  it('当前节点 title 与非当前语义保持（高亮＝当前位置 / 本域衔接段）', () => {
    expect(SRC).toContain('高亮＝当前位置，不需跳转');
    expect(SRC).toContain("'本域衔接段' : '本页所在段'");
  });

  it('href / data-href 绑定仍在（跳转能力与锚点不变）', () => {
    expect(SRC).toContain('href: node.href');
    expect(SRC).toContain('data-href={node.href}');
  });

  it('scope 关系词「本域页签 / 跨工作区」保留', () => {
    expect(SRC).toContain('${node.scope}');
  });
});
