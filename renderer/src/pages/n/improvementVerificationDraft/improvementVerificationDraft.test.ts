import { describe, expect, it, vi } from 'vitest';
import {
  ERROR_CODES,
  createHttpVerificationDraftApi,
  validateDraftForm,
  type VerificationDraftFormValues,
  type VerificationDraftItem,
} from './improvementVerificationDraft.js';

const validForm: VerificationDraftFormValues = {
  measureCode: 'IMP-001',
  measureTitle: '优化来料检验流程',
  owner: '张三',
  dueDate: '2025-06-30',
  verificationNote: '抽样 30 批次，全部合格，验证通过。',
};

function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

describe('validateDraftForm', () => {
  it('接受合法表单', () => {
    expect(validateDraftForm(validForm)).toEqual([]);
  });

  it('拒绝非法参数并返回对应错误码', () => {
    const issues = validateDraftForm({
      measureCode: 'bad',
      measureTitle: '',
      owner: '',
      dueDate: '2025/06/30',
      verificationNote: 'x',
    });
    const codes = issues.map((i) => i.code);
    expect(codes).toContain(ERROR_CODES.INVALID_MEASURE_CODE);
    expect(codes).toContain(ERROR_CODES.INVALID_MEASURE_TITLE);
    expect(codes).toContain(ERROR_CODES.INVALID_OWNER);
    expect(codes).toContain(ERROR_CODES.INVALID_DUE_DATE);
    expect(codes).toContain(ERROR_CODES.INVALID_NOTE);
  });

  it('重复提交相同表单时校验结果稳定（幂等校验）', () => {
    const first = validateDraftForm(validForm);
    const second = validateDraftForm({ ...validForm });
    expect(first).toEqual(second);
    expect(first).toEqual([]);
  });
});

describe('createHttpVerificationDraftApi', () => {
  it('正常路径：创建草稿并返回服务端数据', async () => {
    const created: VerificationDraftItem = {
      id: 'd1',
      measureCode: validForm.measureCode,
      measureTitle: validForm.measureTitle,
      owner: validForm.owner,
      dueDate: validForm.dueDate,
      status: 'draft',
      verificationNote: validForm.verificationNote,
    };
    const fetchMock = vi.fn(async () => jsonResponse(201, { item: created }));
    const api = createHttpVerificationDraftApi('http://localhost:3000/', fetchMock as unknown as typeof fetch);

    const result = await api.create(validForm);

    expect(result).toEqual({ ok: true, data: created });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('http://localhost:3000/tnet/improvement-verification-drafts');
    expect(init.method).toBe('POST');
  });

  it('参数非法：不发请求并返回校验错误码', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(201, {}));
    const api = createHttpVerificationDraftApi('http://localhost:3000', fetchMock as unknown as typeof fetch);

    const result = await api.create({ ...validForm, measureCode: 'nope' });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe(ERROR_CODES.INVALID_MEASURE_CODE);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('重复提交：服务端 409 映射为重复提交错误码', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(409, { message: 'duplicate' }));
    const api = createHttpVerificationDraftApi('http://localhost:3000', fetchMock as unknown as typeof fetch);

    const result = await api.create(validForm);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe(ERROR_CODES.DUPLICATE_SUBMISSION);
    }
  });

  it('列表接口正常返回 items', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(200, { items: [] }));
    const api = createHttpVerificationDraftApi('http://localhost:3000', fetchMock as unknown as typeof fetch);

    const result = await api.list();

    expect(result).toEqual({ ok: true, data: [] });
  });
});
