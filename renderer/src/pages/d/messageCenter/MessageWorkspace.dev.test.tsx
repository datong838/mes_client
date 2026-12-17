import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import MessageRealityReview from './MessageRealityReview';
import { MSG_NODE_STEPS, MSG_STEPPER_GOAL } from './messageCenter';

const here = dirname(fileURLToPath(import.meta.url));
const readSource = (name: string) => readFileSync(join(here, name), 'utf8');

const HOOK_SRC = readSource('useMessageReality.ts');
const REVIEW_SRC = readSource('MessageRealityReview.tsx');
const ENTRY_SRC = readSource('messageCenter.tsx');
const CSS_SRC = readSource('collaboration.css');
const BANNED = ['临时', '测试', '演示', '示例', 'mock', 'Mock', 'DRILL-'];

describe('N67 PLN-03 任务消息（增量改造）', () => {
  it('四节点定位条定义完整且当前第 1 节点', () => {
    expect(MSG_NODE_STEPS.length).toBe(4);
    expect(MSG_NODE_STEPS[0].state).toBe('current');
    expect(MSG_NODE_STEPS.map((s) => s.label)).toEqual(['待办提醒', '查来源单据', '去办理', '回任务关闭']);
    expect(MSG_STEPPER_GOAL).toContain('待办提醒');
  });

  it('入口已挂 NodeStepper 与 MessageRealityReview', () => {
    expect(ENTRY_SRC).toContain('NodeStepper steps={MSG_NODE_STEPS}');
    expect(ENTRY_SRC).toContain('<MessageRealityReview />');
    expect(ENTRY_SRC).toContain("from './MessageRealityReview'");
  });

  it('hook 接三个真实只读端点（含 conversations，无写请求）', () => {
    expect(HOOK_SRC).toContain('/api/tnet/conversations');
    expect(HOOK_SRC).toContain('/api/tnet/page/messageCenter');
    expect(HOOK_SRC).toContain('/api/tnet/page/collaboration/views?view=reminder-summary');
    expect(HOOK_SRC).not.toMatch(/method:\s*['"](POST|PUT|DELETE|PATCH)/i);
    expect(HOOK_SRC).not.toMatch(/\/post|\/put|\/del|\/patch/i);
  });

  it('页面目录含 /api/tnet/（基线要求）', () => {
    expect(HOOK_SRC + REVIEW_SRC).toContain('/api/tnet/');
  });

  it('面板声明只读核对与 testid，覆盖真口径字段', () => {
    expect(REVIEW_SRC).toContain('data-testid="message-reality-review"');
    expect(REVIEW_SRC).toContain('任务消息真口径底数（只读核对）');
    for (const label of ['会话（conversations）', '提醒聚合量', '任务层待办', '兜底层（同源悬单）', '任务+兜底']) {
      expect(REVIEW_SRC).toContain(label);
    }
    expect(REVIEW_SRC).not.toContain('DRILL-');
    for (const w of BANNED) expect(REVIEW_SRC).not.toContain(w);
  });

  it('样式含蓝系核对区 class 且无绿色', () => {
    expect(CSS_SRC).toContain('.msg-reality-review');
    expect(CSS_SRC).not.toMatch(/green|#16a34a|#2e7d32|#22c55e/i);
  });

  it('SSR 首屏渲染出核对区且处于加载态', () => {
    const html = renderToStaticMarkup(<MessageRealityReview />);
    expect(html).toContain('data-testid="message-reality-review"');
    expect(html).toContain('任务消息真口径底数（只读核对）');
    expect(html).toContain('正在读取待办提醒聚合底数');
  });
});
