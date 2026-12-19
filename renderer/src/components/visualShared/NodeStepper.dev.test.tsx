import React from 'react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import NodeStepper, { setNodeStepperEnabled, type NodeStepperStep } from './NodeStepper';

const steps: NodeStepperStep[] = [
  { no: 1, label: '需求登记', hint: '已受理', state: 'done', route: 'customer-demand' },
  { no: 2, label: '转订单', hint: '本节点', state: 'current', route: '/page/sales-orders' },
  { no: 3, label: '派工', hint: '待上游完成', state: 'todo', route: '#production-sources' },
  { no: 4, label: '现场执行', hint: '后续节点', state: 'todo', route: 'production' },
];

describe('NodeStepper 顶部节点条（B08）', () => {
  it('当前节点高亮并带 aria-current=step，摘要显示当前第几个节点', () => {
    const html = renderToStaticMarkup(
      <NodeStepper steps={steps} goal="订单从需求登记走到现场执行" currentHint="本页办理转订单" />,
    );
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('data-readonly="true"');
    expect(html).toContain('当前节点 2/4');
    // 当前节点 li 高亮 + 当前步 aria-current
    expect(html).toMatch(/<li class="is-current" data-node-step="2">/);
    expect(html).toMatch(/class="node-step is-current"[^>]*aria-current="step"/);
    expect(html).toContain('本页办理转订单');
    expect(html).toContain('订单从需求登记走到现场执行');
  });

  it('当前节点外、有去向的节点均为只读链接（含更远节点）；无去向保持静态；无任何办理控件', () => {
    const html = renderToStaticMarkup(<NodeStepper steps={steps} />);
    // 上一节点（第 1 个）只读链接：裸 hash 规范化
    expect(html).toContain('href="#customer-demand"');
    // 下一节点（第 3 个）只读链接：# 前缀保留
    expect(html).toContain('href="#production-sources"');
    // 更远节点（第 4 个）有真实去向页，也可只读跳转（2026-12-18 起不再只限相邻前后）
    const anchors = html.match(/<a\b[^>]*data-readonly="true"[^>]*>/g) ?? [];
    expect(anchors).toHaveLength(3);
    expect(html).toContain('href="#production"');
    expect(html).toMatch(/<a\b[^>]*href="#production"[^>]*data-role="other"/);
    // 只读声明
    expect(html).toContain('只读跳转，不可办理，不改本节点状态');
    expect(html).toContain('上一节点（只读跳转）：需求登记');
    expect(html).toContain('下一节点（只读跳转）：派工');
    expect(html).toContain('节点（只读跳转）：现场执行');
    // 不渲染办理控件
    expect(html).not.toMatch(/<(button|form|input|select|textarea)\b/);
  });

  it('无域内步骤时如实显示空态（跨域入口页），不渲染节点列表', () => {
    const html = renderToStaticMarkup(
      <NodeStepper steps={[]} goal="跨域入口" currentHint="本页不承载域内步骤" />,
    );
    expect(html).toContain('data-empty="true"');
    expect(html).toContain('无域内步骤');
    expect(html).toContain('跨域入口页');
    expect(html).toContain('跨域入口');
    expect(html).not.toContain('<ol');
    expect(html).not.toContain('aria-current="step"');
    // 未传 steps 也按空态处理，不抛错
    expect(renderToStaticMarkup(<NodeStepper />)).toContain('data-empty="true"');
  });

  it('无 route 的相邻节点降级为只读文本（无死链）；无当前节点时不误高亮', () => {
    const noRoute = renderToStaticMarkup(
      <NodeStepper
        steps={[
          { no: 1, label: '上游节点', state: 'done' },
          { no: 2, label: '本节点', state: 'current' },
        ]}
      />,
    );
    expect(noRoute).not.toMatch(/<a\b/);
    expect(noRoute).toContain('data-role="prev"');

    const noCurrent = renderToStaticMarkup(
      <NodeStepper
        steps={[
          { no: 1, label: '节点一', state: 'todo', route: 'a' },
          { no: 2, label: '节点二', state: 'todo', route: 'b' },
        ]}
      />,
    );
    expect(noCurrent).toContain('共 2 个节点');
    expect(noCurrent).not.toContain('aria-current="step"');
    // 没有当前节点时不高亮任何节点；有去向的节点仍可只读跳转
    expect(noCurrent).toContain('href="#a"');
    expect(noCurrent).toContain('href="#b"');
    expect(noCurrent).not.toContain('data-role="current"');
  });

  it('只读呈现：源码不调用请求/写状态接口，样式无绿色状态色', () => {
    const dir = fileURLToPath(new URL('.', import.meta.url));
    const src = readFileSync(`${dir}NodeStepper.tsx`, 'utf8');
    expect(src).not.toMatch(/fetch\(|XMLHttpRequest|useState|useEffect|localStorage|sessionStorage/);
    expect(src).not.toMatch(/onClick|onSubmit|method=/);
    const css = `${readFileSync(`${dir}nodeStepper.css`, 'utf8')}\n${readFileSync(`${dir}compact.css`, 'utf8')}`;
    expect(css).not.toMatch(/#22c55e|#16a34a|#10b981|#0f766e|#047857/i);
    // 状态色走蓝系与规定 token
    expect(css).toContain('--compact-accent: #27489c');
    expect(css).toContain('--compact-accent-bg: #e8eefb');
    expect(css).toContain('--compact-accent-line: #cfdcf2');
  });
});

describe('S02 批 0 · 共享层回滚开关与 hideWhenNoRoute（方案 §6.1）', () => {
  const staticSteps: NodeStepperStep[] = [
    { no: 1, label: '期间关账', hint: '各范围尚未结账', state: 'done' },
    { no: 2, label: '预检核对', hint: '核对清单（只读）', state: 'current' },
    { no: 3, label: '结账', hint: '待上游完成', state: 'todo' },
    { no: 4, label: '受控更正', hint: '后续节点', state: 'todo' },
  ];

  it('默认渲染：无 route 全静态（现状行为锁——40 页整改前基准）', () => {
    const html = renderToStaticMarkup(<NodeStepper steps={staticSteps} />);
    expect(html).not.toMatch(/<a\b/);
    expect(html).not.toMatch(/<button\b/);
    expect(html).toContain('当前节点 2/4');
  });

  it('setNodeStepperEnabled(false)：关闭时整条回落为隐藏（回滚=关开关，不用 git revert）', () => {
    const prev = setNodeStepperEnabled(false);
    try {
      const html = renderToStaticMarkup(<NodeStepper steps={staticSteps} goal="期间结账" />);
      // §6.1-1：关闭 = 不渲染节点条（含头部与列表），回滚零残留
      expect(html).not.toContain('data-node-stepper');
      expect(html).not.toContain('当前节点');
    } finally {
      setNodeStepperEnabled(prev === false ? false : true); // 恢复（null=默认开）
    }
  });

  it('setNodeStepperEnabled 关-开往返：重开后行为与默认一致（开关幂等）', () => {
    const prev = setNodeStepperEnabled(false);
    setNodeStepperEnabled(prev === false ? false : true);
    const html = renderToStaticMarkup(<NodeStepper steps={staticSteps} />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('当前节点 2/4');
  });

  it('hideWhenNoRoute=true 且整条无 route：不渲染节点条（§6.1-5 丙档降级替代删 JSX）', () => {
    const html = renderToStaticMarkup(<NodeStepper steps={staticSteps} hideWhenNoRoute />);
    expect(html).not.toContain('data-node-stepper');
  });

  it('hideWhenNoRoute=true 但有 route：节点条照常渲染（不误伤部分可点页）', () => {
    const html = renderToStaticMarkup(<NodeStepper steps={steps} hideWhenNoRoute />);
    expect(html).toContain('data-node-stepper');
    expect(html).toContain('href="#customer-demand"');
  });

  it('hideWhenNoRoute 不传（默认）：无 route 页保持现状静态渲染（40 页基准不受影响）', () => {
    const html = renderToStaticMarkup(<NodeStepper steps={staticSteps} />);
    expect(html).toContain('data-node-stepper');
    expect(html).not.toMatch(/<a\b/);
  });
});
