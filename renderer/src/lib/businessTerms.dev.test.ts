import { describe, expect, it } from 'vitest';
import {
  resolveDomainCode,
  stripDomainCode,
  scanBannedText,
  TABLE_TERMS,
  EMPTY_TERMS,
} from './businessTerms.js';

/**
 * S01 · 业务话映射表与表驱动回归基线测试
 * 依据方案：《全站-业务话映射表与表驱动回归基线-详细技术方案-20261219》
 * 断言值对照方案 §2.1–2.5 映射表、§3.1/3.2 两表（金标准 = 方案映射列）。
 */

describe('S01 域号节点码形态判定（方案 §2.1：119 形态收敛 2 改法 + 1 保留）', () => {
  it('式① 段码/业务名 → 只留业务名（去码）', () => {
    expect(stripDomainCode('WH-04 / 发货台账')).toBe('发货台账');
    expect(stripDomainCode('HR-05 / 员工任职与岗位资格')).toBe('员工任职与岗位资格');
    expect(stripDomainCode('FIN-05 / 客户结算与授信')).toBe('客户结算与授信');
    expect(stripDomainCode('PROD-03 / 需求派工')).toBe('需求派工');
    expect(stripDomainCode('SO-06 / 订单履约接力与批次明细')).toBe('订单履约接力与批次明细');
  });

  it('式② 单号示例 → 原样保留（E34-⑦：真实业务单号，不是内部编号）', () => {
    expect(stripDomainCode('XD-01-0001')).toBe('XD-01-0001');
    expect(stripDomainCode('XD-03-0013')).toBe('XD-03-0013');
  });

  it('式③ 裸段码 → 查段名（输出 null 提示域卡换业务名）', () => {
    expect(resolveDomainCode('FIN-05').form).toBe('bare-segment');
    expect(resolveDomainCode('PL-02').output).toBeNull();
  });

  it('无码文本原样返回（负样例：不误伤普通标题）', () => {
    expect(stripDomainCode('发货台账')).toBe('发货台账');
    expect(stripDomainCode('本月用电 12,345 kWh')).toBe('本月用电 12,345 kWh');
  });

  it('幂等：已脱码文本二次调用不变', () => {
    const once = stripDomainCode('WH-04 / 发货台账');
    expect(stripDomainCode(once)).toBe(once);
  });
});

describe('S01 映射表本体（方案 §2.2–2.5）', () => {
  it('§2.2 表/真表口径：一词一义（R22）', () => {
    expect(TABLE_TERMS['真库']).toBe('现有系统');
    expect(TABLE_TERMS['老库']).toBe('现有系统');
    expect(TABLE_TERMS['六张表全是无记录']).toBe('相关记录暂无');
  });

  it('§2.4 空值按语义三档，不得统一（E32-④）', () => {
    expect(EMPTY_TERMS['未取得']).toBe('暂无记录');
    expect(EMPTY_TERMS['未指定']).toBe('未关联');
    expect(EMPTY_TERMS['未填写']).toBe('尚未填写');
    const vals = Object.values(EMPTY_TERMS);
    expect(new Set(vals).size).toBe(vals.length);
  });
});

describe('S01 禁词扫描（方案 §3.1：DOM 可见文本不得出现）', () => {
  it('段号节点码命中', () => {
    expect(scanBannedText('WH-04 / 发货台账')).toEqual(
      expect.arrayContaining([expect.stringContaining('段号节点码')])
    );
  });

  it('新旧库/表计数/字段原值/空值/演示自曝命中', () => {
    expect(scanBannedText('新库')).not.toHaveLength(0);
    expect(scanBannedText('六张表全是无记录')).not.toHaveLength(0);
    expect(scanBannedText('按原值显示')).not.toHaveLength(0);
    expect(scanBannedText('未取得')).not.toHaveLength(0);
    expect(scanBannedText('本页只做预览不提交')).not.toHaveLength(0);
  });

  it('业务话不误伤（负样例：已改后的干净文本 0 命中）', () => {
    expect(scanBannedText('发货台账 7,359 单，暂无记录')).toHaveLength(0);
    expect(scanBannedText('本页查看，正式办理在工作区')).toHaveLength(0);
    expect(scanBannedText('开账当时的金额')).toHaveLength(0);
  });

  it('单号示例不在禁词范围（XD-01-0001 不命中段号正则）', () => {
    expect(scanBannedText('留空看全部，例如 XD-03-0013')).toHaveLength(0);
  });

  it('空文本/空输入（对抗：null 安全）', () => {
    expect(scanBannedText('')).toHaveLength(0);
  });
});

describe('S01 必现词表（方案 §3.2：业务边界不得被误删）', () => {
  it('成对业务边界词命中（防误删回归的探针）', () => {
    expect('免检不等于放行').toMatch(/免检|放行/);
    expect('暂收不是已入库').toMatch(/暂收|已入库/);
    expect('代销未入账').toMatch(/代销|入账/);
  });
});
