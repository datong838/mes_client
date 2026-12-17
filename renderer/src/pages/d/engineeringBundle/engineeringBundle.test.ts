// @ts-nocheck — 视觉稿移植
import { describe, expect, it, vi } from 'vitest';
import {
  ENGINEERING_BUNDLE_API_PATH,
  EngineeringBundleError,
  EngineeringBundleErrorCode,
  EngineeringBundleStore,
  buildViewModel,
  fetchEngineeringBundle,
  validateRevisionId,
  type BomRevision,
  type TypedHttpClient,
} from './engineeringBundle';

function makeRevision(overrides: Partial<BomRevision> = {}): BomRevision {
  return {
    revisionId: 'REV-001',
    productCode: 'P-100',
    productName: '示例产品',
    revision: 'A',
    status: 'released',
    lines: [
      {
        lineId: 'L1',
        materialCode: 'M-001',
        materialName: '钢板',
        quantity: 2,
        unit: 'kg',
      },
    ],
    routings: [
      {
        stepNo: 10,
        operationCode: 'OP10',
        operationName: '下料',
        workCenter: 'WC-01',
        standardMinutes: 15,
      },
      {
        stepNo: 20,
        operationCode: 'OP20',
        operationName: '焊接',
        workCenter: 'WC-02',
        standardMinutes: 25,
      },
    ],
    ...overrides,
  };
}

function makeClient(revision: BomRevision): TypedHttpClient {
  return {
    get: vi.fn(async <T,>(path: string, query?: Record<string, string>): Promise<T> => {
      expect(path).toBe(ENGINEERING_BUNDLE_API_PATH);
      expect(query?.revisionId).toBe(revision.revisionId);
      return { revision } as unknown as T;
    }),
  } as unknown as TypedHttpClient;
}

// ---------------------------------------------------------------------------
// 正常路径
// ---------------------------------------------------------------------------

describe('engineeringBundle 正常路径', () => {
  it('validateRevisionId 接受合法 ID', () => {
    expect(validateRevisionId('REV-001')).toBe('REV-001');
    expect(validateRevisionId('  abc_123  ')).toBe('abc_123');
  });

  it('fetchEngineeringBundle 通过真 API 客户端拉取并返回 revision', async () => {
    const revision = makeRevision();
    const client = makeClient(revision);
    const result = await fetchEngineeringBundle(client, 'REV-001');
    expect(result).toEqual(revision);
    expect(client.get).toHaveBeenCalledTimes(1);
  });

  it('buildViewModel 汇总用料行数、工序数与标准工时', () => {
    const vm = buildViewModel(makeRevision());
    expect(vm.totalMaterialLines).toBe(1);
    expect(vm.totalRoutingSteps).toBe(2);
    expect(vm.totalStandardMinutes).toBe(40);
  });

  it('标准工时为空时不补 0：合计返回 null（页面显示待业务提供）', () => {
    const base = makeRevision();
    const revision = makeRevision({
      routings: base.routings.map((r) => ({ ...r, standardMinutes: null })),
    });
    const vm = buildViewModel(revision);
    expect(vm.totalRoutingSteps).toBe(2);
    expect(vm.totalStandardMinutes).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// 参数非法
// ---------------------------------------------------------------------------

describe('engineeringBundle 参数非法', () => {
  it('validateRevisionId 拒绝空字符串', () => {
    expect(() => validateRevisionId('')).toThrowError(EngineeringBundleError);
    try {
      validateRevisionId('');
    } catch (err) {
      expect((err as EngineeringBundleError).code).toBe(
        EngineeringBundleErrorCode.INVALID_REVISION_ID,
      );
    }
  });

  it('validateRevisionId 拒绝非字符串与非法字符', () => {
    expect(() => validateRevisionId(undefined)).toThrowError(EngineeringBundleError);
    expect(() => validateRevisionId('bad id!')).toThrowError(EngineeringBundleError);
    expect(() => validateRevisionId('a'.repeat(65))).toThrowError(EngineeringBundleError);
  });

  it('fetchEngineeringBundle 在客户端抛错时包装为 FETCH_FAILED', async () => {
    const client: TypedHttpClient = {
      get: vi.fn(async () => {
        throw new Error('network down');
      }),
    };
    await expect(fetchEngineeringBundle(client, 'REV-001')).rejects.toMatchObject({
      code: EngineeringBundleErrorCode.FETCH_FAILED,
    });
  });

  it('fetchEngineeringBundle 在返回为空时抛 EMPTY_RESULT', async () => {
    const client: TypedHttpClient = {
      get: vi.fn(async () => ({}) as never),
    };
    await expect(fetchEngineeringBundle(client, 'REV-001')).rejects.toMatchObject({
      code: EngineeringBundleErrorCode.EMPTY_RESULT,
    });
  });
});

// ---------------------------------------------------------------------------
// 重复提交（幂等）
// ---------------------------------------------------------------------------

describe('engineeringBundle 重复提交幂等', () => {
  it('并发重复提交同一 revisionId 只触发一次 API 调用', async () => {
    const revision = makeRevision();
    const client = makeClient(revision);
    const store = new EngineeringBundleStore(client);

    const [a, b, c] = await Promise.all([
      store.load('REV-001'),
      store.load('REV-001'),
      store.load('REV-001'),
    ]);

    expect(a).toEqual(revision);
    expect(b).toEqual(revision);
    expect(c).toEqual(revision);
    expect(client.get).toHaveBeenCalledTimes(1);
  });

  it('串行重复提交命中缓存不再调用 API', async () => {
    const revision = makeRevision();
    const client = makeClient(revision);
    const store = new EngineeringBundleStore(client);

    await store.load('REV-001');
    await store.load('REV-001');

    expect(client.get).toHaveBeenCalledTimes(1);
  });

  it('失败后允许重试并重新调用 API', async () => {
    const revision = makeRevision();
    let attempt = 0;
    const client: TypedHttpClient = {
      get: vi.fn(async <T,>(): Promise<T> => {
        attempt += 1;
        if (attempt === 1) {
          throw new Error('transient');
        }
        return { revision } as unknown as T;
      }),
    } as unknown as TypedHttpClient;
    const store = new EngineeringBundleStore(client);

    await expect(store.load('REV-001')).rejects.toMatchObject({
      code: EngineeringBundleErrorCode.FETCH_FAILED,
    });
    const result = await store.load('REV-001');
    expect(result).toEqual(revision);
    expect(client.get).toHaveBeenCalledTimes(2);
  });
});
