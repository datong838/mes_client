import { describe, expect, it } from 'vitest';
import {
  ApiError,
  FORBIDDEN_MESSAGE,
  codeFromStatus,
  isApiError,
  toErrorMessage,
} from './errors.js';

describe('errors', () => {
  it('正常路径：状态码映射为稳定错误码', () => {
    expect(codeFromStatus(400)).toBe('BAD_REQUEST');
    expect(codeFromStatus(401)).toBe('UNAUTHORIZED');
    expect(codeFromStatus(403)).toBe('FORBIDDEN');
    expect(codeFromStatus(404)).toBe('NOT_FOUND');
    expect(codeFromStatus(409)).toBe('CONFLICT');
    expect(codeFromStatus(429)).toBe('RATE_LIMITED');
    expect(codeFromStatus(503)).toBe('SERVER_ERROR');
    expect(codeFromStatus(418)).toBe('UNKNOWN');
  });

  it('参数非法：ApiError 保留字段且可序列化', () => {
    const error = new ApiError({
      code: 'BAD_REQUEST',
      message: '缺少参数',
      status: 400,
      bizCode: 'E_PARAM',
    });
    expect(error).toBeInstanceOf(ApiError);
    expect(error.retryable).toBe(false);
    expect(error.toJSON()).toMatchObject({ code: 'BAD_REQUEST', bizCode: 'E_PARAM' });
  });

  it('重复提交（幂等）：同一错误对象可被多次判定与提取消息', () => {
    const error = new ApiError({ code: 'FORBIDDEN', message: FORBIDDEN_MESSAGE, status: 403 });
    expect(isApiError(error)).toBe(true);
    expect(isApiError(error)).toBe(true);
    expect(toErrorMessage(error)).toBe(FORBIDDEN_MESSAGE);
    expect(toErrorMessage(new Error('boom'))).toBe('boom');
    expect(toErrorMessage(42)).toBe('未知错误');
  });
});
