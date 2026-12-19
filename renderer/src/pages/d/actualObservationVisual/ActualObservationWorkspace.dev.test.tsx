import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ActualObservationWorkspace, { AO_BOUNDARY } from './ActualObservationWorkspace';

const HERE = dirname(fileURLToPath(import.meta.url));
const ENTRY_SRC = readFileSync(join(HERE, 'ActualObservationWorkspace.tsx'), 'utf-8');
const HOOK_SRC = readFileSync(join(HERE, 'useActualObservation.ts'), 'utf-8');
const PANEL_SRC = readFileSync(join(HERE, 'ActualObservationReview.tsx'), 'utf-8');
// P25 方案 §2.4 要求保留「本地演示登记」边界句，演示/示例 不作禁词；测试/mock 继续守住。
const BANNED = ['测试', 'mock', 'Mock'];

// P25 · 现场观察与交接（#/page/actual-observation）
// 四节点子链路（换名重复）整条不画；真表路径/新旧库口径/文档编号业务化；真值空态、页内 3 步、AI 保留。
describe('P25 子链路去重与真值空态业务化（现场观察页）', () => {
  it('首屏不再渲染子链路节点条，无只读跳转说明，边界句在页', () => {
    const html = renderToStaticMarkup(<ActualObservationWorkspace />);
    expect(html).not.toContain('data-node-stepper');
    expect(html).not.toContain('其余节点为只读跳转');
    expect(html).not.toContain('子链路');
    expect(html).toContain('data-testid="observation-boundary"');
    expect(AO_BOUNDARY).toContain('现场观察');
    expect(ENTRY_SRC).not.toContain('AO_NODE_STEPS');
    expect(ENTRY_SRC).not.toContain('<NodeStepper');
  });

  it('可见正文无真表路径与新旧库口径；证据编号默认折叠', () => {
    const html = renderToStaticMarkup(<ActualObservationWorkspace />).replace(/(?:class|data-testid|aria-label)="[^"]*"/g, '');
    const txt = html.replace(/<[^>]+>/g, ' ');
    for (const w of ['legacy.full.produceFinishDetails', '新库', '老库', '真数据', 'SHOP-03', 'MEM-0518', 'identities']) {
      expect(txt).not.toContain(w);
    }
    // 证据编号进折叠：编号仍在 details 内但包着 observation-dev-detail
    expect(ENTRY_SRC).toContain('observation-dev-detail');
    expect(ENTRY_SRC).toContain('本次现场证据与适用条件');
    expect(HOOK_SRC).not.toContain('老库');
    expect(HOOK_SRC).not.toContain('新库');
  });

  it('本地演示边界句集中且诚实', () => {
    const html = renderToStaticMarkup(<ActualObservationWorkspace />);
    expect(html).toContain('data-testid="observation-demo-boundary"');
    expect(html).toContain('下方为本地演示登记');
    expect(html).toContain('不连接正式 MES');
  });

  it('页内现场观察与交班步骤、AI 核对入口保留', () => {
    const html = renderToStaticMarkup(<ActualObservationWorkspace />);
    expect(html).toContain('现场观察与交班');
    expect(html).toContain('查看现场观察与占用交接全程');
    expect(ENTRY_SRC).toContain('AiReviewPanel');
    expect(ENTRY_SRC).toContain('ExecutionStepper');
  });
});

describe('N19 现场产出观察真数据核对区（读真端点，不拿合成案例当观察结果）', () => {
  it('渲染真口径核对面板并给出加载口径', () => {
    const html = renderToStaticMarkup(<ActualObservationWorkspace />);
    expect(html).toContain('data-testid="actual-observation-review"');
    expect(html).toContain('现场产出观察记录（真实底数）');
    expect(html).toContain('正在核对现场产出观察记录');
  });

  it('保留原真口径与办理能力（AoRealSummary + 三步行/证据与审批）', () => {
    expect(ENTRY_SRC).toContain('useObservationSummary');
    expect(ENTRY_SRC).toContain('ExecutionStepper');
    const html = renderToStaticMarkup(<ActualObservationWorkspace />);
    expect(html).toContain('现场观察与班次交接');
    expect(html).toContain('查看现场观察与占用交接全程');
  });
});

describe('N19 源码接线：真端点已接、只读不改状态链、无禁词样张', () => {
  it('方案指定端点已在现场观察目录调真实请求', () => {
    expect(HOOK_SRC).toContain('/api/tnet/actual-observation');
    expect(HOOK_SRC).toContain('/api/tnet/actual-observation/list');
    expect(HOOK_SRC).toContain('Accept');
    expect(ENTRY_SRC).toContain('useObservationSummary');
  });

  it('核对面板只读：无写端点、不登记观察/解除占用', () => {
    expect(HOOK_SRC).not.toContain('POST');
    expect(HOOK_SRC).not.toMatch(/reopen|clearHold|recordObservation/);
    expect(PANEL_SRC).not.toContain('POST');
  });

  it('新增文件无 DRILL 样张、无禁词', () => {
    expect(HOOK_SRC).not.toContain('DRILL-');
    expect(PANEL_SRC).not.toContain('DRILL-');
    for (const w of BANNED) {
      expect(HOOK_SRC).not.toContain(w);
      expect(PANEL_SRC).not.toContain(w);
    }
  });
});
