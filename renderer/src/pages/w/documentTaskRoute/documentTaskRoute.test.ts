import { describe, expect, it, vi } from 'vitest';
import {
  EMPTY_FORM,
  draftKey,
  validateDraftForm,
  type DocumentTaskRouteApi,
  type DocumentTaskRouteItem,
} from './documentTaskRoute.js';

/**
 * 2026-12-02 契约变更（接线台账 §6.3）：表单从「标题/路由名/岗位/知识引用」
 * 改为服务端真实要求的「fileId / taskType / assignee / dueDate / note」；
 * 标题由服务端从 docFileDetails.fileCaption 带出（caption）。
 */

function makeItem(overrides: Partial<DocumentTaskRouteItem> = {}): DocumentTaskRouteItem {
  return {
    id: 'doc-1',
    fileId: 'file-001',
    caption: '工艺卡片 V3.pdf',
    taskType: 'review',
    assignee: '张三',
    dueDate: null,
    note: '',
    status: 'open',
    updatedAt: null,
    ...overrides,
  };
}

function makeApi(items: DocumentTaskRouteItem[] = []): DocumentTaskRouteApi {
  return {
    list: vi.fn(async () => items),
    createDraft: vi.fn(async (input) => makeItem({
      id: `doc-${items.length + 1}`,
      fileId: input.fileId,
      taskType: input.taskType,
      assignee: input.assignee,
      dueDate: input.dueDate ?? null,
      note: input.note ?? '',
    })),
  };
}

describe('validateDraftForm', () => {
  it('接受合法表单并裁剪空白', () => {
    const result = validateDraftForm({
      fileId: '  file-001  ',
      taskType: 'review',
      assignee: ' 张三 ',
      dueDate: ' 2026-12-31 ',
      note: '  请审阅  ',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.fileId).toBe('file-001');
      expect(result.value.taskType).toBe('review');
      expect(result.value.assignee).toBe('张三');
      expect(result.value.dueDate).toBe('2026-12-31');
      expect(result.value.note).toBe('请审阅');
    }
  });

  it('拒绝空 fileId', () => {
    const result = validateDraftForm({ ...EMPTY_FORM, assignee: '张三' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('E_FILE_ID_REQUIRED');
  });

  it('拒绝非法任务类型', () => {
    const result = validateDraftForm({ ...EMPTY_FORM, fileId: 'f', taskType: 'approve', assignee: '张三' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('E_TASK_TYPE_INVALID');
  });

  it('拒绝空指派人', () => {
    const result = validateDraftForm({ ...EMPTY_FORM, fileId: 'f', assignee: '   ' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('E_ASSIGNEE_REQUIRED');
  });

  it('拒绝非法截止日期（可空但填了必须 YYYY-MM-DD）', () => {
    const result = validateDraftForm({ ...EMPTY_FORM, fileId: 'f', assignee: '张三', dueDate: '2026/12/31' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('E_DUE_DATE_INVALID');
  });
});

describe('draftKey', () => {
  it('相同内容（去空白后）生成相同键', () => {
    const a = draftKey({ fileId: ' f ', taskType: 'review', assignee: '张三', dueDate: '', note: '' });
    const b = draftKey({ fileId: 'f', taskType: ' review ', assignee: '张三 ', dueDate: '', note: 'x' });
    expect(a).toBe(b);
  });

  it('不同 fileId 生成不同键', () => {
    const a = draftKey({ fileId: 'f1', taskType: 'review', assignee: '张三', dueDate: '', note: '' });
    const b = draftKey({ fileId: 'f2', taskType: 'review', assignee: '张三', dueDate: '', note: '' });
    expect(a).not.toBe(b);
  });

  it('重复调用结果稳定（幂等键）', () => {
    const values = { fileId: 'f', taskType: 'publish', assignee: '李四', dueDate: '2026-12-31', note: '' };
    expect(draftKey(values)).toBe(draftKey(values));
  });
});

describe('DocumentTaskRouteApi 契约', () => {
  it('list 返回真实形状（fileId/caption/taskType/assignee）', async () => {
    const api = makeApi([makeItem()]);
    const items = await api.list();
    expect(items).toHaveLength(1);
    expect(items[0].fileId).toBe('file-001');
    expect(items[0].caption).toBe('工艺卡片 V3.pdf');
    expect(items[0].status).toBe('open');
  });

  it('createDraft 返回创建结果（状态 open）', async () => {
    const api = makeApi();
    const created = await api.createDraft({ fileId: 'file-002', taskType: 'revise', assignee: '李四', dueDate: '2026-12-31' });
    expect(created.fileId).toBe('file-002');
    expect(created.taskType).toBe('revise');
    expect(created.status).toBe('open');
  });

  it('重复提交相同键被拦截', async () => {
    const api = makeApi();
    const values = { fileId: 'file-003', taskType: 'review', assignee: '王五', dueDate: '', note: '' };
    const submitted: string[] = [];
    const submit = async (): Promise<void> => {
      const key = draftKey(values);
      if (submitted.includes(key)) throw new Error('E_DUPLICATE_SUBMIT');
      await api.createDraft({ fileId: values.fileId, taskType: 'review', assignee: values.assignee });
      submitted.push(key);
    };
    await submit();
    await expect(submit()).rejects.toThrow('E_DUPLICATE_SUBMIT');
    expect(api.createDraft).toHaveBeenCalledTimes(1);
  });
});
