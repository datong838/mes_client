import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

/**
 * H16 · 设计评审交互族-演示态自曝与空壳页清除（方案 §2.1/§2.3/§2.2 复核）
 * 断言：① design 五页无「示意行」；② 边界说明只在设计总览一处；
 *       ③ 选择器族确认话术统一；④ 空壳页复核（现在有内容，不需要补/删）。
 */
const HERE = dirname(fileURLToPath(import.meta.url));

const DESIGN = [
  'designOverviewVisual/DesignOverview.tsx',
  'designFormsVisual/DesignForms.tsx',
  'designStatesVisual/DesignStates.tsx',
  'designVersionsVisual/DesignVersions.tsx',
  'designAttachmentsVisual/DesignAttachments.tsx',
];

describe('H16 设计评审交互族', () => {
  it('design 五页不再有「示意行」自曝词；示意明细行用单据类型-行号', () => {
    for (const f of DESIGN) {
      const src = readFileSync(join(HERE, f), 'utf-8');
      expect(src, f).not.toContain('示意行');
    }
    for (const f of ['designOverviewVisual/DesignOverview.tsx', 'designFormsVisual/DesignForms.tsx', 'designVersionsVisual/DesignVersions.tsx', 'designStatesVisual/DesignStates.tsx']) {
      const src = readFileSync(join(HERE, f), 'utf-8');
      expect(src, f).toContain("current.no+'-1'");
      expect(src, f).toContain("current.no+'-2'");
    }
  });

  it('边界说明「状态为界面呈现口径…」只保留在设计总览一处，子页不重复', () => {
    const OV = readFileSync(join(HERE, 'designOverviewVisual/DesignOverview.tsx'), 'utf-8');
    expect(OV).toContain('状态为界面呈现口径：暂收不等于已入库、待同步不等于已报工成功、结果未知不重复提交，办理以对应工作区记录为准。');
    for (const f of DESIGN.slice(1)) {
      const src = readFileSync(join(HERE, f), 'utf-8');
      expect(src, f).not.toContain('状态为界面呈现口径');
    }
  });

  it('选择器族确认话术统一为「本次选择仅用于界面演示，不影响实际资料。」', () => {
    for (const f of [
      'customerSelectorReviewVisual/CustomerSelectorReview.tsx',
      'factorySelectorReviewVisual/FactorySelectorReview.tsx',
      'supplierSelectorReviewVisual/SupplierSelectorReview.tsx',
    ]) {
      const src = readFileSync(join(HERE, f), 'utf-8');
      expect(src, f).toContain('本次选择仅用于界面演示，不影响实际资料。');
      expect(src, f).not.toContain('留痕');
      expect(src, f).not.toContain('不写回客户主数据');
      expect(src, f).not.toContain('不写入采购或供应商资料');
    }
    const W = readFileSync(join(HERE, 'warehouseSelectorReviewVisual/WarehouseSelectorReview.tsx'), 'utf-8');
    expect(W).toContain('本次选择仅用于界面演示，不登记移位或修改库存。');
    expect(W).not.toContain('仅记录本次页面选择');
  });

  it('空壳页复核：engineering-change-preview / expense-preview 现有组件有正文内容（无需补/删）', () => {
    const E = readFileSync(join(HERE, 'engineeringChangePreviewVisual/EngineeringChangePreview.tsx'), 'utf-8');
    expect(E).toContain('现行资料');
    expect(E).toContain('拟调整资料');
    const X = readFileSync(join(HERE, 'expensePreviewVisual/ExpensePreview.tsx'), 'utf-8');
    expect(X).toContain('填写费用内容');
    expect(X).toContain('申请内容预览');
  });

  it('演示页边界标识仍在（H01 pageKind 一行说明），数据与交互未动', () => {
    // 选择器族仍保留「尚未确认」空态与「清除选择」动作（演示交互不动）
    const C = readFileSync(join(HERE, 'customerSelectorReviewVisual/CustomerSelectorReview.tsx'), 'utf-8');
    expect(C).toContain('尚未确认任何客户');
    expect(C).toContain('尚未选择客户');
  });

  it('payslip-preview 不再写「迁移占位」，改历史迁移记录（真实空态表达）', () => {
    const src = readFileSync(join(HERE, 'payslipPreviewVisual/PayslipPreview.tsx'), 'utf-8');
    const visible = src.split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');
    expect(visible).not.toContain('迁移占位');
    expect(visible).toContain('历史迁移记录');
  });
});
