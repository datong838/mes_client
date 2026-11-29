import { describe, expect, it, vi } from 'vitest';
import {
  ImprovementVerifyError,
  createHttpImprovementVerifyApi,
  validateVerifyInput,
  type ImprovementVerifyApi,
  type ImprovementVerifyItem,
} from './improvementVerify.js';

function makeItem(overrides: Partial<ImprovementVerifyItem> = {}): ImprovementVerifyItem {
  return {
    id: 'imp-1',
    title: '降低装配线返修率',
    owner: '张三',
    status: 'pending',
    submittedAt: '2024-05-01T08:00:00Z',
    verifiedAt: null,
    remark: '',
    ...overrides,
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('validateVerifyInput', () => {
  it('正常路径：合法输入返回规范化结果', () => {
    const out = validateVerifyInput(' imp-1 ', 'verified', '  已复核  ');
    expect(out).toEqual({ id: 'imp-1', decision: 'verified', remark: '已复核' });
  });

  it('参数非法：空 ID / 非法结论 / 驳回无备注', () => {
    expect(() => validateVerifyInput('', 'verified', 'ok')).toThrowError(ImprovementVerifyError);
    expect(() => validateVerifyInput('imp-1', 'approve', 'ok')).toThrowError(/verified/);
    expect(() => validateVerifyInput('imp-1', 'rejected', '   ')).toThrowError(/备注/);
  });

  it('重复提交：已通过项再次验证由服务端返回 ALREADY_VERIFIED', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ code: 'ALREADY_VERIFIED', message: '该改善项已完成验证' }, 409),
    ) as unknown as typeof fetch;
    const api = createHttpImprovementVerifyApi('http://localhost:3000/', fetchImpl);
    await expect(api.verify('imp-1', 'verified', '再次通过')).rejects.toMatchObject({
      code: 'ALREADY_VERIFIED',
    });
  });
});

describe('createHttpImprovementVerifyApi', () => {
  it('正常路径：list 与 verify 走真实 HTTP 端点', async () => {
    const item = makeItem();
    const fetchImpl = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/n/improvement-verify') && (init?.method ?? 'GET') === 'GET') {
        return jsonResponse([item]);
      }
      if (url.endsWith('/n/improvement-verify/imp-1/verify') && init?.method === 'POST') {
        return jsonResponse({ ...item, status: 'verified', remark: '已复核' });
      }
      return jsonResponse({ code: 'NOT_FOUND', message: 'not found' }, 404);
    }) as unknown as typeof fetch;

    const api: ImprovementVerifyApi = createHttpImprovementVerifyApi('http://localhost:3000', fetchImpl);
    const list = await api.list();
    expect(list).toHaveLength(1);
    expect(list[0]?.id).toBe('imp-1');

    const updated = await api.verify('imp-1', 'verified', '已复核');
    expect(updated.status).toBe('verified');
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('参数非法：verify 在发请求前即校验失败', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse([])) as unknown as typeof fetch;
    const api = createHttpImprovementVerifyApi('http://localhost:3000', fetchImpl);
    await expect(api.verify('', 'verified', 'ok')).rejects.toMatchObject({ code: 'INVALID_ID' });
    await expect(api.verify('imp-1', 'rejected', '')).rejects.toMatchObject({ code: 'INVALID_REMARK' });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('重复提交：网络异常映射为 NETWORK_ERROR', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error('socket hang up');
    }) as unknown as typeof fetch;
    const api = createHttpImprovementVerifyApi('http://localhost:3000', fetchImpl);
    await expect(api.list()).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });
});
