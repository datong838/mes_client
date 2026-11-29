import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  MAX_ATTACHMENT_BYTES,
  buildIdempotencyKey,
  createDesignAttachmentsService,
  formatBytes,
  validateUploadInput,
  type AttachmentListResult,
  type DesignAttachment,
  type HttpClient,
  type UploadAttachmentInput,
} from './designAttachments.js';

function makeInput(overrides: Partial<UploadAttachmentInput> = {}): UploadAttachmentInput {
  return {
    designId: 'design-001',
    fileName: 'layout.png',
    mimeType: 'image/png',
    sizeBytes: 1024,
    contentBase64: 'aGVsbG8=',
    idempotencyKey: 'design-001::layout.png::1024',
    ...overrides,
  };
}

function makeAttachment(overrides: Partial<DesignAttachment> = {}): DesignAttachment {
  return {
    id: 'att-1',
    designId: 'design-001',
    fileName: 'layout.png',
    mimeType: 'image/png',
    sizeBytes: 1024,
    uploadedBy: 'alice',
    uploadedAt: '2024-05-01T10:00:00Z',
    url: 'https://cdn.example.com/att-1',
    ...overrides,
  };
}

function makeHttp(overrides: Partial<HttpClient> = {}): HttpClient {
  return {
    get: vi.fn(async () => ({ items: [], total: 0 })),
    post: vi.fn(async () => makeAttachment()),
    delete: vi.fn(async () => ({ ok: true })),
    ...overrides,
  } as unknown as HttpClient;
}

describe('validateUploadInput', () => {
  it('正常路径：合法输入无校验问题', () => {
    expect(validateUploadInput(makeInput())).toEqual([]);
  });

  it('参数非法：缺少 designId / 文件名为空 / 大小非法', () => {
    const issues = validateUploadInput(
      makeInput({ designId: '  ', fileName: '', sizeBytes: 0 }),
    );
    const codes = issues.map((i) => i.code);
    expect(codes).toContain('ERR_DESIGN_ID_REQUIRED');
    expect(codes).toContain('ERR_FILE_NAME_REQUIRED');
    expect(codes).toContain('ERR_SIZE_INVALID');
  });

  it('参数非法：超过大小上限与缺少幂等键', () => {
    const issues = validateUploadInput(
      makeInput({ sizeBytes: MAX_ATTACHMENT_BYTES + 1, idempotencyKey: '' }),
    );
    const codes = issues.map((i) => i.code);
    expect(codes).toContain('ERR_SIZE_TOO_LARGE');
    expect(codes).toContain('ERR_IDEMPOTENCY_KEY_REQUIRED');
  });
});

describe('createDesignAttachmentsService.list', () => {
  it('正常路径：返回附件列表', async () => {
    const result: AttachmentListResult = { items: [makeAttachment()], total: 1 } as unknown as AttachmentListResult;
    const http = makeHttp({ get: vi.fn(async () => result) } as unknown as Parameters<typeof makeHttp>[0]);
    const service = createDesignAttachmentsService(http);

    const actual = await service.list('design-001');
    expect(actual.total).toBe(1);
    expect(actual.items[0].id).toBe('att-1');
    expect(http.get).toHaveBeenCalledWith('/tnet/page/design-attachments', {
      designId: 'design-001',
    });
  });

  it('参数非法：designId 为空时抛 ApiError', async () => {
    const http = makeHttp();
    const service = createDesignAttachmentsService(http);

    await expect(service.list('')).rejects.toBeInstanceOf(ApiError);
    await expect(service.list('')).rejects.toMatchObject({ code: 'ERR_DESIGN_ID_REQUIRED' });
    expect(http.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同请求重复调用返回一致结果', async () => {
    const result: AttachmentListResult = { items: [makeAttachment()], total: 1 } as unknown as AttachmentListResult;
    const http = makeHttp({ get: vi.fn(async () => result) } as unknown as Parameters<typeof makeHttp>[0]);
    const service = createDesignAttachmentsService(http);

    const first = await service.list('design-001');
    const second = await service.list('design-001');
    expect(second).toEqual(first);
    expect(http.get).toHaveBeenCalledTimes(2);
  });
});

describe('createDesignAttachmentsService.upload', () => {
  it('正常路径：上传返回创建的附件', async () => {
    const created = makeAttachment({ id: 'att-9' });
    const http = makeHttp({ post: vi.fn(async () => created) } as unknown as Parameters<typeof makeHttp>[0]);
    const service = createDesignAttachmentsService(http);

    const actual = await service.upload(makeInput());
    expect(actual.id).toBe('att-9');
    expect(http.post).toHaveBeenCalledWith('/tnet/page/design-attachments', {
      designId: 'design-001',
      fileName: 'layout.png',
      mimeType: 'image/png',
      sizeBytes: 1024,
      contentBase64: 'aGVsbG8=',
      idempotencyKey: 'design-001::layout.png::1024',
    });
  });

  it('参数非法：校验失败时不发起请求', async () => {
    const http = makeHttp();
    const service = createDesignAttachmentsService(http);

    await expect(service.upload(makeInput({ fileName: '' }))).rejects.toMatchObject({
      code: 'ERR_FILE_NAME_REQUIRED',
    });
    expect(http.post).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同幂等键重复上传返回同一附件', async () => {
    const created = makeAttachment({ id: 'att-dup' });
    const post = vi.fn(async () => created);
    const http = makeHttp({ post } as unknown as Parameters<typeof makeHttp>[0]);
    const service = createDesignAttachmentsService(http);

    const input = makeInput();
    const first = await service.upload(input);
    const second = await service.upload(input);

    expect(second.id).toBe(first.id);
    expect(post).toHaveBeenCalledTimes(2);
    const firstCall = post.mock.calls[0] as unknown as [string, Record<string, unknown>];
    const secondCall = post.mock.calls[1] as unknown as [string, Record<string, unknown>];
    expect(firstCall[1].idempotencyKey).toBe(secondCall[1].idempotencyKey);
  });
});

describe('createDesignAttachmentsService.remove', () => {
  it('正常路径：删除附件调用 delete', async () => {
    const http = makeHttp();
    const service = createDesignAttachmentsService(http);

    await service.remove('design-001', 'att-1');
    expect(http.delete).toHaveBeenCalledWith('/tnet/page/design-attachments', {
      designId: 'design-001',
      attachmentId: 'att-1',
    });
  });

  it('参数非法：attachmentId 为空抛 ApiError', async () => {
    const http = makeHttp();
    const service = createDesignAttachmentsService(http);

    await expect(service.remove('design-001', '')).rejects.toMatchObject({
      code: 'ERR_ATTACHMENT_ID_REQUIRED',
    });
    expect(http.delete).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：重复删除同一附件不抛错', async () => {
    const http = makeHttp();
    const service = createDesignAttachmentsService(http);

    await service.remove('design-001', 'att-1');
    await expect(service.remove('design-001', 'att-1')).resolves.toBeUndefined();
    expect(http.delete).toHaveBeenCalledTimes(2);
  });
});

describe('工具函数', () => {
  it('formatBytes 正常路径', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(formatBytes(3 * 1024 * 1024)).toBe('3.0 MB');
  });

  it('formatBytes 参数非法返回占位', () => {
    expect(formatBytes(-1)).toBe('-');
    expect(formatBytes(Number.NaN)).toBe('-');
  });

  it('buildIdempotencyKey 对相同输入稳定（幂等）', () => {
    const a = buildIdempotencyKey('design-001', 'layout.png', 1024);
    const b = buildIdempotencyKey('design-001', 'layout.png', 1024);
    expect(a).toBe(b);
    expect(a).toBe('design-001::layout.png::1024');
  });
});
