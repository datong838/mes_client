import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

/**
 * H07 · 域内子面板「落库/本机/端点」话术清除（方案 §3.1/3.2/3.3）
 * 断言：30 个点名子面板的可见文案（排除源码注释行）不含 3.3 词表。
 */

const HERE = dirname(fileURLToPath(import.meta.url));

// 方案 §3.3 点名的 30 个子面板（重点 2 个 + 其余 28 个）
const SUBPANELS = [
  'quotationVisual/QuotationWorkspaceView.tsx',
  'salesHandoffVisual/SalesHandoffWorkspaceView.tsx',
  'salesSettlementVisual/SettlementCasePanel.tsx',
  'payrollCalculationVisual/LegacyPayrollCalculationWorkspace.tsx',
  'payrollCalculationVisual/CalculationUI.tsx',
  'productionSourcesVisual/LifecycleFactCard.tsx',
  'engineeringBundle/EngineeringSourceInventoryView.tsx',
  'engineeringBundle/NestedRootBomDraft.tsx',
  'engineeringBundle/RouteDraftSession.tsx',
  'engineeringBundle/OperationEnvironmentViews.tsx',
  'inspectionVisual/PhysicalMeasurementWorkspace.tsx',
  'inspectionVisual/InspectionWorkspace.tsx',
  'salesOrdersVisual/OrderMaterializationWorkspace.tsx',
  'salesOrdersVisual/OrderDraftWorkspace.tsx',
  'salesOrdersVisual/LocalOrderLifecycleWorkspace.tsx',
  'controlledOutputVisual/OutputPanels.tsx',
  'quality/MethodReleaseVisualPanel.tsx',
  'reportingVisual/CorrectionPanel.tsx',
  'peopleVisual/PeopleUI.tsx',
  'peopleVisual/OrganizationCasePanel.tsx',
  'peopleVisual/MembershipCasePanel.tsx',
  'materialConversionVisual/ConversionBatchSourceWorkspace.tsx',
  'executionVisual/ReworkOutputRelease.tsx',
  'productSpecification/DrawingSpecComparison.tsx',
  'productSpecification/SpecDraftSession.tsx',
  'planningScheduling/ScheduleBoard.tsx',
  'qualityFull/SameResultDisposition.tsx',
  'inspectionStandards/MethodStandardVisualWorkspace.tsx',
  'purchaseOrderVisual/OrderIntentWorkspace.tsx',
  'purchaseOrderVisual/PurchaseHandoffWorkspace.tsx',
];

// 3.3 词表里「词」的正则（只查可见文案：排除整行注释与代码行内 // 注释部分）
const BANNED = /落库|本机|端点|UUID|事务|幂等|库内|写入服务/;

function visibleText(src: string): string {
  return src
    .split('\n')
    .filter((line) => !line.trim().startsWith('//') && !line.trim().startsWith('*'))
    .map((line) => line.replace(/\/\/.*$/, ''))
    // 代码调用标识符（如 crypto.randomUUID()）不是用户可见文案
    .map((line) => line.replace(/crypto\.randomUUID\(/g, 'crypto.randomId('))
    .join('\n');
}

describe('H07 域内子面板话术清除', () => {
  for (const f of SUBPANELS) {
    it(`${f} 可见文案不含 3.3 词表`, () => {
      const src = readFileSync(join(HERE, f), 'utf-8');
      const vis = visibleText(src);
      const m = vis.match(BANNED);
      expect(m, m ? `命中「${m[0]}」：${vis.slice(Math.max(0, vis.indexOf(m[0]) - 40), vis.indexOf(m[0]) + 44).replace(/\n/g, ' ')}` : undefined).toBeNull();
    });
  }

  it('报价页关键句已按方案改准（待落库→尚未生成正式记录 / 接口→当前记录）', () => {
    const src = readFileSync(join(HERE, 'quotationVisual/QuotationWorkspaceView.tsx'), 'utf-8');
    expect(src).toContain('正式报价 0 张（尚未生成正式记录）');
    expect(src).toContain('来源：报价台账当前记录；点选一行');
    expect(src).not.toContain('待落库');
    expect(src).not.toContain('接口实时读取');
  });

  it('交接页关键句已按方案改准（服务端落库→正式交接记录生成 / 端点→两类来源）', () => {
    const src = readFileSync(join(HERE, 'salesHandoffVisual/SalesHandoffWorkspaceView.tsx'), 'utf-8');
    expect(src).toContain('待正式交接记录生成后在本页办理');
    expect(src).toContain('本卡只接交接单与风险指标两类来源');
    expect(src).not.toContain('服务端落库');
    // 边界话保留（方案 3.2 明示不动）
    expect(src).toContain('状态显式标「待接来源」，不以示意状态冒充');
  });

  it('排程板确认框/草案来源/库内已按方案改准', () => {
    const src = readFileSync(join(HERE, 'planningScheduling/ScheduleBoard.tsx'), 'utf-8');
    expect(src).toContain('发布后：状态由已批准转为已派工；同时生成派工单、派工明细、事件与资源预约');
    expect(src).toContain('现有记录没有「需带教」评级');
    expect(src).toContain('已保存排程草案 {draftId}');
    expect(src).toContain('系统暂不可用');
  });
});
