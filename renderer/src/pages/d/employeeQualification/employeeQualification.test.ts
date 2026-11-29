import { describe, expect, it, vi } from 'vitest';
import {
  EMPLOYEE_QUALIFICATION_API,
  EmployeeQualificationError,
  fetchEmployeeQualifications,
  validateQuery,
  type ApiClient,
  type EmployeeQualificationPageResult,
} from './employeeQualification.js';

function makeClient(result: EmployeeQualificationPageResult): ApiClient & { get: ReturnType<typeof vi.fn> } {
  const get = vi.fn().mockResolvedValue(result);
  return { get } as unknown as ApiClient & { get: ReturnType<typeof vi.fn> };
}

const sampleResult: EmployeeQualificationPageResult = {
  items: [
    {
      id: 'q1',
      employeeId: 'E001',
      employeeName: '张三',
      department: '生产部',
      position: '焊工',
      qualificationName: '特种作业操作证',
      qualificationLevel: '中级',
      issuedAt: '2023-01-01',
      expiresAt: '2026-01-01',
      status: 'valid',
    },
  ],
  total: 1,
  page: 1,
  pageSize: 20,
};

/** 错误码在 error.code，message 是中文 —— 用 toThrowError(/E_XXX/) 匹配 message 必然失败。 */
function expectCode(fn: () => unknown, code: string): void {
  try {
    fn();
  } catch (err) {
    expect((err as { code?: string }).code).toBe(code);
    return;
  }
  throw new Error(`期望抛出 ${code}，但函数没有抛错`);
}

describe('employeeQualification page', () => {
  it('正常路径：按查询条件调用真实 API 并返回分页数据', async () => {
    const client = makeClient(sampleResult);
    const result = await fetchEmployeeQualifications(client, {
      keyword: ' 张三 ',
      department: '生产部',
      status: 'valid',
      page: 1,
      pageSize: 20,
    });

    expect(result.total).toBe(1);
    expect(result.items[0]?.employeeName).toBe('张三');
    expect(client.get).toHaveBeenCalledTimes(1);
    expect(client.get).toHaveBeenCalledWith(EMPLOYEE_QUALIFICATION_API, {
      page: 1,
      pageSize: 20,
      keyword: '张三',
      department: '生产部',
      status: 'valid',
    });
  });

  it('参数非法：页码/每页条数/状态非法时抛出带错误码的异常且不发起请求', async () => {
    expect(() => validateQuery({ page: 0 })).toThrowError(EmployeeQualificationError);
    expectCode(() => validateQuery({ pageSize: 0 }), 'E_INVALID_PAGE_SIZE');
    expectCode(() => validateQuery({ status: 'unknown' as never }), 'E_INVALID_STATUS');

    const client = makeClient(sampleResult);
    await expect(fetchEmployeeQualifications(client, { page: -1 })).rejects.toMatchObject({
      code: 'E_INVALID_PAGE',
    });
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：相同查询多次调用产生相同请求参数与结果', async () => {
    const client = makeClient(sampleResult);
    const query = { keyword: '张三', status: 'valid' as const, page: 1, pageSize: 20 };

    const first = await fetchEmployeeQualifications(client, query);
    const second = await fetchEmployeeQualifications(client, query);

    expect(first).toEqual(second);
    expect(client.get).toHaveBeenCalledTimes(2);
    const [firstArgs, secondArgs] = client.get.mock.calls;
    expect(firstArgs).toEqual(secondArgs);
  });
});
