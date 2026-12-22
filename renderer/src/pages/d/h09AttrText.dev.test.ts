import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

/**
 * H09 · 属性文本-下拉选项与占位提示原值术语清除（方案 §3 24 处）
 * 断言：14 个文件可见文案（option/placeholder/aria-label）不含 NULL/英文枚举/开发词；
 * value= 不动（仅显示文本改）。
 */

const HERE = dirname(fileURLToPath(import.meta.url));

// 方案 §1.2 的 14 个文件（24 处）
const FILES = [
  'equipmentCareVisual/EquipmentCareWorkspace.tsx',
  'subcontractingVisual/SubcontractingWorkspace.tsx',
  'toolingVisual/ToolingWorkspace.tsx',
  'toolingLifecycleVisual/ToolingLifecycleWorkspace.tsx',
  'inspectionVisual/PhysicalOutcomeJourney.tsx',
  'salesSettlementVisual/SalesSettlementWorkspace.tsx',
  'peopleVisual/PeopleQualificationsWorkspace.tsx',
  'engineeringTaskRoute/engineeringTaskRoute.tsx',
  'toolingCustodyVisual/ToolingCustodyWorkspaceView.tsx',
  'peopleVisual/AssignmentCasePanel.tsx',
  'customerServiceVisual/CustomerServiceView.tsx',
  'expensesVisual/ExpensesView.tsx',
  'qualityCaseVisual/QualityCaseWorkspaceView.tsx',
  'peopleVisual/PersonAttachments.tsx',
];

const BANNED = /NULL|exclusive|shared_quantity|price与tax|原basis|unknown|pending|原值·无字典|待落库|服务端|写端点|占位/;

function visibleText(src: string): string {
  // 方案范围 = 三属性文本：<option>显示文本</option>、placeholder="..."、aria-label="..."（§6 验收口径）
  const opt = [...src.matchAll(/<option[^>]*>([^<]*)<\/option>/g)].map((m) => m[1]);
  const attrs = [...src.matchAll(/(?:placeholder|aria-label)="([^"]*)"/g)].map((m) => m[1]);
  // T 文本里的常量（如 SUB_ST 的 hint 文案）不在属性范围——不含；只按 §6 属性口径
  return [...opt, ...attrs].join('\n');
}

describe('H09 属性文本原值术语清除', () => {
  for (const f of FILES) {
    it(`${f} 可见文案不含原值/开发词`, () => {
      const src = readFileSync(join(HERE, f), 'utf-8');
      const vis = visibleText(src);
      const m = vis.match(BANNED);
      expect(m, m ? `命中「${m[0]}」：${vis.slice(Math.max(0, vis.indexOf(m[0]) - 40), vis.indexOf(m[0]) + 44).replace(/\n/g, ' ')}` : undefined).toBeNull();
    });
  }

  it('工程任务路线 4 项状态用 C1 khdd zt 字典业务词（B110 落地后口径）', () => {
    const src = readFileSync(join(HERE, 'engineeringTaskRoute/engineeringTaskRoute.tsx'), 'utf-8');
    // B110（C1 字典落地）：khddnr.zt 四码改为字典业务词（作废/已交付/已确认/待发货）
    for (const w of ['作废', '已交付', '已确认', '待发货']) expect(src).toContain(`'${w}'`);
    expect(src).not.toContain('原值·无字典');
  });

  it('委外止日/价格/未知选项去 NULL 保留业务判定', () => {
    const src = readFileSync(join(HERE, 'subcontractingVisual/SubcontractingWorkspace.tsx'), 'utf-8');
    expect(src).toContain('政策允许无固定止日');
    expect(src).toContain('待核价');
    expect(src).toContain('另有未知或旧记录（待核）');
  });

  it('占位提示 5 处与无障碍标签 3 处已业务化', () => {
    expect(readFileSync(join(HERE, 'peopleVisual/AssignmentCasePanel.tsx'), 'utf-8')).toContain('已确认无该记录：显示为空，不按 0 处理');
    expect(readFileSync(join(HERE, 'qualityCaseVisual/QualityCaseWorkspaceView.tsx'), 'utf-8')).toContain('现有数据与办理边界');
    expect(readFileSync(join(HERE, 'peopleVisual/PersonAttachments.tsx'), 'utf-8')).toContain('文件预览区域');
    expect(readFileSync(join(HERE, 'expensesVisual/ExpensesView.tsx'), 'utf-8')).toContain('费用办理与开放状态');
  });

  it('clientLineKey 业务行键选项保持不动（方案 §1.3 明确保留）', () => {
    const src = readFileSync(join(HERE, 'engineeringBundle/NestedRootBomDraft.tsx'), 'utf-8');
    expect(src).toContain('clientLineKey');
  });
});
