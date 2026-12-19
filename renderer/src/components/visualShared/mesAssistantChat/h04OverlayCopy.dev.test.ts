import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const HERE = dirname(fileURLToPath(import.meta.url));
const CHAT_SRC = readFileSync(join(HERE, 'MesAssistantChat.tsx'), 'utf-8');
const STUCK_SRC = readFileSync(join(HERE, '..', 'journeyStuck.ts'), 'utf-8');

/**
 * H04 · 协同对话与旅程浮层自曝话清除（方案《共享组件域-协同对话与旅程浮层自曝话清除-详细技术方案-20261219》）
 * 改：自曝表达（全为空/还没有接入/本地会话/后端不可用/登记表/落地）；
 * 保留：AI 只核对不代办、无单号不下结论、按原件核对的正确边界（方案 §4 清单一字不动）。
 */

describe('H04 §2.1 协同对话浮层自曝话清除', () => {
  it('群成员说明无「user_account/全为空」自曝（方案改为：岗位信息暂未完善口径）', () => {
    expect(CHAT_SRC).not.toContain('user_account.employee_id');
    expect(CHAT_SRC).not.toContain('全为空');
    expect(CHAT_SRC).toContain('岗位信息暂未完善');
  });

  it('话术表无「还没有接入XX查询」自曝（改为：到对应工作区核对原始记录）', () => {
    expect(CHAT_SRC).not.toContain('还没有接入');
    expect(CHAT_SRC).not.toContain('（inspection_result 现无记录）');
  });

  it('状态徽标无「本地会话/后端不可用」开发话（改为中性协同通道口径）', () => {
    expect(CHAT_SRC).not.toContain('本地会话');
    expect(CHAT_SRC).not.toContain('后端不可用');
  });
});

describe('H04 §4 AI 正确边界话保留（不能删——一字不动）', () => {
  it('「没有单号我不下结论」保留', () => {
    expect(CHAT_SRC).toContain('没有单号我不下结论');
  });

  it('「按原件核对/按您给的原件逐项核对」保留', () => {
    expect(CHAT_SRC).toContain('按原件核对');
    expect(CHAT_SRC).toContain('按您给的原件逐项核对');
  });

  it('「到订单旅程页/质量跟进页核对原始记录」引导保留', () => {
    expect(CHAT_SRC).toContain('订单旅程');
    expect(CHAT_SRC).toContain('核对原始记录');
  });
});

describe('H04 §2.2 旅程卡点浮层业务化（19 页共用一配置）', () => {
  it('无「现有数据没有XX登记表」自曝', () => {
    expect(STUCK_SRC).not.toContain('登记表');
  });

  it('无「（engineering_change_plan）落地」开发话（改为 待启用）', () => {
    expect(STUCK_SRC).not.toContain('落地');
    expect(STUCK_SRC).not.toMatch(/[a-z]+_[a-z]+（/);
  });

  it('真数口径保留（无记录/0 条如实）', () => {
    expect(STUCK_SRC).toContain('无记录');
  });
});
