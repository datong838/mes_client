// F18 结算执行沙盘阻断测试（2026-12-12）
// 真库 trade_settlement 0 行、settlement_allocation 0 行，无确认写入端点。
// 四个沙盘的 executeXxx 原来在内存里造 document / financialLine / priceSnapshot / principalEvent，
// 让"合成确认"看起来产出了财务单；现在任何执行入口都必须先撞硬阻断，且不改状态。
import { describe, expect, it } from 'vitest';
import { assertNoSettlementWrite, NO_SETTLEMENT_WRITE } from './settlementWriteGuard';
import { createFixedCase, executeFixed } from './fixedTotalCase';
import { createAcceptanceCase, executeAcceptance } from './acceptanceCase';
import { createServiceCase, executeService } from './serviceCase';
import { createAcceptedQuoteCase, executeAcceptedQuote } from './acceptedQuoteCase';

describe('F18 结算确认写入阻断', () => {
  it('守卫本身抛出显式原因', () => {
    expect(() => assertNoSettlementWrite()).toThrow(NO_SETTLEMENT_WRITE);
    expect(NO_SETTLEMENT_WRITE).toContain('trade_settlement');
  });

  const cases: Array<[string, () => any, (s: any, p: any) => Promise<any>]> = [
    ['fixed', createFixedCase, executeFixed],
    ['acceptance', createAcceptanceCase, executeAcceptance],
    ['service', createServiceCase, executeService],
    ['acceptedQuote', createAcceptedQuoteCase, executeAcceptedQuote],
  ];

  for (const [name, create, execute] of cases) {
    it(`${name} 沙盘：执行一律拒绝且不产生财务对象`, async () => {
      const s = create();
      const before = JSON.stringify(s);
      await expect(execute(s, {})).rejects.toThrow(NO_SETTLEMENT_WRITE);
      // 同一个 case 对象未被改写（守卫在任何 effect 之前生效）；不能拿 create() 再生成一次比，
      // 因为 create 每次都会 mint 新的 caseId。
      expect(JSON.stringify(s)).toBe(before);
    });
  }

  it('固定总额案例不再预置 200.0000 / 226.0000 假财务历史', () => {
    const s = createFixedCase();
    expect(s.history).toEqual([]);
    expect(JSON.stringify(s)).not.toContain('200.0000');
    expect(JSON.stringify(s)).not.toContain('226.0000');
  });
});
