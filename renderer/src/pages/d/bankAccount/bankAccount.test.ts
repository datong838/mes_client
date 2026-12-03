import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  BANK_ACCOUNT_BASE_PATH,
  createBankAccountApi,
  maskAccountNo,
  validateCreateInput,
  type BankAccount,
  type BankAccountListResult,
  type CreateBankAccountInput,
  type HttpClientLike,
} from './bankAccount.js';

function makeAccount(overrides: Partial<BankAccount> = {}): BankAccount {
  return {
    id: 'acc-1',
    accountName: '示例科技有限公司',
    accountNo: '6222021234567890',
    bankName: '中国工商银行',
    branchName: '北京中关村支行',
    payUse: 'BOTH',
    status: 'PENDING',
    verifiedAt: null,
    createdAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeHttp(handlers: {
  get?: (path: string, query?: Record<string, string | number | undefined>) => Promise<unknown>;
  post?: (path: string, body?: unknown) => Promise<unknown>;
}): HttpClientLike {
  return {
    get: vi.fn(async (path: string, query?: Record<string, string | number | undefined>) => {
      if (!handlers.get) throw new Error('unexpected get');
      return (await handlers.get(path, query)) as never;
    }) as HttpClientLike['get'],
    post: vi.fn(async (path: string, body?: unknown) => {
      if (!handlers.post) throw new Error('unexpected post');
      return (await handlers.post(path, body)) as never;
    }) as HttpClientLike['post'],
  };
}

const validInput: CreateBankAccountInput = {
  accountName: '示例科技有限公司',
  accountNo: '6222021234567890',
  bankName: '中国工商银行',
  branchName: '北京中关村支行',
  payUse: 'BOTH',
};

describe('validateCreateInput', () => {
  it('正常路径：合法输入无校验问题', () => {
    expect(validateCreateInput(validInput)).toEqual([]);
  });

  it('参数非法：账号非数字、名称过短、用途非法', () => {
    const issues = validateCreateInput({
      accountName: 'A',
      accountNo: 'abc123',
      bankName: 'B',
      branchName: 'x'.repeat(65),
      payUse: 'UNKNOWN' as never,
    });
    const fields = issues.map((i) => i.field);
    expect(fields).toContain('accountName');
    expect(fields).toContain('accountNo');
    expect(fields).toContain('bankName');
    expect(fields).toContain('branchName');
    expect(fields).toContain('payUse');
  });

  it('重复提交：相同输入重复校验结果稳定（幂等）', () => {
    const first = validateCreateInput(validInput);
    const second = validateCreateInput({ ...validInput });
    expect(first).toEqual(second);
    expect(first).toEqual([]);
  });
});

describe('createBankAccountApi', () => {
  it('正常路径：list 拼接查询参数并返回结果', async () => {
    const result: BankAccountListResult = { items: [makeAccount()], total: 1 };
    const http = makeHttp({
      get: async (path, query) => {
        // 2026-12-03：服务端只暴露集合根路径（无 /list 子路由），断言改为真实契约
        expect(path).toBe(BANK_ACCOUNT_BASE_PATH);
        expect(query).toEqual({ page: 1, pageSize: 10, keyword: '示例', payUse: 'BOTH' });
        return result;
      },
    });
    const api = createBankAccountApi(http);
    const data = await api.list({ keyword: '示例', payUse: 'BOTH', page: 1, pageSize: 10 });
    expect(data.total).toBe(1);
    expect(data.items[0]?.id).toBe('acc-1');
  });

  it('参数非法：服务端返回错误码时抛出 ApiError', async () => {
    const http = makeHttp({
      post: async () => {
        throw new ApiError('INVALID_ARGUMENT', '银行账号格式非法');
      },
    });
    const api = createBankAccountApi(http);
    await expect(api.create({ ...validInput, accountNo: 'bad' })).rejects.toMatchObject({
      code: 'INVALID_ARGUMENT',
    });
  });

  it('重复提交：同一账户重复创建时透传服务端幂等错误码', async () => {
    let calls = 0;
    const http = makeHttp({
      post: async (path, body) => {
        calls += 1;
        expect(path).toBe(`${BANK_ACCOUNT_BASE_PATH}/create`);
        expect(body).toEqual(validInput);
        if (calls > 1) {
          throw new ApiError('DUPLICATE_ACCOUNT', '该银行账户已存在');
        }
        return makeAccount();
      },
    });
    const api = createBankAccountApi(http);
    const created = await api.create(validInput);
    expect(created.id).toBe('acc-1');
    await expect(api.create(validInput)).rejects.toMatchObject({ code: 'DUPLICATE_ACCOUNT' });
    expect(calls).toBe(2);
  });

  it('正常路径：activateVerified 调用激活接口', async () => {
    const http = makeHttp({
      post: async (path, body) => {
        expect(path).toBe(`${BANK_ACCOUNT_BASE_PATH}/activate-verified`);
        expect(body).toEqual({ id: 'acc-1' });
        return makeAccount({ status: 'VERIFIED', verifiedAt: '2024-02-01T00:00:00.000Z' });
      },
    });
    const api = createBankAccountApi(http);
    const account = await api.activateVerified('acc-1');
    expect(account.status).toBe('VERIFIED');
  });
});

describe('maskAccountNo', () => {
  it('正常路径：长账号脱敏', () => {
    expect(maskAccountNo('6222021234567890')).toBe('6222****7890');
  });

  it('参数非法：短账号原样返回', () => {
    expect(maskAccountNo('12345678')).toBe('12345678');
  });

  it('重复提交：脱敏结果幂等', () => {
    const once = maskAccountNo('6222021234567890');
    const twice = maskAccountNo('6222021234567890');
    expect(once).toBe(twice);
  });
});
