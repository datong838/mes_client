import { describe, expect, it, vi } from 'vitest';
import {
  buildStateOptions,
  createHttpKnowledgeScopeApi,
  normalizeDoc,
  stateTone,
} from './wikiDraft.js';

describe('normalizeDoc', () => {
  it('真实一行：字段原样映射，不编默认值', () => {
    const doc = normalizeDoc({
      id: '2023050001#10',
      flowId: '2023050001',
      caption: '计量确认及案例',
      version: 'A0',
      state: '待审',
      fileName: '2023050001_10.doc',
      publishedBy: '0574',
      uploadedAt: '2023-05-22 08:12:49',
      keyword: '',
    });
    expect(doc).toEqual({
      id: '2023050001#10',
      flowId: '2023050001',
      caption: '计量确认及案例',
      version: 'A0',
      state: '待审',
      fileName: '2023050001_10.doc',
      publishedBy: '0574',
      uploadedAt: '2023-05-22 08:12:49',
      keyword: '',
    });
  });

  it('缺字段给空串', () => {
    const doc = normalizeDoc({ id: 'x' });
    expect(doc.caption).toBe('');
    expect(doc.state).toBe('');
    expect(doc.publishedBy).toBe('');
  });
});

describe('buildStateOptions', () => {
  it('真实 facets：已审 4 / 待审 18，按数量降序', () => {
    const opts = buildStateOptions([
      { state: '已审', count: 4 },
      { state: '待审', count: 18 },
    ]);
    expect(opts).toEqual([
      { state: '待审', count: 18 },
      { state: '已审', count: 4 },
    ]);
  });

  it('非数组 / 空 state 一律丢弃，不造选项', () => {
    expect(buildStateOptions(undefined)).toEqual([]);
    expect(buildStateOptions('x')).toEqual([]);
    expect(buildStateOptions([{ state: '', count: 3 }])).toEqual([]);
  });
});

describe('stateTone', () => {
  it('待审/草稿是警示，已审/发布是正常', () => {
    expect(stateTone('待审')).toBe('warn');
    expect(stateTone('草稿')).toBe('warn');
    expect(stateTone('已审')).toBe('ok');
    expect(stateTone('已发布')).toBe('ok');
    expect(stateTone('')).toBe('plain');
  });
});

describe('createHttpKnowledgeScopeApi', () => {
  it('筛选参数按 fileState / keyword 拼，不传空值', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ items: [], total: 0, page: 1, pageSize: 20, facets: [] }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const api = createHttpKnowledgeScopeApi('');
    await api.list({ page: 1, pageSize: 20 });
    expect(fetchMock.mock.calls[0][0]).toBe('/api/tnet/page/knowledgeScope?page=1&pageSize=20');

    await api.list({ page: 2, pageSize: 20, fileState: '待审', keyword: '计量' });
    const url = String(fetchMock.mock.calls[1][0]);
    expect(url).toContain('page=2');
    expect(url).toContain('fileState=%E5%BE%85%E5%AE%A1');
    expect(url).toContain('keyword=%E8%AE%A1%E9%87%8F');
    vi.unstubAllGlobals();
  });

  it('facets 会被归一后再返回', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [{ id: 'a', state: '待审' }],
          total: 1,
          page: 1,
          pageSize: 20,
          facets: [{ state: '已审', count: 4 }, { state: '待审', count: 18 }],
          note: 'x',
        }),
      }),
    );
    const api = createHttpKnowledgeScopeApi('');
    const res = await api.list({ page: 1, pageSize: 20 });
    expect(res.facets[0].state).toBe('待审');
    expect(res.items).toHaveLength(1);
    expect(res.note).toBe('x');
    vi.unstubAllGlobals();
  });

  it('HTTP 非 200 抛错，不当空清单', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({}) }));
    const api = createHttpKnowledgeScopeApi('');
    await expect(api.list({ page: 1, pageSize: 20 })).rejects.toThrow('HTTP 500');
    vi.unstubAllGlobals();
  });
});
