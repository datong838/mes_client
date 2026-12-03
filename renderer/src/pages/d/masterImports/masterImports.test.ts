import { describe, expect, it, vi } from 'vitest';
import {
  parseRows,
  validateRetirementInput,
  type MasterImportApi,
  type MasterImportDraftInput,
  type MasterRetirementInput,
} from './masterImports.js';

/**
 * 2026-12-02 契约变更（接线台账 §6.4）：服务端 draft 要 {type, rows[]}（rows 非空），
 * retirement 要 {entityType, entityCode, reason}；页面按此改，旧 {masterType, source, rowCount} 移除。
 */

function makeApi(): MasterImportApi {
  return {
    list: vi.fn(async () => []),
    createDraft: vi.fn(async (input: MasterImportDraftInput) => ({
      id: 'D1', batchNo: 'D1', masterType: input.type, source: 'temp_order',
      rowCount: input.rows.length, status: 'draft' as const, updatedAt: null,
    })),
    applyRetirement: vi.fn(async (input: MasterRetirementInput) => ({
      id: `${input.entityType}:${input.entityCode}`, batchNo: `${input.entityType}:${input.entityCode}`,
      masterType: input.entityType, source: input.entityCode, rowCount: 0,
      status: 'retired' as const, updatedAt: null,
    })),
  };
}

describe('parseRows', () => {
  it('正常路径：多行 JSON 解析为对象数组（忽略空行）', () => {
    const r = parseRows('{"a":1}\n\n{"b":2}\n');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.rows).toHaveLength(2);
  });

  it('参数非法：单行不是 JSON 对象 → E_INVALID_ROW_JSON', () => {
    expect(parseRows('[1,2,3]')).toEqual({ ok: false, code: 'E_INVALID_ROW_JSON' });
    expect(parseRows('not json')).toEqual({ ok: false, code: 'E_INVALID_ROW_JSON' });
  });

  it('参数非法：全空 → E_EMPTY_ROWS（服务端要求 rows 非空）', () => {
    expect(parseRows('  \n \n')).toEqual({ ok: false, code: 'E_EMPTY_ROWS' });
  });
});

describe('validateRetirementInput', () => {
  it('正常路径：合法实体与原因通过', () => {
    expect(validateRetirementInput({ entityType: 'device', entityCode: 'SB001', reason: '设备报废' })).toBeNull();
  });

  it('参数非法：实体类型不在白名单', () => {
    expect(validateRetirementInput({ entityType: 'order', entityCode: 'X', reason: '设备报废' })).toBe('E_INVALID_ENTITY_TYPE');
  });

  it('参数非法：空编码与过短原因', () => {
    expect(validateRetirementInput({ entityType: 'device', entityCode: '  ', reason: '设备报废' })).toBe('E_INVALID_ENTITY_CODE');
    expect(validateRetirementInput({ entityType: 'device', entityCode: 'SB001', reason: '坏' })).toBe('E_INVALID_REASON');
  });
});

describe('MasterImportApi 契约', () => {
  it('createDraft 按 {type, rows} 提交并返回草稿行', async () => {
    const api = makeApi();
    const created = await api.createDraft({ type: 'order', rows: [{ a: 1 }, { b: 2 }] });
    expect(created.status).toBe('draft');
    expect(created.rowCount).toBe(2);
    expect(api.createDraft).toHaveBeenCalledWith({ type: 'order', rows: [{ a: 1 }, { b: 2 }] });
  });

  it('applyRetirement 按 {entityType, entityCode, reason} 提交', async () => {
    const api = makeApi();
    const r = await api.applyRetirement({ entityType: 'mold', entityCode: 'MJ01', reason: '模具报废' });
    expect(r.status).toBe('retired');
    expect(r.id).toBe('mold:MJ01');
  });

  it('重复提交：同一实体退役由服务端 409 兜底', async () => {
    const api = makeApi();
    (api.applyRetirement as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('MJ01 已有退役申请'));
    await expect(api.applyRetirement({ entityType: 'mold', entityCode: 'MJ01', reason: '模具报废' }))
      .rejects.toThrow('已有退役申请');
  });
});
