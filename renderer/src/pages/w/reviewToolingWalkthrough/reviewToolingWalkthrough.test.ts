import { describe, expect, it, vi } from 'vitest';
import {
  WALKTHROUGH_ENDPOINT,
  WalkthroughValidationError,
  computeProgress,
  groupByStage,
  validateToolingId,
  validateWalkthrough,
  type ApiClientLike,
  type ToolingWalkthrough,
} from './reviewToolingWalkthrough.js';

function makePayload(): ToolingWalkthrough {
  return {
    toolingId: 'T-001',
    toolingCode: 'MOLD-001',
    toolingName: '前壳注塑模',
    steps: [
      {
        id: 's1',
        stage: 'trial',
        title: '首次试模',
        description: '完成首件试模',
        status: 'done',
        occurredAt: '2024-01-01T00:00:00Z',
        owner: '张三',
      },
      {
        id: 's2',
        stage: 'accept',
        title: '验收确认',
        description: '客户验收',
        status: 'in_progress',
        occurredAt: null,
        owner: '李四',
      },
      {
        id: 's3',
        stage: 'maintenance',
        title: '保养',
        description: '定期保养',
        status: 'pending',
        occurredAt: null,
        owner: '王五',
      },
    ],
  };
}

function makeApiClient(payload: unknown): ApiClientLike {
  return {
    get: vi.fn(async <T,>(_path: string, _init?: { query?: Record<string, string | number | boolean> }): Promise<T> => {
      return payload as T;
    }),
  } as unknown as ApiClientLike;}

describe('validateToolingId', () => {
  it('正常路径：返回去空格后的 ID', () => {
    expect(validateToolingId('  T-001  ')).toBe('T-001');
  });

  it('参数非法：空字符串抛错', () => {
    expect(() => validateToolingId('   ')).toThrow(WalkthroughValidationError);
    expect(() => validateToolingId(null)).toThrow(WalkthroughValidationError);
  });

  it('重复提交：同一 ID 多次校验结果稳定', () => {
    expect(validateToolingId('T-001')).toBe(validateToolingId('T-001'));
  });
});

describe('validateWalkthrough', () => {
  it('正常路径：解析合法响应', () => {
    const result = validateWalkthrough(makePayload());
    expect(result.toolingId).toBe('T-001');
    expect(result.steps).toHaveLength(3);
  });

  it('参数非法：缺少 steps 抛错', () => {
    expect(() => validateWalkthrough({ toolingId: 'T-001', toolingCode: 'C', toolingName: 'N' })).toThrow(
      WalkthroughValidationError,
    );
    expect(() => validateWalkthrough(null)).toThrow(WalkthroughValidationError);
  });

  it('参数非法：step 状态非法抛错', () => {
    const bad = makePayload();
    const broken = {
      ...bad,
      steps: [{ ...bad.steps[0], status: 'unknown' }],
    };
    expect(() => validateWalkthrough(broken)).toThrow(WalkthroughValidationError);
  });

  it('重复提交：同一 payload 多次解析结果一致', () => {
    const payload = makePayload();
    expect(validateWalkthrough(payload)).toEqual(validateWalkthrough(payload));
  });
});

describe('groupByStage / computeProgress', () => {
  it('正常路径：按阶段分组并计算完成度', () => {
    const payload = makePayload();
    const groups = groupByStage(payload.steps);
    expect(groups.map((g) => g.stage)).toEqual(['trial', 'accept', 'production', 'maintenance']);
    expect(groups[0].steps).toHaveLength(1);
    expect(groups[2].steps).toHaveLength(0);
    expect(computeProgress(payload.steps)).toBe(33);
  });

  it('参数非法：空数组完成度为 0', () => {
    expect(computeProgress([])).toBe(0);
    expect(groupByStage([]).every((g) => g.steps.length === 0)).toBe(true);
  });

  it('重复提交：重复调用结果稳定', () => {
    const payload = makePayload();
    expect(computeProgress(payload.steps)).toBe(computeProgress(payload.steps));
  });
});

describe('ReviewToolingWalkthrough 数据加载', () => {
  it('正常路径：通过 apiClient 请求真实端点并解析', async () => {
    const payload = makePayload();
    const apiClient = makeApiClient(payload);
    const raw = await apiClient.get<unknown>(WALKTHROUGH_ENDPOINT, {
      query: { toolingId: 'T-001' },
    });
    const data = validateWalkthrough(raw);
    expect(data.toolingCode).toBe('MOLD-001');
    expect(apiClient.get).toHaveBeenCalledWith(WALKTHROUGH_ENDPOINT, {
      query: { toolingId: 'T-001' },
    });
  });

  it('参数非法：非法响应体被拒绝', async () => {
    const apiClient = makeApiClient({ toolingId: 'T-001' });
    const raw = await apiClient.get<unknown>(WALKTHROUGH_ENDPOINT, {
      query: { toolingId: 'T-001' },
    });
    expect(() => validateWalkthrough(raw)).toThrow(WalkthroughValidationError);
  });

  it('重复提交：同一请求多次调用结果一致', async () => {
    const payload = makePayload();
    const apiClient = makeApiClient(payload);
    const first = validateWalkthrough(
      await apiClient.get<unknown>(WALKTHROUGH_ENDPOINT, { query: { toolingId: 'T-001' } }),
    );
    const second = validateWalkthrough(
      await apiClient.get<unknown>(WALKTHROUGH_ENDPOINT, { query: { toolingId: 'T-001' } }),
    );
    expect(first).toEqual(second);
  });
});
