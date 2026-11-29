import { describe, expect, it, vi } from 'vitest';
import {
  REPAIR_DRAFT_ENDPOINT,
  buildPayload,
  buildRequestId,
  submitRepairDraft,
  validateDraft,
  type HttpClient,
  type RepairDraftInput,
  type RepairDraftRecord,
} from './mobileRepairDraft.js';

const VALID: RepairDraftInput = {
  deviceNo: 'DEV-001',
  faultDesc: '主轴异响',
  repairAction: '更换轴承',
  repairer: '张三',
  repairTime: '2024-05-01T08:00:00.000Z',
};

function makeRecord(input: RepairDraftInput): RepairDraftRecord {
  return {
    ...input,
    id: 'REC-1',
    requestId: buildRequestId(input),
    status: 'submitted',
    createdAt: '2024-05-01T08:01:00.000Z',
  };
}

function makeClient(handler: (path: string, body: unknown) => unknown): HttpClient {
  return {
    post: vi.fn(async (path: string, body: unknown) => handler(path, body)) as HttpClient['post'],
    get: vi.fn(async () => ({})) as HttpClient['get'],
  };
}

describe('validateDraft', () => {
  it('正常路径：合法输入通过校验并去除首尾空格', () => {
    const res = validateDraft({ ...VALID, deviceNo: '  DEV-001  ' });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.deviceNo).toBe('DEV-001');
      expect(res.data.repairer).toBe('张三');
    }
  });

  it('参数非法：设备编号为空返回 INVALID_PARAM', () => {
    const res = validateDraft({ ...VALID, deviceNo: '   ' });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('INVALID_PARAM');
    }
  });

  it('参数非法：维修时间格式错误返回 INVALID_PARAM', () => {
    const res = validateDraft({ ...VALID, repairTime: 'not-a-date' });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('INVALID_PARAM');
      expect(res.error.message).toContain('维修时间');
    }
  });
});

describe('buildPayload / buildRequestId', () => {
  it('正常路径：幂等键稳定且 payload 携带 requestId', () => {
    const a = buildRequestId(VALID);
    const b = buildRequestId({ ...VALID });
    expect(a).toBe(b);
    expect(buildPayload(VALID).requestId).toBe(a);
  });

  it('参数非法：不同内容生成不同幂等键', () => {
    expect(buildRequestId(VALID)).not.toBe(buildRequestId({ ...VALID, faultDesc: '其他故障' }));
  });

  it('重复提交：同一内容重复构建 payload 结果一致', () => {
    expect(buildPayload(VALID)).toEqual(buildPayload({ ...VALID }));
  });
});

describe('submitRepairDraft', () => {
  it('正常路径：调用真 API 端点并返回记录', async () => {
    const client = makeClient((path, body) => {
      expect(path).toBe(REPAIR_DRAFT_ENDPOINT);
      expect((body as { requestId: string }).requestId).toBe(buildRequestId(VALID));
      return { code: 'OK', data: makeRecord(VALID) };
    });

    const res = await submitRepairDraft(client, VALID);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.id).toBe('REC-1');
      expect(res.data.status).toBe('submitted');
    }
    expect(client.post).toHaveBeenCalledTimes(1);
  });

  it('参数非法：不发起请求直接返回 INVALID_PARAM', async () => {
    const client = makeClient(() => ({ code: 'OK' }));
    const res = await submitRepairDraft(client, { ...VALID, repairer: '' });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('INVALID_PARAM');
    }
    expect(client.post).not.toHaveBeenCalled();
  });

  it('重复提交：服务端返回 DUPLICATE_SUBMIT 时透传错误码', async () => {
    const client = makeClient(() => ({ code: 'DUPLICATE_SUBMIT', message: '记录已存在' }));
    const res = await submitRepairDraft(client, VALID);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('DUPLICATE_SUBMIT');
      expect(res.error.message).toBe('记录已存在');
    }
  });

  it('网络异常：客户端抛错时返回 NETWORK_ERROR', async () => {
    const client: HttpClient = {
      post: vi.fn(async () => {
        throw new Error('socket hang up');
      }) as HttpClient['post'],
      get: vi.fn(async () => ({})) as HttpClient['get'],
    };
    const res = await submitRepairDraft(client, VALID);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('NETWORK_ERROR');
    }
  });
});
