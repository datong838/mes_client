import { describe, expect, it } from 'vitest';
import {
  CustodyError,
  ToolingCustodyService,
  assertTransition,
  availableActions,
  buildIdempotencyKey,
  validateActionInput,
  type CustodyActionInput,
  type CustodyActionResult,
  type ToolingCustodyApi,
  type ToolingCustodyRecord,
} from './toolingCustody.js';

/**
 * 测试使用真实的内存 HTTP 客户端替身（不 mock 业务逻辑），
 * 业务规则（校验 / 状态机 / 幂等）全部走真实实现。
 */

interface FakeServerState {
  records: ToolingCustodyRecord[];
  calls: string[];
}

function createFakeApi(): { api: ToolingCustodyApi; state: FakeServerState } {
  const state: FakeServerState = {
    calls: [],
    records: [
      {
        id: 'rec-001',
        toolingCode: 'TL-1001',
        toolingName: '前盖注塑模',
        kind: 'MOLD',
        custodian: '张三',
        status: 'IN_CUSTODY',
        location: 'A-01-01',
        updatedAt: '2024-01-01T00:00:00.000Z',
      },
      {
        id: 'rec-002',
        toolingCode: 'TL-2002',
        toolingName: '焊接夹具',
        kind: 'FIXTURE',
        custodian: '李四',
        status: 'LENT_OUT',
        location: 'B-02-03',
        updatedAt: '2024-01-02T00:00:00.000Z',
      },
    ],
  };

  const apply = (recordId: string, status: ToolingCustodyRecord['status'], target: string): CustodyActionResult => {
    const idx = state.records.findIndex((r) => r.id === recordId);
    if (idx < 0) {
      throw new Error(`record ${recordId} not found`);
    }
    const updated: ToolingCustodyRecord = {
      ...state.records[idx],
      status,
      location: target,
      updatedAt: new Date().toISOString(),
    };
    state.records[idx] = updated;
    return { record: updated, actionId: `act-${state.calls.length}` };
  };

  const api: ToolingCustodyApi = {
    async list() {
      state.calls.push('list');
      return state.records.map((r) => ({ ...r }));
    },
    async lend(input: CustodyActionInput) {
      state.calls.push(`lend:${input.recordId}`);
      return apply(input.recordId, 'LENT_OUT', input.target);
    },
    async returnBack(input: CustodyActionInput) {
      state.calls.push(`return:${input.recordId}`);
      return apply(input.recordId, 'IN_CUSTODY', input.target);
    },
    async sendToRepair(input: CustodyActionInput) {
      state.calls.push(`sendRepair:${input.recordId}`);
      return apply(input.recordId, 'IN_REPAIR', input.target);
    },
    async receiveFromRepair(input: CustodyActionInput) {
      state.calls.push(`receiveRepair:${input.recordId}`);
      return apply(input.recordId, 'IN_CUSTODY', input.target);
    },
  };

  return { api, state };
}

describe('toolingCustody 正常路径', () => {
  it('借出后状态变为 LENT_OUT 且位置更新', async () => {
    const { api, state } = createFakeApi();
    const service = new ToolingCustodyService(api);

    const result = await service.execute('LEND', {
      recordId: 'rec-001',
      operator: '张三',
      target: '王五',
    });

    expect(result.record.status).toBe('LENT_OUT');
    expect(result.record.location).toBe('王五');
    expect(state.calls).toContain('lend:rec-001');
  });

  it('归还后状态回到 IN_CUSTODY', async () => {
    const { api } = createFakeApi();
    const service = new ToolingCustodyService(api);

    const result = await service.execute('RETURN', {
      recordId: 'rec-002',
      operator: '李四',
      target: 'A-01-01',
    });

    expect(result.record.status).toBe('IN_CUSTODY');
    expect(result.record.location).toBe('A-01-01');
  });

  it('送修与返修接收形成完整交接链路', async () => {
    const { api } = createFakeApi();
    const service = new ToolingCustodyService(api);

    const sent = await service.execute('SEND_REPAIR', {
      recordId: 'rec-001',
      operator: '张三',
      target: '返修厂A',
    });
    expect(sent.record.status).toBe('IN_REPAIR');

    const received = await service.execute('RECEIVE_REPAIR', {
      recordId: 'rec-001',
      operator: '张三',
      target: 'A-01-01',
    });
    expect(received.record.status).toBe('IN_CUSTODY');
  });

  it('availableActions 与状态机一致', () => {
    expect(availableActions('IN_CUSTODY')).toEqual(['LEND', 'SEND_REPAIR']);
    expect(availableActions('LENT_OUT')).toEqual(['RETURN', 'SEND_REPAIR']);
    expect(availableActions('IN_REPAIR')).toEqual(['RECEIVE_REPAIR']);
  });
});

describe('toolingCustody 参数非法', () => {
  it('recordId 为空时抛出 INVALID_INPUT', () => {
    expect(() => validateActionInput({ recordId: '', operator: '张三', target: '王五' })).toThrowError(
      CustodyError,
    );
    try {
      validateActionInput({ recordId: '', operator: '张三', target: '王五' });
    } catch (err) {
      expect((err as CustodyError).code).toBe('INVALID_INPUT');
    }
  });

  it('recordId 格式非法时抛出 INVALID_INPUT', () => {
    try {
      validateActionInput({ recordId: 'bad id!', operator: '张三', target: '王五' });
      throw new Error('should not reach');
    } catch (err) {
      expect(err).toBeInstanceOf(CustodyError);
      expect((err as CustodyError).code).toBe('INVALID_INPUT');
    }
  });

  it('记录不存在时抛出 NOT_FOUND', async () => {
    const { api } = createFakeApi();
    const service = new ToolingCustodyService(api);

    await expect(
      service.execute('LEND', { recordId: 'rec-999', operator: '张三', target: '王五' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('非法状态迁移抛出 ILLEGAL_TRANSITION', async () => {
    const { api } = createFakeApi();
    const service = new ToolingCustodyService(api);

    await expect(
      service.execute('RETURN', { recordId: 'rec-001', operator: '张三', target: 'A-01-01' }),
    ).rejects.toMatchObject({ code: 'ILLEGAL_TRANSITION' });

    expect(() => assertTransition('RECEIVE_REPAIR', 'IN_CUSTODY')).toThrowError(CustodyError);
  });
});

describe('toolingCustody 重复提交幂等', () => {
  it('相同动作重复提交只调用一次 API 并返回同一结果', async () => {
    const { api, state } = createFakeApi();
    const service = new ToolingCustodyService(api);
    const input = { recordId: 'rec-001', operator: '张三', target: '王五' };

    const first = await service.execute('LEND', input);
    const second = await service.execute('LEND', input);

    expect(second.actionId).toBe(first.actionId);
    expect(state.calls.filter((c) => c === 'lend:rec-001')).toHaveLength(1);
  });

  it('并发重复提交共享同一 in-flight 结果', async () => {
    const { api, state } = createFakeApi();
    const service = new ToolingCustodyService(api);
    const input = { recordId: 'rec-002', operator: '李四', target: 'A-01-01' };

    const [a, b] = await Promise.all([
      service.execute('RETURN', input),
      service.execute('RETURN', input),
    ]);

    expect(a.actionId).toBe(b.actionId);
    expect(state.calls.filter((c) => c === 'return:rec-002')).toHaveLength(1);
  });

  it('幂等键由动作与入参稳定生成', () => {
    const input = { recordId: 'rec-001', operator: '张三', target: '王五' };
    expect(buildIdempotencyKey('LEND', input)).toBe('LEND:rec-001:张三:王五');
    expect(buildIdempotencyKey('LEND', input)).toBe(buildIdempotencyKey('LEND', input));
  });
});
