import { describe, expect, it, vi } from 'vitest';
import {
  buildIdempotencyKey,
  ComplaintJourneyError,
  ComplaintJourneyService,
  ErrorCode,
  validateCreateInput,
  validateRectificationInput,
  type ApiClient,
  type ComplaintItem,
  type CreateComplaintInput,
} from './complaintJourney.js';

function makeItem(overrides: Partial<ComplaintItem> = {}): ComplaintItem {
  return {
    id: 'c-1',
    customerName: '客户A',
    title: '交付延迟',
    description: '项目交付延迟一周',
    status: 'open',
    severity: 'high',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    rectificationNote: null,
    ...overrides,
  };
}

function makeClient(overrides: Partial<Record<keyof ApiClient, unknown>> = {}): ApiClient {
  return {
    get: vi.fn(async () => ({ items: [makeItem()], total: 1, page: 1, pageSize: 20 })),
    post: vi.fn(async () => makeItem()),
    put: vi.fn(async () => makeItem({ status: 'rectifying', rectificationNote: '已安排整改' })),
    ...overrides,
  } as unknown as ApiClient;
}

const validInput: CreateComplaintInput = {
  customerName: '客户A',
  title: '交付延迟',
  description: '项目交付延迟一周',
  severity: 'high',
} as unknown as CreateComplaintInput;

describe('ComplaintJourneyService 正常路径', () => {
  it('list 返回分页数据', async () => {
    const client = makeClient();
    const service = new ComplaintJourneyService(client);
    const res = await service.list(1, 20);
    expect(res.total).toBe(1);
    expect(res.items[0]?.id).toBe('c-1');
    expect(client.get).toHaveBeenCalledWith('/tnet/complaints', { page: 1, pageSize: 20 });
  });

  it('create 调用真实 API 并返回记录', async () => {
    const client = makeClient();
    const service = new ComplaintJourneyService(client);
    const item = await service.create(validInput);
    expect(item.id).toBe('c-1');
    expect(client.post).toHaveBeenCalledWith('/tnet/complaints', {
      customerName: '客户A',
      title: '交付延迟',
      description: '项目交付延迟一周',
      severity: 'high',
    });
  });

  it('updateRectification 提交整改说明', async () => {
    const client = makeClient();
    const service = new ComplaintJourneyService(client);
    const item = await service.updateRectification({
      id: 'c-1',
      rectificationNote: '已安排整改',
      status: 'rectifying',
    });
    expect(item.status).toBe('rectifying');
    expect(client.put).toHaveBeenCalledWith('/tnet/complaints/c-1/rectification', {
      rectificationNote: '已安排整改',
      status: 'rectifying',
    });
  });
});

describe('参数非法', () => {
  it('create 客户名称为空抛 INVALID_INPUT', () => {
    expect(() => validateCreateInput({ ...validInput, customerName: '   ' })).toThrowError(
      ComplaintJourneyError,
    );
    try {
      validateCreateInput({ ...validInput, customerName: '' });
    } catch (err) {
      expect((err as ComplaintJourneyError).code).toBe(ErrorCode.INVALID_INPUT);
    }
  });

  it('create 严重程度非法抛 INVALID_INPUT', async () => {
    const client = makeClient();
    const service = new ComplaintJourneyService(client);
    await expect(
      service.create({ ...validInput, severity: 'urgent' as unknown as CreateComplaintInput['severity'] }),
    ).rejects.toMatchObject({ code: ErrorCode.INVALID_INPUT });
    expect(client.post).not.toHaveBeenCalled();
  });

  it('list 页码非法抛 INVALID_INPUT', async () => {
    const service = new ComplaintJourneyService(makeClient());
    await expect(service.list(0, 20)).rejects.toMatchObject({ code: ErrorCode.INVALID_INPUT });
  });

  it('整改说明为空抛 INVALID_INPUT', () => {
    expect(() =>
      validateRectificationInput({ id: 'c-1', rectificationNote: '  ', status: 'rectifying' }),
    ).toThrowError(ComplaintJourneyError);
  });
});

describe('重复提交（幂等）', () => {
  it('相同内容二次提交抛 DUPLICATE_SUBMIT 且只调用一次 API', async () => {
    const client = makeClient();
    const service = new ComplaintJourneyService(client);
    await service.create(validInput);
    await expect(service.create(validInput)).rejects.toMatchObject({
      code: ErrorCode.DUPLICATE_SUBMIT,
    });
    expect(client.post).toHaveBeenCalledTimes(1);
  });

  it('幂等键对相同输入稳定、对不同输入不同', () => {
    expect(buildIdempotencyKey(validInput)).toBe(buildIdempotencyKey({ ...validInput }));
    expect(buildIdempotencyKey(validInput)).not.toBe(
      buildIdempotencyKey({ ...validInput, title: '另一个问题' }),
    );
  });

  it('API 失败后允许重试（不残留幂等键）', async () => {
    const post = vi
      .fn<Parameters<ApiClient['post']>, ReturnType<ApiClient['post']>>()
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(makeItem());
    const client = makeClient({ post } as unknown as Parameters<typeof makeClient>[0]);
    const service = new ComplaintJourneyService(client);
    await expect(service.create(validInput)).rejects.toMatchObject({ code: ErrorCode.NETWORK });
    const item = await service.create(validInput);
    expect(item.id).toBe('c-1');
    expect(post).toHaveBeenCalledTimes(2);
  });
});
