import { describe, expect, it, vi } from 'vitest';
import {
  ERR_INVALID_DOCUMENT_ID,
  statusLabel,
  statusOfState,
  validateDocumentId,
  type DocumentJourneyApi,
  type DocumentJourneyData,
} from './documentJourney.js';

/**
 * 2026-12-02 契约变更（接线台账 §6.4）：文档轨迹改为「fileId → 版本链 + 任务列表」，
 * 老库没有抽象 steps；版本状态显示原值（已审/待审），仅样式映射 done/pending。
 */

const sample: DocumentJourneyData = {
  flowId: '2023050001',
  caption: '计量确认-2023',
  versions: [
    { key: '2023050001#1', version: 'A0', state: '已审', fileName: '2023050001_1.pdf', publishedBy: '0574', uploadedAt: '2023-05-11 07:58:05', effectiveDate: '2023-05-10' },
    { key: '2023050001#2', version: 'A0', state: '待审', fileName: '2023050001_2.pdf', publishedBy: '0574', uploadedAt: '2023-05-11 10:42:21', effectiveDate: '2023-05-11' },
  ],
  tasks: [
    { id: 't1', taskType: 'review', assignee: 'admin', status: 'open', dueDate: '2026-12-31', note: '联调验证' },
  ],
};

function makeApi(impl?: (id: string) => Promise<DocumentJourneyData>): DocumentJourneyApi {
  return { getJourney: vi.fn(impl ?? (async () => sample)) };
}

describe('validateDocumentId', () => {
  it('正常路径：合法 id 返回 trim 后的值（fileId 可含 #）', () => {
    expect(validateDocumentId('  2023050001#1  ')).toBe('2023050001#1');
  });

  it('参数非法：空字符串与非字符串抛错', () => {
    expect(() => validateDocumentId('   ')).toThrowError(ERR_INVALID_DOCUMENT_ID);
    expect(() => validateDocumentId(123 as never)).toThrowError(ERR_INVALID_DOCUMENT_ID);
  });
});

describe('statusOfState（老库状态 → 样式）', () => {
  it('已审=done、待审=pending、其它=active、驳回=failed', () => {
    expect(statusOfState('已审')).toBe('done');
    expect(statusOfState('待审')).toBe('pending');
    expect(statusOfState('作废中')).toBe('active');
    expect(statusOfState('驳回')).toBe('failed');
  });

  it('幂等：重复调用结果一致', () => {
    expect(statusOfState('已审')).toBe(statusOfState('已审'));
  });
});

describe('statusLabel', () => {
  it('各状态映射中文，未知返回未知', () => {
    expect(statusLabel('done')).toBe('已完成');
    expect(statusLabel('active')).toBe('进行中');
    expect(statusLabel('pending')).toBe('待处理');
    expect(statusLabel('failed')).toBe('失败');
    expect(statusLabel('weird' as never)).toBe('未知');
  });
});

describe('api 契约', () => {
  it('正常路径：getJourney 返回版本链与任务', async () => {
    const api = makeApi();
    const data = await api.getJourney('2023050001#1');
    expect(data.flowId).toBe('2023050001');
    expect(data.caption).toBe('计量确认-2023');
    expect(data.versions).toHaveLength(2);
    expect(data.versions[0].state).toBe('已审');
    expect(data.tasks).toHaveLength(1);
    expect(api.getJourney).toHaveBeenCalledWith('2023050001#1');
  });

  it('参数非法：空 id 在调用前被拦截', async () => {
    const api = makeApi();
    expect(() => validateDocumentId('')).toThrowError(ERR_INVALID_DOCUMENT_ID);
    expect(api.getJourney).not.toHaveBeenCalled();
  });

  it('幂等：相同 id 多次请求结果一致', async () => {
    const api = makeApi();
    const first = await api.getJourney('2023050001#1');
    const second = await api.getJourney('2023050001#1');
    expect(second).toEqual(first);
    expect(api.getJourney).toHaveBeenCalledTimes(2);
  });
});
