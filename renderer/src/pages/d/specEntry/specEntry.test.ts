import { describe, expect, it, vi } from 'vitest';
import {
  SpecEntryError,
  SpecEntryErrorCode,
  buildIdempotencyKey,
  createSpecEntryRepo,
  handleSubmitSpecEntry,
  validateSpecEntryInput,
  type ApiClient,
  type SpecEntryInput,
  type SpecEntryRecord,
  type SpecEntryRepo,
} from './specEntry.js';

function makeRecord(input: SpecEntryInput, id: string): SpecEntryRecord {
  return {
    id,
    productId: input.productId,
    specName: input.specName,
    specValue: input.specValue,
    unit: input.unit,
    remark: input.remark,
    createdAt: '2024-01-01T00:00:00.000Z',
  };
}

function makeRepo(): SpecEntryRepo {
  let seq = 0;
  return {
    async createSpec(input: SpecEntryInput) {
      seq += 1;
      return makeRecord(input, `rec-${seq}`);
    },
    async listSpecs() {
      return [];
    },
  } as unknown as SpecEntryRepo;
}

const validInput: SpecEntryInput = {
  productId: 'P-1001',
  specName: '长度',
  specValue: '120',
  unit: 'mm',
  remark: '首件',
};

describe('validateSpecEntryInput', () => {
  it('正常路径：合法入参不抛错', () => {
    expect(() => validateSpecEntryInput(validInput)).not.toThrow();
  });

  it('参数非法：产品编号为空抛 INVALID_PRODUCT_ID', () => {
    try {
      validateSpecEntryInput({ ...validInput, productId: '' });
      throw new Error('should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(SpecEntryError);
      expect((err as SpecEntryError).code).toBe(
        SpecEntryErrorCode.INVALID_PRODUCT_ID,
      );
    }
  });

  it('参数非法：规格值为空白抛 INVALID_SPEC_VALUE', () => {
    try {
      validateSpecEntryInput({ ...validInput, specValue: '   ' });
      throw new Error('should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(SpecEntryError);
      expect((err as SpecEntryError).code).toBe(
        SpecEntryErrorCode.INVALID_SPEC_VALUE,
      );
    }
  });
});

describe('handleSubmitSpecEntry', () => {
  it('正常路径：提交成功并返回记录', async () => {
    const repo = makeRepo();
    const result = await handleSubmitSpecEntry(validInput, { repo });
    expect(result.ok).toBe(true);
    expect(result.record.productId).toBe('P-1001');
    expect(result.record.specName).toBe('长度');
    expect(result.idempotentReplay).toBe(false);
  });

  it('参数非法：规格名称为空抛 INVALID_SPEC_NAME', async () => {
    const repo = makeRepo();
    await expect(
      handleSubmitSpecEntry({ ...validInput, specName: '' }, { repo }),
    ).rejects.toMatchObject({ code: SpecEntryErrorCode.INVALID_SPEC_NAME });
  });

  it('重复提交：相同内容第二次抛 DUPLICATE_SUBMIT', async () => {
    const repo = makeRepo();
    const submittedKeys = new Set<string>();
    await handleSubmitSpecEntry(validInput, { repo, submittedKeys });
    await expect(
      handleSubmitSpecEntry(validInput, { repo, submittedKeys }),
    ).rejects.toMatchObject({ code: SpecEntryErrorCode.DUPLICATE_SUBMIT });
  });
});

describe('buildIdempotencyKey', () => {
  it('正常路径：相同内容生成相同键', () => {
    expect(buildIdempotencyKey(validInput)).toBe(buildIdempotencyKey({ ...validInput }));
  });

  it('参数非法：不同内容生成不同键', () => {
    expect(buildIdempotencyKey(validInput)).not.toBe(
      buildIdempotencyKey({ ...validInput, specValue: '121' }),
    );
  });

  it('重复提交：键稳定且带前缀', () => {
    const key = buildIdempotencyKey(validInput);
    expect(key.startsWith('spec-')).toBe(true);
    expect(key).toBe(buildIdempotencyKey(validInput));
  });
});

describe('createSpecEntryRepo', () => {
  it('正常路径：调用真实 HTTP 客户端并返回记录', async () => {
    const post = vi.fn(async () => ({ record: makeRecord(validInput, 'rec-http') }));
    const get = vi.fn(async () => ({ records: [] }));
    const api: ApiClient = { post, get } as unknown as ApiClient;
    const repo = createSpecEntryRepo(api);
    const record = await repo.createSpec(validInput, 'spec-abc');
    expect(record.id).toBe('rec-http');
    expect(post).toHaveBeenCalledWith(
      '/api/tnet/spec-entry',
      validInput,
      { 'Idempotency-Key': 'spec-abc' },
    );
  });

  it('参数非法：服务端返回结构非法抛 API_FAILURE', async () => {
    const api = {
      post: async () => ({}) as never,
      get: async () => ({ records: [] }),
    } as unknown as ApiClient;
    const repo = createSpecEntryRepo(api);
    await expect(repo.createSpec(validInput, 'k')).rejects.toMatchObject({
      code: SpecEntryErrorCode.API_FAILURE,
    });
  });

  it('重复提交：同一幂等键透传给 HTTP 客户端', async () => {
    const post = vi.fn(async () => ({ record: makeRecord(validInput, 'rec-1') }));
    const api: ApiClient = { post, get: async () => ({ records: [] }) } as unknown as ApiClient;
    const repo = createSpecEntryRepo(api);
    const key = buildIdempotencyKey(validInput);
    await repo.createSpec(validInput, key);
    await repo.createSpec(validInput, key);
    const calls = post.mock.calls as unknown as Array<[string, unknown, Record<string, string>]>;
    expect(calls).toHaveLength(2);
    expect(calls[0]?.[2]?.['Idempotency-Key']).toBe(key);
    expect(calls[1]?.[2]?.['Idempotency-Key']).toBe(key);
  });
});
