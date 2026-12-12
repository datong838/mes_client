import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * AuxMaterial 数据层契约测试（2026-12-09，R10-V）。
 *
 * 为什么不是渲染测试：本仓库未安装 @testing-library/react / jsdom / happy-dom，
 * 不擅自加依赖。因此这里校验"数据层契约"，渲染结果由运行时验收兜底
 * （verify-pages 要求 /page/aux-material 业务请求 > 0，且表格行数 > 0）。
 *
 * 守住的四条（都是 12-08 那次返工的真实原因）：
 *   1) 领用/入库各发一次请求，direction 不同 —— 不能只调一侧
 *   2) 两个页签各自独立 <table> —— 不能再出现"同一 tbody 混两种口径"
 *   3) 分页 10 行且与 rows 同源 —— 不能出现"行数 17 但分页 10"
 *   4) 金额口径注释保留 —— 出库 csj 是金额（不是单价），改错会算错金额
 */

const HERE = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(HERE, 'AuxMaterial.tsx'), 'utf8');

describe('AuxMaterial 数据层契约', () => {
  it('领用与入库各发一次请求，direction 分别为 out / in', () => {
    expect(src).toContain('direction=${dir}');
    expect(src).toContain("load('out')");
    expect(src).toContain("load('in')");
  });

  it('两个页签各自独立表格，不共用一个 tbody', () => {
    const tables = src.match(/<table className="rp-table">/g) || [];
    expect(tables.length).toBeGreaterThanOrEqual(2);
    // 三元分支各自渲染一张表，是"一种口径一张表"的结构保证
    expect(src).toContain("tab === '领用' ? <table");
  });

  // 2026-12-12：12-08 起分页改成**服务端分页**（page/pageSize 下推，本页即当前页，不再 slice）。
  // 原断言 `rows.slice(...)` 校验的是已删除的客户端分页代码 —— 是过时测试，不是产品缺陷；
  // 改为校验当前契约：每页 10 行 + 请求带 page/pageSize + 不再本地切片。
  it('分页 10 行（服务端下推），页码与 total 同源', () => {
    expect(src).toContain('const PAGE = 10');
    expect(src).toContain('pageSize=${PAGE}');
    expect(src).toContain('Math.ceil(totalRows / PAGE)');
    expect(src).not.toContain('rows.slice((pageNo - 1)');
  });

  it('金额口径注释保留：出库 csj 是金额，不是单价', () => {
    expect(src).toContain('出库侧 `csj` 是**金额**不是单价');
  });
});
