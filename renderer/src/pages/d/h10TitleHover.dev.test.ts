import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

/**
 * H10 · 属性文本-禁用操作悬停提示开发话清除（方案 §3 70 处 / 26 文件）
 * 断言：26 文件的 title="..." 属性文本不含开发词（写端点/未落库/未挂 HTTP/handler/
 * auditState/czrz/trade_settlement/N50/服务端/后端/无字典/未建/404/501）。
 */

const HERE = dirname(fileURLToPath(import.meta.url));

const FILES = [
  'bankAccount/bankAccount.tsx',
  'costingVisual/CostingWorkspaceView.tsx',
  'customerServiceVisual/CustomerServiceView.tsx',
  'designOverview/designOverview.tsx',
  'designStates/designStates.tsx',
  'dispatchCommitments/dispatchCommitments.tsx',
  'dispatchCommitmentsVisual/DispatchCommitmentsWorkspace.tsx',
  'expensesVisual/ExpensesView.tsx',
  'finance/financeLive.tsx',
  'financeVisual/FinanceWorkspaceView.tsx',
  'inspectionVisual/ResultDraftPreview.tsx',
  'jobSystem/jobSystem.tsx',
  'laborQuotaVisual/LaborQuota.tsx',
  'operationLogVisual/OperationLog.tsx',
  'payableImport/payableImport.tsx',
  'paymentsVisual/PaymentsWorkspaceView.tsx',
  'payrollSettlementVisual/PayrollSettlementView.tsx',
  'planningScheduling/ScheduleBoard.tsx',
  'productSpecification/productSpecification.tsx',
  'qualityCaseVisual/QualityCaseWorkspaceView.tsx',
  'quotationVisual/QuotationWorkspaceView.tsx',
  'salesHandoffVisual/SalesHandoffWorkspaceView.tsx',
  'salesSettlementVisual/SettlementCasePanel.tsx',
  'stocktakeVisual/StocktakeWorkspaceView.tsx',
  'toolingCustodyVisual/ToolingCustodyWorkspaceView.tsx',
  'toolingTaskRoute/toolingTaskRoute.tsx',
];

// 方案 §6 验收要点词表：title 属性文本不得含
const BANNED = /写端点|未落库|未挂 HTTP|handler|auditState|czrz|trade_settlement|N50|服务端|后端|无字典|未建|404|501/;

/** 只取 title="..." 属性值文本（方案范围=悬停提示）。 */
function titleTexts(src: string): string[] {
  const out: string[] = [];
  const re = /\btitle="([^"]*)"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) out.push(m[1]);
  return out;
}

describe('H10 禁用操作悬停提示开发话清除', () => {
  for (const f of FILES) {
    it(`${f} title 属性不含开发词`, () => {
      const src = readFileSync(join(HERE, f), 'utf-8');
      const hits = titleTexts(src).filter((t) => BANNED.test(t));
      expect(hits, hits.length ? `命中：${hits[0].slice(0, 80)}` : undefined).toEqual([]);
    });
  }

  it('财务核销/反核销提示已业务化', () => {
    const src = readFileSync(join(HERE, 'financeVisual/FinanceWorkspaceView.tsx'), 'utf-8');
    expect(src).toContain('核销办理尚未开放，本页不生成分配结果');
    expect(src).toContain('反核销办理尚未开放，本页不生成撤销结果');
  });

  it('支付页票据/资金计划提示已业务化', () => {
    const src = readFileSync(join(HERE, 'paymentsVisual/PaymentsWorkspaceView.tsx'), 'utf-8');
    expect(src).toContain('票据台账尚未开放，本页不登记票据');
    expect(src).toContain('资金计划尚未开放，本页不保存草稿');
  });

  it('结算案例面板去两张表名（trade_settlement/settlement_allocation）', () => {
    const src = readFileSync(join(HERE, 'salesSettlementVisual/SettlementCasePanel.tsx'), 'utf-8');
    const hits = titleTexts(src).filter((t) => /trade_settlement|settlement_allocation/.test(t));
    expect(hits).toEqual([]);
  });

  it('8 只读页 *_WRITE_UNAVAILABLE 常量已改业务话（不再写后端/接口/404/501）', () => {
    for (const f of ['bankAccount/bankAccount.tsx', 'jobSystem/jobSystem.tsx', 'designStates/designStates.tsx', 'designOverview/designOverview.tsx', 'productSpecification/productSpecification.tsx', 'dispatchCommitments/dispatchCommitments.tsx', 'payableImport/payableImport.tsx', 'toolingTaskRoute/toolingTaskRoute.tsx']) {
      const src = readFileSync(join(HERE, f), 'utf-8');
      // §5：8 只读页改动在 *_WRITE_UNAVAILABLE 常量（经 title={...UNAVAILABLE} 渲染）
      const m = src.match(/(?:WRITE_UNAVAILABLE|UNAVAILABLE)\s*=\s*'([^']+)'/);
      expect(m, `${f} 缺 *_WRITE_UNAVAILABLE 常量`).not.toBeNull();
      expect(m![1]).toMatch(/仅支持查看|暂未开放/);
      expect(BANNED.test(m![1]), `${f} 常量仍含开发词：${m![1].slice(0, 60)}`).toBe(false);
    }
  });
});
