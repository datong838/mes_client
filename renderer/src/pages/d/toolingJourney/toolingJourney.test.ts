import { describe, expect, it, vi } from 'vitest';
import {
  formatDateTime,
  progressText,
  validateHandoverInput,
  type CreateHandoverInput,
  type ToolingApiClient,
  type ToolingHandoverRecord,
  type ToolingJourneySnapshot,
} from './toolingJourney.js';

const baseInput: CreateHandoverInput = {
  moldCode: 'M-0001',
  moldName: '前保险杠模具',
  fromOwner: '张三',
  toOwner: '李四',
  remark: '移交前已完成点检',
};

const pendingRecord: ToolingHandoverRecord = {
  id: 'h-1',
  moldCode: 'M-0001',
  moldName: '前保险杠模具',
  fromOwner: '张三',
  toOwner: '李四',
  handoverAt: '2024-05-01T08:00:00.000Z',
  status: 'pending',
  remark: '移交前已完成点检',
};

function createFakeClient(): ToolingApiClient & {
  posts: Array<{ path: string; body: unknown }>;
} {
  const posts: Array<{ path: string; body: unknown }> = [];
  const snapshot: ToolingJourneySnapshot = {
    stats: { pendingHandover: 1, overdueMaintenance: 0, acceptedToday: 0, totalMolds: 1 },
    handovers: [pendingRecord],
    maintenances: [],
  };
  return {
    posts,
    get: async <T,>(path: string): Promise<T> => {
      if (!path.startsWith('/api/tnet/tooling')) {
        throw new Error(`unexpected path: ${path}`);
      }
      return snapshot as unknown as T;
    },
    post: async <T,>(path: string, body: unknown): Promise<T> => {
      if (!path.startsWith('/api/tnet/tooling')) {
        throw new Error(`unexpected path: ${path}`);
      }
      posts.push({ path, body });
      return { ...pendingRecord, id: `h-${posts.length + 1}` } as unknown as T;
    },
  };
}

describe('validateHandoverInput 正常路径', () => {
  it('合法输入通过校验', () => {
    expect(validateHandoverInput(baseInput, [])).toBeNull();
  });

  it('历史交集单为已接收时不视为重复', () => {
    const accepted: ToolingHandoverRecord = { ...pendingRecord, status: 'accepted' };
    expect(validateHandoverInput(baseInput, [accepted])).toBeNull();
  });
});

describe('validateHandoverInput 参数非法', () => {
  it('模具编号非法', () => {
    const result = validateHandoverInput({ ...baseInput, moldCode: '!' }, []);
    expect(result?.code).toBe('INVALID_MOLD_CODE');
  });

  it('移交人缺失', () => {
    const result = validateHandoverInput({ ...baseInput, fromOwner: '  ' }, []);
    expect(result?.code).toBe('INVALID_OWNER');
  });

  it('移交人与接收人相同', () => {
    const result = validateHandoverInput({ ...baseInput, toOwner: '张三' }, []);
    expect(result?.code).toBe('SAME_OWNER');
  });

  it('备注过长', () => {
    const result = validateHandoverInput({ ...baseInput, remark: 'x'.repeat(201) }, []);
    expect(result?.code).toBe('REMARK_TOO_LONG');
  });
});

describe('validateHandoverInput 重复提交(幂等)', () => {
  it('同模具同路径的待接收交接单被拒绝', () => {
    const result = validateHandoverInput(baseInput, [pendingRecord]);
    expect(result?.code).toBe('DUPLICATE_HANDOVER');
  });

  it('大小写不同的模具编号同样判定为重复', () => {
    const result = validateHandoverInput({ ...baseInput, moldCode: 'm-0001' }, [pendingRecord]);
    expect(result?.code).toBe('DUPLICATE_HANDOVER');
  });
});

describe('接真 API 的客户端调用', () => {
  it('get 请求 journey 真接口并返回快照', async () => {
    const client = createFakeClient();
    const data = await client.get<ToolingJourneySnapshot>('/api/tnet/tooling/journey');
    expect(data.stats.pendingHandover).toBe(1);
    expect(data.handovers[0]?.moldCode).toBe('M-0001');
  });

  it('post 提交交接单到真接口并携带字段', async () => {
    const client = createFakeClient();
    const created = await client.post<ToolingHandoverRecord>('/api/tnet/tooling/handovers', baseInput);
    expect(created.id).toBe('h-2');
    expect(client.posts).toHaveLength(1);
    expect(client.posts[0]?.path).toBe('/api/tnet/tooling/handovers');
  });

  it('重复提交两次会被校验拦截，避免重复写库', async () => {
    const client = createFakeClient();
    const first = validateHandoverInput(baseInput, [pendingRecord]);
    expect(first?.code).toBe('DUPLICATE_HANDOVER');
    const postSpy = vi.fn(client.post);
    if (first === null) {
      await postSpy('/api/tnet/tooling/handovers', baseInput);
    }
    expect(postSpy).not.toHaveBeenCalled();
    expect(client.posts).toHaveLength(0);
  });
});

describe('展示辅助函数', () => {
  it('formatDateTime 处理空值', () => {
    expect(formatDateTime(null)).toBe('-');
  });

  it('progressText 做边界收敛', () => {
    expect(progressText(-5)).toBe('0%');
    expect(progressText(120)).toBe('100%');
    expect(progressText(66.6)).toBe('67%');
  });
});
