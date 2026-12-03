import { describe, expect, it, vi } from 'vitest';
import {
  SpecEntryError,
  SpecEntryErrorCode,
  createSpecEntryRepo,
  makeIdempotencyKey,
  parseSpecRow,
  validateSpecInput,
  type ApiClient,
  type SpecEntryInput,
} from './specEntry.js';

/** 服务端 spec-entry 的真实行样本（wlmz 生产尺寸） */
const serverRow = {
  id: 'XD-01-0001',
  materialCode: 'XD-01-0001',
  materialName: 'RK124A(CH011)内管',
  width: 0,
  height: 0,
  length: 1193.5,
  weight: 0.165,
  tolerance: '',
  heatTreat: '',
};

const validInput: SpecEntryInput = {
  materialCode: 'XD-01-0001',
  width: 0,
  height: 0,
  length: 1193.5,
  weight: 0.165,
  tolerance: '',
};

describe('validateSpecInput', () => {
  it('正常路径：物料编码 + 非零重量通过', () => {
    expect(validateSpecInput(validInput).ok).toBe(true);
  });

  it('参数非法：物料编码为空', () => {
    expect(validateSpecInput({ ...validInput, materialCode: '  ' }).code).toBe(
      SpecEntryErrorCode.INVALID_MATERIAL_CODE,
    );
  });

  it('参数非法：尺寸为负', () => {
    expect(validateSpecInput({ ...validInput, length: -1 }).code).toBe(
      SpecEntryErrorCode.INVALID_DIMENSION,
    );
  });

  it('参数非法：单支重量为 0（会让计价算成 0）', () => {
    const r = validateSpecInput({ ...validInput, weight: 0 });
    expect(r.ok).toBe(false);
    expect(r.code).toBe(SpecEntryErrorCode.INVALID_DIMENSION);
    expect(r.message).toContain('重量');
  });
});

describe('makeIdempotencyKey', () => {
  it('同一物料同一尺寸得到同一键', () => {
    expect(makeIdempotencyKey(validInput)).toBe(makeIdempotencyKey({ ...validInput }));
  });

  it('尺寸变化即不同键', () => {
    expect(makeIdempotencyKey(validInput)).not.toBe(
      makeIdempotencyKey({ ...validInput, length: 1200 }),
    );
  });
});

describe('parseSpecRow', () => {
  it('正常路径：解析服务端字段', () => {
    const row = parseSpecRow(serverRow);
    expect(row.materialCode).toBe('XD-01-0001');
    expect(row.length).toBe(1193.5);
    expect(row.weight).toBe(0.165);
  });

  it('缺字段时按 0 / 空串兜底，不抛错', () => {
    const row = parseSpecRow({ id: 'X-1' });
    expect(row.materialCode).toBe('X-1');
    expect(row.weight).toBe(0);
    expect(row.tolerance).toBe('');
  });
});

describe('createSpecEntryRepo', () => {
  it('listSpecs：读 items 并带上 keyword/page/pageSize', async () => {
    const get = vi.fn().mockResolvedValue({ items: [serverRow], total: 905, page: 1, pageSize: 20 });
    const api: ApiClient = { get, post: vi.fn() };
    const repo = createSpecEntryRepo(api);
    const page = await repo.listSpecs({ keyword: 'XD-01', page: 1, pageSize: 20 });
    expect(page.total).toBe(905);
    expect(page.items[0]?.materialName).toBe('RK124A(CH011)内管');
    expect(String(get.mock.calls[0]?.[0])).toBe(
      '/api/tnet/spec-entry?keyword=XD-01&page=1&pageSize=20',
    );
  });

  it('listSpecs：服务端给 records 也能读（老形状兼容）', async () => {
    const get = vi.fn().mockResolvedValue({ records: [serverRow] });
    const repo = createSpecEntryRepo({ get, post: vi.fn() });
    const page = await repo.listSpecs({});
    expect(page.items).toHaveLength(1);
    expect(page.total).toBe(1);
  });

  it('listSpecs：既无 items 也无 records 时抛 API_FAILURE', async () => {
    const repo = createSpecEntryRepo({ get: vi.fn().mockResolvedValue({}), post: vi.fn() });
    await expect(repo.listSpecs({})).rejects.toBeInstanceOf(SpecEntryError);
  });

  it('saveSpec：提交服务端要的六个字段', async () => {
    const post = vi.fn().mockResolvedValue(serverRow);
    const repo = createSpecEntryRepo({ get: vi.fn(), post });
    const saved = await repo.saveSpec(validInput);
    expect(saved.materialCode).toBe('XD-01-0001');
    expect(post).toHaveBeenCalledWith('/api/tnet/spec-entry', {
      materialCode: 'XD-01-0001',
      width: 0,
      height: 0,
      length: 1193.5,
      weight: 0.165,
      tolerance: '',
    });
  });

  it('saveSpec：物料不存在时把服务端错误原样透出', async () => {
    const post = vi.fn().mockRejectedValue(new Error('物料模具 X-9 不存在'));
    const repo = createSpecEntryRepo({ get: vi.fn(), post });
    await expect(repo.saveSpec({ ...validInput, materialCode: 'X-9' })).rejects.toThrow(
      '物料模具 X-9 不存在',
    );
  });
});
