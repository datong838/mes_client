import { describe, expect, it, vi } from 'vitest';
import {
  buildIdempotencyKey,
  createHandoffRepo,
  isChecklistComplete,
  loadHandoffDraft,
  submitHandoff,
  validateHandoffInput,
  type DraftChecklistItem,
  type DraftSummary,
  type HandoffInput,
  type HandoffRecord,
  type HttpClient,
} from './sharedDraftHandoff.js';

function makeChecklist(checked = true): DraftChecklistItem[] {
  return [
    { key: 'content', label: '内容已保存', checked },
    { key: 'attachments', label: '附件已上传', checked },
  ];
}

function makeDraft(): DraftSummary {
  return {
    draftId: 'd-1001',
    title: '季度报告草稿',
    ownerId: 'u-1',
    ownerName: '张三',
    updatedAt: '2024-05-01T10:00:00Z',
    revision: 3,
    checklist: makeChecklist(true),
  };
}

function makeRecord(input: HandoffInput): HandoffRecord {
  return {
    handoffId: 'h-1',
    draftId: input.draftId,
    fromUserId: 'u-1',
    toUserId: input.toUserId,
    status: 'confirmed',
    idempotencyKey: input.idempotencyKey,
    createdAt: '2024-05-01T11:00:00Z',
  };
}

function makeClient(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async () => makeDraft()),
    post: vi.fn(async (_path: string, body: unknown) => makeRecord(body as HandoffInput)),
    ...overrides,
  } as unknown as HttpClient;
}

const validInput: HandoffInput = {
  draftId: 'd-1001',
  toUserId: 'u-2',
  checklist: makeChecklist(true),
  idempotencyKey: buildIdempotencyKey('d-1001', 'u-2', 3),
};

describe('validateHandoffInput', () => {
  it('正常路径：合法入参通过校验并 trim', () => {
    const res = validateHandoffInput({ ...validInput, draftId: '  d-1001  ' });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.draftId).toBe('d-1001');
      expect(res.value.checklist).toHaveLength(2);
    }
  });

  it('参数非法：缺少 toUserId 返回 INVALID_INPUT', () => {
    const res = validateHandoffInput({ ...validInput, toUserId: '   ' });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('INVALID_INPUT');
    }
  });

  it('参数非法：checklist 项格式错误返回 INVALID_INPUT', () => {
    const res = validateHandoffInput({
      ...validInput,
      checklist: [{ key: '', label: 'x', checked: true }],
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('INVALID_INPUT');
    }
  });
});

describe('isChecklistComplete', () => {
  it('全部勾选返回 true', () => {
    expect(isChecklistComplete(makeChecklist(true))).toBe(true);
  });

  it('存在未勾选项返回 false', () => {
    expect(isChecklistComplete(makeChecklist(false))).toBe(false);
  });

  it('空清单返回 false', () => {
    expect(isChecklistComplete([])).toBe(false);
  });
});

describe('loadHandoffDraft', () => {
  it('正常路径：通过真 API 客户端加载草稿', async () => {
    const client = makeClient();
    const repo = createHandoffRepo(client);
    const res = await loadHandoffDraft(repo, 'd-1001');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.draftId).toBe('d-1001');
    }
    expect(client.get).toHaveBeenCalledWith('/api/tnet/drafts/d-1001');
  });

  it('参数非法：空 draftId 返回 INVALID_INPUT 且不发起请求', async () => {
    const client = makeClient();
    const repo = createHandoffRepo(client);
    const res = await loadHandoffDraft(repo, '  ');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('INVALID_INPUT');
    }
    expect(client.get).not.toHaveBeenCalled();
  });

  it('网络异常返回 NETWORK_ERROR', async () => {
    const client = makeClient({
      get: vi.fn(async () => {
        throw new Error('boom');
      }),
    });
    const repo = createHandoffRepo(client);
    const res = await loadHandoffDraft(repo, 'd-1001');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('NETWORK_ERROR');
    }
  });
});

describe('submitHandoff', () => {
  it('正常路径：核对完成后提交成功', async () => {
    const client = makeClient();
    const repo = createHandoffRepo(client);
    const res = await submitHandoff(repo, validInput);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.handoffId).toBe('h-1');
      expect(res.value.status).toBe('confirmed');
    }
    expect(client.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：缺少 idempotencyKey 返回 INVALID_INPUT 且不提交', async () => {
    const client = makeClient();
    const repo = createHandoffRepo(client);
    const res = await submitHandoff(repo, { ...validInput, idempotencyKey: '' });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('INVALID_INPUT');
    }
    expect(client.post).not.toHaveBeenCalled();
  });

  it('核对未完成返回 CHECKLIST_INCOMPLETE 且不提交', async () => {
    const client = makeClient();
    const repo = createHandoffRepo(client);
    const res = await submitHandoff(repo, { ...validInput, checklist: makeChecklist(false) });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('CHECKLIST_INCOMPLETE');
    }
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同幂等键返回同一交接记录', async () => {
    const client = makeClient();
    const repo = createHandoffRepo(client);
    const first = await submitHandoff(repo, validInput);
    const second = await submitHandoff(repo, validInput);
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(second.value.handoffId).toBe(first.value.handoffId);
      expect(second.value.idempotencyKey).toBe(first.value.idempotencyKey);
    }
    expect(client.post).toHaveBeenCalledTimes(2);
  });
});

describe('buildIdempotencyKey', () => {
  it('相同输入生成相同键', () => {
    expect(buildIdempotencyKey('d-1', 'u-2', 1)).toBe(buildIdempotencyKey('d-1', 'u-2', 1));
  });

  it('不同修订号生成不同键', () => {
    expect(buildIdempotencyKey('d-1', 'u-2', 1)).not.toBe(buildIdempotencyKey('d-1', 'u-2', 2));
  });

  it('键包含草稿与接收人信息', () => {
    const key = buildIdempotencyKey('d-1', 'u-2', 5);
    expect(key).toContain('d-1');
    expect(key).toContain('u-2');
    expect(key).toContain('5');
  });
});
