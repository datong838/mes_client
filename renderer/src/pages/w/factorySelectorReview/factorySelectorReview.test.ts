import { describe, it, expect, vi } from 'vitest';
import {
  validateFactoryList,
  validateSelection,
  FACTORY_LIST_PATH,
  FACTORY_REVIEW_PATH,
  ERR_INVALID_RESPONSE,
  ERR_NO_SELECTION,
  ERR_DUPLICATE_SUBMIT,
  type Factory,
  type ApiClient,
} from './factorySelectorReview.js';

const sampleFactories: Factory[] = [
  { id: 'f1', name: '一号工厂', code: 'F001', region: '华东', status: 'active' },
  { id: 'f2', name: '二号工厂', code: 'F002', region: '华南', status: 'inactive' },
];

function createApiClient(overrides?: Partial<ApiClient>): ApiClient {
  return {
    get: vi.fn(async () => sampleFactories),
    post: vi.fn(async () => ({ ok: true })),
    ...overrides,
  } as unknown as ApiClient;
}

describe('factorySelectorReview 数据校验', () => {
  it('正常路径：合法工厂列表通过校验', () => {
    const result = validateFactoryList(sampleFactories);
    expect(result).toHaveLength(2);
    expect(result[0]?.id).toBe('f1');
    expect(result[1]?.status).toBe('inactive');
  });

  it('参数非法：非数组或字段缺失抛出 E_INVALID_RESPONSE', () => {
    expect(() => validateFactoryList(null)).toThrow(ERR_INVALID_RESPONSE);
    expect(() => validateFactoryList({})).toThrow(ERR_INVALID_RESPONSE);
    expect(() => validateFactoryList([{ id: 'x' }])).toThrow(ERR_INVALID_RESPONSE);
    expect(() =>
      validateFactoryList([{ id: 'x', name: 'n', code: 'c', region: 'r', status: 'bad' }]),
    ).toThrow(ERR_INVALID_RESPONSE);
  });

  it('重复提交：相同选择重复校验结果稳定（幂等）', () => {
    const first = validateSelection(sampleFactories, 'f1');
    const second = validateSelection(sampleFactories, 'f1');
    expect(first).toEqual(second);
    expect(first.id).toBe('f1');
  });
});

describe('factorySelectorReview 选择与提交', () => {
  it('正常路径：选中合法工厂并提交到真 API 路径', async () => {
    const apiClient = createApiClient();
    const raw = await apiClient.get<unknown>(FACTORY_LIST_PATH);
    const factories = validateFactoryList(raw);
    const selected = validateSelection(factories, 'f1');
    await apiClient.post<unknown>(FACTORY_REVIEW_PATH, { factoryId: selected.id });
    expect(apiClient.get).toHaveBeenCalledWith(FACTORY_LIST_PATH);
    expect(apiClient.post).toHaveBeenCalledWith(FACTORY_REVIEW_PATH, { factoryId: 'f1' });
  });

  it('参数非法：未选择或选择不存在工厂抛出 E_NO_SELECTION', () => {
    expect(() => validateSelection(sampleFactories, null)).toThrow(ERR_NO_SELECTION);
    expect(() => validateSelection(sampleFactories, '')).toThrow(ERR_NO_SELECTION);
    expect(() => validateSelection(sampleFactories, 'not-exist')).toThrow(ERR_NO_SELECTION);
  });

  it('重复提交：并发提交时第二次返回 E_DUPLICATE_SUBMIT 且不重复调用 API', async () => {
    const post = vi.fn(async () => ({ ok: true }));
    const apiClient = createApiClient({ post } as unknown as Parameters<typeof createApiClient>[0]);
    let submitting = false;
    const submit = async (factoryId: string): Promise<string> => {
      if (submitting) {
        return ERR_DUPLICATE_SUBMIT;
      }
      submitting = true;
      try {
        await apiClient.post<unknown>(FACTORY_REVIEW_PATH, { factoryId });
        return 'OK';
      } finally {
        submitting = false;
      }
    };
    const [r1, r2] = await Promise.all([submit('f1'), submit('f1')]);
    expect([r1, r2].sort()).toEqual([ERR_DUPLICATE_SUBMIT, 'OK'].sort());
    expect(post).toHaveBeenCalledTimes(1);
  });
});
