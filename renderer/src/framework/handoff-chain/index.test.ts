import { describe, expect, it, beforeEach } from 'vitest';
import {
  HandoffChainStore,
  buildTimeline,
  normalizeNodeInput,
  type HandoffNode,
} from './index.js';

function nodeInput(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    chainId: 'chain-1',
    nodeId: 'n1',
    from: { workspaceId: 'src/shared', roleId: 'frontend' },
    to: { workspaceId: 'src/shared', roleId: 'backend' },
    at: '2024-01-01T00:00:00.000Z',
    status: 'accepted',
    note: '接口对齐',
    ...overrides,
  };
}

describe('handoff-chain', () => {
  let store: HandoffChainStore;

  beforeEach(() => {
    store = new HandoffChainStore();
  });

  it('正常路径：提交节点并构建时间线与导航', () => {
    const r1 = store.submit(nodeInput({ nodeId: 'n1', at: '2024-01-01T00:00:00.000Z' }));
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    expect(r1.value.duplicate).toBe(false);

    const r2 = store.submit(
      nodeInput({
        nodeId: 'n2',
        at: '2024-01-01T01:00:00.000Z',
        from: { workspaceId: 'src/shared', roleId: 'backend' },
        to: { workspaceId: 'src/shared', roleId: 'qa' },
      }),
    );
    expect(r2.ok).toBe(true);

    const chain = store.getChain('chain-1');
    expect(chain.ok).toBe(true);
    if (!chain.ok) return;
    expect(chain.value.nodes).toHaveLength(2);
    expect(chain.value.timeline[0]!.elapsedMs).toBe(0);
    expect(chain.value.timeline[1]!.elapsedMs).toBe(3600_000);
    expect(chain.value.durationMs).toBe(3600_000);

    const nav = store.navigate('chain-1', 'n1');
    expect(nav.ok).toBe(true);
    if (!nav.ok) return;
    expect(nav.value.currentIndex).toBe(0);
    expect(nav.value.canGoPrevious).toBe(false);
    expect(nav.value.canGoNext).toBe(true);
    expect(nav.value.next?.nodeId).toBe('n2');
  });

  it('参数非法：返回明确错误码', () => {
    const badChain = store.submit(nodeInput({ chainId: '' }));
    expect(badChain.ok).toBe(false);
    if (!badChain.ok) expect(badChain.code).toBe('INVALID_CHAIN_ID');

    const badTime = store.submit(nodeInput({ at: 'not-a-date' }));
    expect(badTime.ok).toBe(false);
    if (!badTime.ok) expect(badTime.code).toBe('INVALID_TIME');

    const badStatus = store.submit(nodeInput({ status: 'unknown' }));
    expect(badStatus.ok).toBe(false);
    if (!badStatus.ok) expect(badStatus.code).toBe('INVALID_STATUS');

    const badWs = store.submit(nodeInput({ from: { workspaceId: '', roleId: 'x' } }));
    expect(badWs.ok).toBe(false);
    if (!badWs.ok) expect(badWs.code).toBe('INVALID_WORKSPACE');

    const missing = store.getChain('nope');
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.code).toBe('CHAIN_NOT_FOUND');
  });

  it('重复提交：幂等返回既有节点', () => {
    const first = store.submit(nodeInput());
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    const second = store.submit(nodeInput({ note: '重复提交不同备注' }));
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.value.duplicate).toBe(true);
    expect(second.value.node.nodeId).toBe('n1');
    expect(second.value.node.note).toBe('接口对齐');

    const chain = store.getChain('chain-1');
    expect(chain.ok).toBe(true);
    if (!chain.ok) return;
    expect(chain.value.nodes).toHaveLength(1);
  });

  it('normalizeNodeInput 与 buildTimeline 辅助函数', () => {
    const normalized = normalizeNodeInput(nodeInput({ at: 1000 }));
    expect(normalized.ok).toBe(true);
    if (!normalized.ok) return;
    expect(normalized.value.at).toBe(1000);
    expect(normalized.value.status).toBe('accepted');

    const nodes: HandoffNode[] = [
      {
        chainId: 'c',
        nodeId: 'b',
        from: { workspaceId: 'w', roleId: 'r1' },
        to: { workspaceId: 'w', roleId: 'r2' },
        at: 2000,
        status: 'pending',
        note: '',
      },
      {
        chainId: 'c',
        nodeId: 'a',
        from: { workspaceId: 'w', roleId: 'r0' },
        to: { workspaceId: 'w', roleId: 'r1' },
        at: 1000,
        status: 'completed',
        note: '',
      },
    ];
    const timeline = buildTimeline(nodes);
    expect(timeline.ok).toBe(true);
    if (!timeline.ok) return;
    expect(timeline.value.map((e) => e.node.nodeId)).toEqual(['a', 'b']);
    expect(timeline.value[1]!.elapsedMs).toBe(1000);

    const empty = buildTimeline([]);
    expect(empty.ok).toBe(false);
    if (!empty.ok) expect(empty.code).toBe('INVALID_INPUT');
  });
});
