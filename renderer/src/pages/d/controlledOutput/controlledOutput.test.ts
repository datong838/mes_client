import { describe, it, expect, vi } from 'vitest';
import {
  createControlledOutputRepo,
  createControlledOutputService,
  validateCreateRequest,
  ControlledOutputError,
  ErrorCode,
  type ApiClient,
  type ReportTemplate,
  type ControlledOutputRecord,
} from './controlledOutput.js';

const template: ReportTemplate = {
  id: 'tpl-1',
  name: '月度销售报表',
  version: '1.0.0',
  format: 'pdf',
  controlled: true,
  updatedAt: '2024-01-01T00:00:00Z',
};

const outputRecord: ControlledOutputRecord = {
  id: 'out-1',
  templateId: 'tpl-1',
  templateName: '月度销售报表',
  format: 'pdf',
  status: 'pending',
  requestedBy: 'alice',
  requestedAt: '2024-01-02T00:00:00Z',
  idempotencyKey: 'key-1',
};

function makeApi(overrides: Partial<ApiClient> = {}): ApiClient {
  return {
    get: vi.fn(async (path: string) => {
      if (path === '/api/tnet/report-templates') {
        return { items: [template] };
      }
      if (path === '/api/tnet/controlled-outputs') {
        return { items: [outputRecord] };
      }
      throw new Error(`unexpected GET ${path}`);
    }),
    post: vi.fn(async () => outputRecord),
    ...overrides,
  } as ApiClient;
}

describe('validateCreateRequest', () => {
  it('正常路径: 合法请求通过校验并 trim', () => {
    const req = validateCreateRequest({
      templateId: ' tpl-1 ',
      format: 'pdf',
      requestedBy: ' alice ',
      idempotencyKey: ' key-1 ',
    });
    expect(req).toEqual({
      templateId: 'tpl-1',
      format: 'pdf',
      requestedBy: 'alice',
      idempotencyKey: 'key-1',
    });
  });

  it('参数非法: 空 templateId 抛 INVALID_TEMPLATE_ID', () => {
    expect(() => validateCreateRequest({ templateId: '', format: 'pdf', requestedBy: 'a', idempotencyKey: 'k' }))
      .toThrowError(ControlledOutputError);
    try {
      validateCreateRequest({ templateId: '', format: 'pdf', requestedBy: 'a', idempotencyKey: 'k' });
    } catch (e) {
      expect((e as ControlledOutputError).code).toBe(ErrorCode.INVALID_TEMPLATE_ID);
    }
  });

  it('参数非法: 非法 format 抛 INVALID_FORMAT', () => {
    try {
      validateCreateRequest({ templateId: 'tpl-1', format: 'docx', requestedBy: 'a', idempotencyKey: 'k' });
      throw new Error('should not reach');
    } catch (e) {
      expect((e as ControlledOutputError).code).toBe(ErrorCode.INVALID_FORMAT);
    }
  });

  it('重复提交: 缺少 idempotencyKey 抛 INVALID_IDEMPOTENCY_KEY', () => {
    try {
      validateCreateRequest({ templateId: 'tpl-1', format: 'pdf', requestedBy: 'a', idempotencyKey: '' });
      throw new Error('should not reach');
    } catch (e) {
      expect((e as ControlledOutputError).code).toBe(ErrorCode.INVALID_IDEMPOTENCY_KEY);
    }
  });
});

describe('ControlledOutputService', () => {
  it('正常路径: loadDashboard 返回模板与输出', async () => {
    const api = makeApi();
    const service = createControlledOutputService(createControlledOutputRepo(api));
    const data = await service.loadDashboard();
    expect(data.templates).toHaveLength(1);
    expect(data.outputs).toHaveLength(1);
    expect(data.templates[0].id).toBe('tpl-1');
  });

  it('正常路径: submitOutput 校验后调用 repo 创建', async () => {
    const api = makeApi();
    const service = createControlledOutputService(createControlledOutputRepo(api));
    const rec = await service.submitOutput({
      templateId: 'tpl-1',
      format: 'pdf',
      requestedBy: 'alice',
      idempotencyKey: 'key-1',
    });
    expect(rec.id).toBe('out-1');
    expect(api.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法: 模板不存在抛 TEMPLATE_NOT_FOUND', async () => {
    const api = makeApi();
    const service = createControlledOutputService(createControlledOutputRepo(api));
    await expect(
      service.submitOutput({ templateId: 'nope', format: 'pdf', requestedBy: 'a', idempotencyKey: 'k' }),
    ).rejects.toMatchObject({ code: ErrorCode.TEMPLATE_NOT_FOUND });
  });

  it('重复提交: 上游 409 映射为 DUPLICATE_REQUEST', async () => {
    const api = makeApi({
      post: vi.fn(async () => {
        const err = new Error('conflict') as Error & { status?: number };
        err.status = 409;
        throw err;
      }),
    });
    const service = createControlledOutputService(createControlledOutputRepo(api));
    await expect(
      service.submitOutput({ templateId: 'tpl-1', format: 'pdf', requestedBy: 'a', idempotencyKey: 'k' }),
    ).rejects.toMatchObject({ code: ErrorCode.DUPLICATE_REQUEST });
  });
});

describe('ControlledOutputRepo', () => {
  it('正常路径: listTemplates 解析 items', async () => {
    const repo = createControlledOutputRepo(makeApi());
    const items = await repo.listTemplates();
    expect(items).toHaveLength(1);
    expect(items[0].name).toBe('月度销售报表');
  });

  it('参数非法: 上游失败抛 UPSTREAM_FAILURE', async () => {
    const api = makeApi({
      get: vi.fn(async () => {
        throw new Error('network down');
      }),
    });
    const repo = createControlledOutputRepo(api);
    await expect(repo.listOutputs()).rejects.toMatchObject({ code: ErrorCode.UPSTREAM_FAILURE });
  });

  it('重复提交: createOutput 透传幂等键', async () => {
    const post = vi.fn(async () => outputRecord);
    const repo = createControlledOutputRepo(makeApi({ post } as unknown as Parameters<typeof makeApi>[0]));
    const rec = await repo.createOutput({
      templateId: 'tpl-1',
      format: 'pdf',
      requestedBy: 'alice',
      idempotencyKey: 'key-1',
    });
    expect(rec.idempotencyKey).toBe('key-1');
    expect(post).toHaveBeenCalledWith('/api/tnet/controlled-outputs', expect.objectContaining({ idempotencyKey: 'key-1' }));
  });
});
