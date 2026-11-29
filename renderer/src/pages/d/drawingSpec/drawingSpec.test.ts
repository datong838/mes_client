import { describe, expect, it, vi } from 'vitest';
import {
  validateId,
  validateQuery,
  type DrawingSpecApi,
  type DrawingSpecItem,
} from './drawingSpec.js';

function makeItem(id: string): DrawingSpecItem {
  return {
    id,
    drawingNo: `DWG-${id}`,
    name: `零件-${id}`,
    revision: 'A',
    specParams: { 材质: '45#钢', 直径: 20 },
    updatedAt: '2024-01-01T00:00:00.000Z',
  };
}

function makeApi(): DrawingSpecApi {
  const store = new Map<string, DrawingSpecItem>();
  store.set('1', makeItem('1'));
  store.set('2', makeItem('2'));
  return {
    list: vi.fn(async ({ keyword, page, pageSize }) => {
      const all = Array.from(store.values()).filter((it) =>
        keyword ? it.drawingNo.includes(keyword) || it.name.includes(keyword) : true,
      );
      const start = (page - 1) * pageSize;
      return { items: all.slice(start, start + pageSize), total: all.length };
    }),
    get: vi.fn(async (id: string) => {
      const found = store.get(id);
      if (!found) {
        throw { code: 'NOT_FOUND', message: `图纸 ${id} 不存在` };
      }
      return found;
    }),
  };
}

describe('drawingSpec 参数校验', () => {
  it('正常路径：合法查询参数通过校验', () => {
    expect(validateQuery({ keyword: 'DWG', page: 1, pageSize: 10 })).toBeNull();
    expect(validateId('1')).toBeNull();
  });

  it('参数非法：page/pageSize/keyword/id 非法返回错误码', () => {
    expect(validateQuery({ page: 0, pageSize: 10 })?.code).toBe('INVALID_QUERY');
    expect(validateQuery({ page: 1, pageSize: 0 })?.code).toBe('INVALID_QUERY');
    expect(validateQuery({ page: 1, pageSize: 101 })?.code).toBe('INVALID_QUERY');
    expect(validateId('')?.code).toBe('INVALID_QUERY');
    expect(validateId(undefined)?.code).toBe('INVALID_QUERY');
  });

  it('重复提交（幂等）：相同查询多次调用返回一致结果', async () => {
    const api = makeApi();
    const query = { keyword: '', page: 1, pageSize: 10 };
    const first = await api.list(query);
    const second = await api.list(query);
    expect(second).toEqual(first);
    expect(api.list).toHaveBeenCalledTimes(2);
  });
});

describe('drawingSpec API 交互', () => {
  it('正常路径：列表与详情可获取', async () => {
    const api = makeApi();
    const list = await api.list({ page: 1, pageSize: 10 });
    expect(list.total).toBe(2);
    expect(list.items).toHaveLength(2);
    const detail = await api.get('1');
    expect(detail.drawingNo).toBe('DWG-1');
    expect(detail.specParams['材质']).toBe('45#钢');
  });

  it('参数非法：不存在的 id 抛出 NOT_FOUND', async () => {
    const api = makeApi();
    await expect(api.get('999')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('重复提交（幂等）：重复获取同一详情结果一致', async () => {
    const api = makeApi();
    const a = await api.get('2');
    const b = await api.get('2');
    expect(b).toEqual(a);
  });
});
