import { describe, it, expect, vi } from 'vitest';
import {
  validateMoldNo,
  validateSubmitAccept,
  ToolingError,
  createHttpToolingApi,
  type SubmitAcceptInput,
} from './tooling.js';

function baseInput(over: Partial<SubmitAcceptInput> = {}): SubmitAcceptInput {
  return {
    moldNo: 'M-1001',
    trialNo: 'T-2001',
    result: 'PASS',
    defectRate: 1.5,
    acceptedBy: '张三',
    idempotencyKey: 'idem-key-0001',
    ...over,
  };
}

describe('validateMoldNo', () => {
  it('正常路径：合法模具号通过并 trim', () => {
    expect(validateMoldNo('  M-1001  ')).toBe('M-1001');
  });

  it('参数非法：空串/小写/过短抛 INVALID_MOLD_NO', () => {
    for (const bad of ['', 'ab', 'm-1001', '中文模具']) {
      try {
        validateMoldNo(bad);
        throw new Error('should not reach');
      } catch (e) {
        expect(e).toBeInstanceOf(ToolingError);
        expect((e as ToolingError).code).toBe('INVALID_MOLD_NO');
      }
    }
  });

  it('重复提交：同一模具号多次校验结果稳定（幂等）', () => {
    const a = validateMoldNo('M-1001');
    const b = validateMoldNo('M-1001');
    expect(a).toBe(b);
  });
});

describe('validateSubmitAccept', () => {
  it('正常路径：合法输入返回规范化对象', () => {
    const out = validateSubmitAccept(baseInput({ moldNo: ' M-1001 ', trialNo: ' T-2001 ' }));
    expect(out.moldNo).toBe('M-1001');
    expect(out.trialNo).toBe('T-2001');
    expect(out.defectRate).toBe(1.5);
  });

  it('参数非法：不良率越界抛 INVALID_DEFECT_RATE', () => {
    try {
      validateSubmitAccept(baseInput({ defectRate: 120 }));
      throw new Error('should not reach');
    } catch (e) {
      expect((e as ToolingError).code).toBe('INVALID_DEFECT_RATE');
    }
  });

  it('参数非法：缺幂等键抛 MISSING_IDEMPOTENCY_KEY', () => {
    try {
      validateSubmitAccept(baseInput({ idempotencyKey: 'x' }));
      throw new Error('should not reach');
    } catch (e) {
      expect((e as ToolingError).code).toBe('MISSING_IDEMPOTENCY_KEY');
    }
  });

  it('重复提交：相同幂等键校验结果一致（幂等）', () => {
    const a = validateSubmitAccept(baseInput());
    const b = validateSubmitAccept(baseInput());
    expect(a).toEqual(b);
  });
});

describe('createHttpToolingApi', () => {
  it('正常路径：GET 身份走真实 HTTP 并解析 JSON', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          moldNo: 'M-1001',
          moldName: '前壳模',
          customer: 'ACME',
          tonnage: 250,
          cavityCount: 4,
          status: 'ACTIVE',
          createdAt: '2024-01-01T00:00:00Z',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    const api = createHttpToolingApi('http://localhost:3000');
    const id = await api.getIdentity('M-1001');
    expect(id.moldNo).toBe('M-1001');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const calledUrl = String((fetchMock.mock.calls[0] as unknown[])[0]);
    expect(calledUrl).toContain('/api/tnet/mold/identity?moldNo=M-1001');
    vi.unstubAllGlobals();
  });

  it('参数非法：非法模具号不发请求直接抛错', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const api = createHttpToolingApi();
    await expect(api.getAccepts('bad')).rejects.toBeInstanceOf(ToolingError);
    expect(fetchMock).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('重复提交：POST 携带 Idempotency-Key 且服务端返回同一条记录', async () => {
    const record = {
      acceptId: 'A-1',
      moldNo: 'M-1001',
      trialNo: 'T-2001',
      result: 'PASS',
      defectRate: 1.5,
      acceptedBy: '张三',
      acceptedAt: '2024-01-01T00:00:00Z',
    };
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify(record), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const api = createHttpToolingApi();
    const r1 = await api.submitAccept(baseInput());
    const r2 = await api.submitAccept(baseInput());
    expect(r1.acceptId).toBe(r2.acceptId);
    const init = (fetchMock.mock.calls[0] as unknown[])[1] as RequestInit;
    expect((init.headers as Record<string, string>)['Idempotency-Key']).toBe('idem-key-0001');
    expect(init.method).toBe('POST');
    vi.unstubAllGlobals();
  });
});
