import { describe, expect, it } from 'vitest';
import { toBusinessCopy } from './businessCopy.js';

/**
 * H02 · 全局文案兜底引擎回归测试（表驱动）
 * 依据方案：《全局文案兜底-词序错拼漏词与残句治理-详细技术方案-20261219》
 * 断言值逐条对照方案 3.2/3.3/3.4 与 §4 效果表（金标准 = 方案「改前→改后」列）。
 */

describe('H02 机制：最长匹配 + 单遍替换（方案 3.1）', () => {
  it('读写端点：短词「写端点」不得吞并长词「读写端点」的边界（改前病句：读写入入口）', () => {
    // 病句复现：旧实现「写端点→写入入口」先命中「读写端点」子串 → 读 + 写入入口
    // 尾部「尚未落库」按方案 3.2 落库语义细分 → 尚未生成正式记录
    expect(toBusinessCopy('定义读写端点尚未落库')).toBe('定义读写入口尚未生成正式记录');
  });

  it('只做只读核对：整句优先（改前病句：本页只做仅供参考）', () => {
    expect(toBusinessCopy('本页只做只读核对')).toBe('本页只做核对');
  });

  it('替换产物不被后续词条二次加工（（真库）不再叠成「真库（真库）」）', () => {
    const out = toBusinessCopy('导入模板版本（真库）');
    expect(out).not.toContain('真库（');
    expect(out).not.toContain('（真库');
    expect(out).toBe('导入模板版本（现有业务数据）');
  });

  it('幂等：已处理文本二次调用结果不变', () => {
    const once = toBusinessCopy('本页只读真库，写入入口内容校验 400');
    const twice = toBusinessCopy(once);
    expect(twice).toBe(once);
  });
});

describe('H02 漏词与错拼补录（方案 3.2 金标准表）', () => {
  const cases: Array<[string, string]> = [
    // [源串, 期望输出]——期望值来自方案 3.2 「源串 → 改为」与 §4 效果表
    ['库内真实质量状态', '现有记录的质量状态'],
    ['库内读数', '现有数据'],
    ['库内没有风险台账', '现有记录没有风险台账'],
    ['真读数', '实际数据'],
    ['规格主档是真读数', '规格主档是实际数据'],
    ['只读真库', '仅查看现有业务数据'],
    ['本页只读真库', '本页仅查看现有业务数据'],
    ['真库行数', '现有记录条数'],
    ['真库缺项', '现有记录的缺项'],
    ['暂存表', '暂存清单'],
    ['内容校验 400', '内容校验未通过'],
    ['写入入口内容校验 400', '写入入口内容校验未通过'],
    ['无写入服务', '暂未开放办理'],
  ];
  it.each(cases)('%s → %s', (input, expected) => {
    expect(toBusinessCopy(input)).toBe(expected);
  });

  it('真库（独立词）：不命中「真数据库」等不存在组合（负样例）', () => {
    // 「真数据库」不是现有词条，不应被「真库」规则命中
    const out = toBusinessCopy('真数据库');
    expect(out).not.toContain('现有业务数据据');
  });

  it('独立 400 状态码不在正文露出', () => {
    expect(toBusinessCopy('校验 400 拒绝')).toBe('校验未通过拒绝');
  });
});

describe('H02 6b 删英规则不产残句（方案 3.3）', () => {
  it('「来自 payrollRun」→「来自现有工资记录」（紧邻介词不直删，E6 残句防护）', () => {
    expect(toBusinessCopy('工资单来自 payrollRun；现有数据 worker 时薪/考勤无台账'))
      .toBe('工资单来自现有工资记录；现有数据 员工 时薪/考勤无台账');
  });

  it('任何输出不得出现「来自；」「为；」「是；」残句（对抗断言）', () => {
    const samples = [
      '工资单来自 payrollRun',
      '数据为 employees 记录',
      '状态是 draft',
      '来源为 api/tnet/list',
    ];
    for (const s of samples) {
      const out = toBusinessCopy(s);
      expect(out).not.toMatch(/(来自|为|是)；/);
    }
  });

  it('英文 token 紧邻介词时不得直接删除（删英致残句防护）', () => {
    const out = toBusinessCopy('取值为 unknown');
    expect(out).not.toBe('取值为');
  });
});

describe('H02 负样例：正常业务话不被误伤（方案 3.2 注）', () => {
  it('已业务化的句子不改坏', () => {
    const keep = [
      '员工 4,030',
      '日工时 95,486',
      '资料待核',
      '在职状态',
      '本页只办 ENG-02 待业务提供',
      '尚未开放办理',
    ];
    for (const s of keep) {
      expect(toBusinessCopy(s)).toBe(s);
    }
  });

  it('纯数字与单位保留（kWh/kg/mm 不动）', () => {
    expect(toBusinessCopy('本月用电 12,345 kWh')).toBe('本月用电 12,345 kWh');
    expect(toBusinessCopy('净重 350 kg')).toBe('净重 350 kg');
    expect(toBusinessCopy('厚度 2mm')).toBe('厚度 2mm');
  });

  it('空输入直接返回（对抗：null/空串）', () => {
    expect(toBusinessCopy('')).toBe('');
  });
});

describe('H03 落库语义细分（方案 3.2 注：配合子面板方案）', () => {
  it('尚未落库 → 尚未生成正式记录', () => {
    expect(toBusinessCopy('尚无正式记录，尚未落库')).toBe('尚无正式记录，尚未生成正式记录');
  });
  it('待落库 → 待生成正式记录', () => {
    expect(toBusinessCopy('草稿待落库')).toBe('草稿待生成正式记录');
  });
  it('落库后 → 生成正式记录后', () => {
    expect(toBusinessCopy('落库后可查询')).toBe('生成正式记录后可查询');
  });
  it('单独「落库」保留「生效」（兼容既有页）', () => {
    expect(toBusinessCopy('提交后落库')).toBe('提交后生效');
  });
});
