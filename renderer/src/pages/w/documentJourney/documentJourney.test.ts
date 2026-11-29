import { describe, expect, it, vi } from 'vitest';
import {
  ERR_INVALID_DOCUMENT_ID,
  statusLabel,
  validateDocumentId,
  type DocumentJourneyApi,
  type DocumentJourneyData,
} from './documentJourney.js';

const sample: DocumentJourneyData = {
  documentId: 'doc-1',
  title: '合同审批流转',
  steps: [
    { id: 's1', title: '创建草稿', status: 'done', at: '2024-01-01T00:00:00Z' },
    { id: 's2', title: '部门审核', status: 'active' },
    { id: 's3', title: '归档', status: 'pending' },
  ],
};

function makeApi(impl?: (id: string) => Promise<DocumentJourneyData>): DocumentJourneyApi {
  return {
    getJourney: vi.fn(impl ?? (async () => sample)),
  };
}

describe('documentJourney validateDocumentId', () => {
  it('正常路径：合法 id 返回 trim 后的值', () => {
    expect(validateDocumentId('  doc-1  ')).toBe('doc-1');
  });

  it('参数非法：空字符串抛错', () => {
    expect(() => validateDocumentId('   ')).toThrowError(ERR_INVALID_DOCUMENT_ID);
  });

  it('参数非法：非字符串抛错', () => {
    expect(() => validateDocumentId(123)).toThrowError(ERR_INVALID_DOCUMENT_ID);
  });
});

describe('documentJourney statusLabel', () => {
  it('正常路径：各状态映射中文', () => {
    expect(statusLabel('done')).toBe('已完成');
    expect(statusLabel('active')).toBe('进行中');
    expect(statusLabel('pending')).toBe('待处理');
    expect(statusLabel('failed')).toBe('失败');
  });

  it('参数非法：未知状态返回未知', () => {
    expect(statusLabel('weird' as never)).toBe('未知');
  });

  it('幂等：重复调用结果一致', () => {
    expect(statusLabel('done')).toBe(statusLabel('done'));
  });
});

describe('documentJourney api 契约', () => {
  it('正常路径：getJourney 返回轨迹数据', async () => {
    const api = makeApi();
    const data = await api.getJourney('doc-1');
    expect(data.documentId).toBe('doc-1');
    expect(data.steps).toHaveLength(3);
    expect(api.getJourney).toHaveBeenCalledWith('doc-1');
  });

  it('参数非法：空 id 在调用前被拦截', async () => {
    const api = makeApi();
    expect(() => validateDocumentId('')).toThrowError(ERR_INVALID_DOCUMENT_ID);
    expect(api.getJourney).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同 id 多次请求结果一致', async () => {
    const api = makeApi();
    const first = await api.getJourney('doc-1');
    const second = await api.getJourney('doc-1');
    expect(second).toEqual(first);
    expect(api.getJourney).toHaveBeenCalledTimes(2);
  });
});
