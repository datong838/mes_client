import { describe, expect, it, vi } from 'vitest';
import {
  API_BASE,
  PROGRESS_TEXT_MAX,
  createProgressRepo,
  createProgressService,
  validateDraft,
  type HttpClient,
  type ImprovementProgressDraft,
  type ImprovementProgressRecord,
} from './mobileImprovementProgress.js';

function makeRecord(draft: ImprovementProgressDraft, status: 'draft' | 'submitted' = 'draft'): ImprovementProgressRecord {
  return {
    ...draft,
    id: `rec-${draft.improvementId}`,
    updatedAt: '2024-01-01T00:00:00.000Z',
    status,
  };
}

function makeHttp(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async () => makeRecord({ improvementId: 'imp-1', progressText: '初始', progressPercent: 10, version: 1 })),
    post: vi.fn(async (_path: string, body: unknown) =>
      makeRecord(body as ImprovementProgressDraft, 'submitted'),
    ),
    put: vi.fn(async (_path: string, body: unknown) => makeRecord(body as ImprovementProgressDraft)),
    ...overrides,
  } as unknown as HttpClient;
}

const validDraft = {
  improvementId: 'imp-1',
  progressText: '已完成设备巡检',
  progressPercent: 60,
  version: 2,
};

describe('validateDraft', () => {
  it('正常路径：合法草稿通过校验并做 trim', () => {
    const result = validateDraft({ ...validDraft, progressText: '  已完成设备巡检  ' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.progressText).toBe('已完成设备巡检');
      expect(result.data.progressPercent).toBe(60);
    }
  });

  it('参数非法：空文本 / 越界百分比 / 负版本号均被拒绝', () => {
    expect(validateDraft({ ...validDraft, progressText: '   ' }).ok).toBe(false);
    expect(validateDraft({ ...validDraft, progressPercent: 101 }).ok).toBe(false);
    expect(validateDraft({ ...validDraft, version: -1 }).ok).toBe(false);
    expect(validateDraft(null).ok).toBe(false);
    expect(validateDraft({ ...validDraft, progressText: 'x'.repeat(PROGRESS_TEXT_MAX + 1) }).ok).toBe(false);
  });

  it('重复提交：相同草稿重复校验结果一致（幂等）', () => {
    const first = validateDraft(validDraft);
    const second = validateDraft(validDraft);
    expect(first).toEqual(second);
  });
});

describe('createProgressService', () => {
  it('正常路径：保存草稿调用 PUT 并返回记录', async () => {
    const http = makeHttp();
    const service = createProgressService(createProgressRepo(http));
    const result = await service.save(validDraft);
    expect(result.ok).toBe(true);
    expect(http.put).toHaveBeenCalledWith(`${API_BASE}/imp-1`, expect.objectContaining({ progressText: '已完成设备巡检' }));
    if (result.ok) {
      expect(result.data.status).toBe('draft');
    }
  });

  it('参数非法：不发起请求直接返回 INVALID_ARGUMENT', async () => {
    const http = makeHttp();
    const service = createProgressService(createProgressRepo(http));
    const result = await service.save({ ...validDraft, progressPercent: -5 });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('INVALID_ARGUMENT');
    }
    expect(http.put).not.toHaveBeenCalled();
  });

  it('重复提交：提交两次均成功且每次调用 POST（幂等语义由 version 保证）', async () => {
    const http = makeHttp();
    const service = createProgressService(createProgressRepo(http));
    const first = await service.submit(validDraft);
    const second = await service.submit(validDraft);
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(http.post).toHaveBeenCalledTimes(2);
    if (first.ok && second.ok) {
      expect(first.data.status).toBe('submitted');
      expect(second.data.status).toBe('submitted');
    }
  });

  it('冲突：repo 抛 CONFLICT 时映射为冲突错误', async () => {
    const http = makeHttp({
      put: vi.fn(async () => {
        throw { code: 'CONFLICT', message: 'version mismatch' };
      }),
    });
    const service = createProgressService(createProgressRepo(http));
    const result = await service.save(validDraft);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('CONFLICT');
    }
  });
});

describe('createProgressRepo', () => {
  it('正常路径：fetchDraft 使用 GET 且路径编码正确', async () => {
    const http = makeHttp();
    const repo = createProgressRepo(http);
    const record = await repo.fetchDraft('imp 1');
    expect(http.get).toHaveBeenCalledWith(`${API_BASE}/imp%201`);
    expect(record.improvementId).toBe('imp-1');
  });

  it('参数非法：service.load 对空 id 返回 INVALID_ARGUMENT 且不请求', async () => {
    const http = makeHttp();
    const service = createProgressService(createProgressRepo(http));
    const result = await service.load('  ');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('INVALID_ARGUMENT');
    }
    expect(http.get).not.toHaveBeenCalled();
  });

  it('重复提交：submitDraft 重复调用路径一致（幂等）', async () => {
    const http = makeHttp();
    const repo = createProgressRepo(http);
    await repo.submitDraft(validDraft);
    await repo.submitDraft(validDraft);
    expect(http.post).toHaveBeenNthCalledWith(1, `${API_BASE}/imp-1/submit`, validDraft);
    expect(http.post).toHaveBeenNthCalledWith(2, `${API_BASE}/imp-1/submit`, validDraft);
  });
});
