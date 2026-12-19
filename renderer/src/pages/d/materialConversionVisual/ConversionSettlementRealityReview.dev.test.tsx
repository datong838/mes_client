import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ConversionSettlementRealityReview from './ConversionSettlementRealityReview';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const HOOK_SRC = readSource('useConversionSettlementReality.ts');
const REVIEW_SRC = readSource('ConversionSettlementRealityReview.tsx');
const ENTRY_SRC = readSource('MaterialConversionWorkspace.tsx');
const CSS_SRC = readSource('materialConversion.css');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];

describe('N69 X-01 BUY-04 废铝换棒与委外差异结算交割真口径核对区（增量）', () => {
  it('hook 接四个真实只读端点（含 aluminiumExchange，无写请求）', () => {
    expect(HOOK_SRC).toContain('/api/tnet/page/aluminiumExchange');
    expect(HOOK_SRC).toContain('/api/tnet/page/material-outbound-list');
    expect(HOOK_SRC).toContain('/api/tnet/page/material-inbound-list');
    expect(HOOK_SRC).toContain('/api/tnet/material-requisition/list');
    expect(HOOK_SRC).not.toMatch(/method:\s*['"](POST|PUT|DELETE|PATCH)/i);
    expect(HOOK_SRC).not.toMatch(/\/post|\/put|\/del|\/patch/i);
  });

  it('入口已挂载核对区', () => {
    expect(ENTRY_SRC).toContain("from './ConversionSettlementRealityReview'");
    expect(ENTRY_SRC).toContain('<ConversionSettlementRealityReview />');
  });

  it('面板声明 testid 与只读来源说明', () => {
    expect(REVIEW_SRC).toContain('data-testid="conversion-settlement-reality-review"');
    expect(REVIEW_SRC).toContain('废铝换棒与委外差异结算当前记录（只读查看）');
    expect(REVIEW_SRC).toContain('以上数据取自本页现有业务记录，仅供核对，不会修改任何数据。');
  });

  it('面板覆盖六个底数标签且无禁词', () => {
    for (const label of ['换棒单', '铝废料物料', '铝棒出库累计(kg)', '材料出库', '材料入库', '领料单']) {
      expect(REVIEW_SRC).toContain(label);
    }
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
    expect(HOOK_SRC).not.toContain('DRILL-');
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.conv-settle-review');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('SSR 首屏渲染出核对区且处于加载态', () => {
    const html = renderToStaticMarkup(<ConversionSettlementRealityReview />);
    expect(html).toContain('data-testid="conversion-settlement-reality-review"');
    expect(html).toContain('废铝换棒与委外差异结算当前记录（只读查看）');
    expect(html).toContain('正在读取换棒单与材料流水底数');
  });

  it('页面目录含 /api/tnet/page/aluminiumExchange（基线验收端点）', () => {
    expect(HOOK_SRC + REVIEW_SRC).toContain('/api/tnet/page/aluminiumExchange');
  });
});
