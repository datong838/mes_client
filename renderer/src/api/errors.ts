/**
 * 统一错误码与错误类型定义（TNET / desktop 域）。
 *
 * 设计要点：
 * - 所有网络/业务错误都归一为 ApiError，携带稳定的 code 便于上层分支处理。
 * - 401 触发登出、403 触发统一提示，由 client.ts 负责编排。
 */

export type ApiErrorCode =
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'PARSE_ERROR'
  | 'UNKNOWN';

export interface ApiErrorInit {
  code: ApiErrorCode;
  message: string;
  status?: number;
  /** 服务端返回的业务错误码（若有） */
  bizCode?: string;
  /** 原始响应体或异常，便于排查 */
  details?: unknown;
  /** 是否可重试（幂等请求可据此自动重试） */
  retryable?: boolean;
}

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number | undefined;
  readonly bizCode: string | undefined;
  readonly details: unknown;
  readonly retryable: boolean;

  constructor(init: ApiErrorInit) {
    super(init.message);
    this.name = 'ApiError';
    this.code = init.code;
    this.status = init.status;
    this.bizCode = init.bizCode;
    this.details = init.details;
    this.retryable = init.retryable ?? false;
    // 保证 instanceof 在编译到 ES5 目标时仍可用
    Object.setPrototypeOf(this, ApiError.prototype);
  }

  toJSON(): Record<string, unknown> {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      status: this.status,
      bizCode: this.bizCode,
      retryable: this.retryable,
    };
  }
}

/** 将 HTTP 状态码映射为稳定错误码。 */
export function codeFromStatus(status: number): ApiErrorCode {
  if (status === 400 || status === 422) return 'BAD_REQUEST';
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'CONFLICT';
  if (status === 429) return 'RATE_LIMITED';
  if (status >= 500) return 'SERVER_ERROR';
  return 'UNKNOWN';
}

/** 403 统一提示文案（供 UI 直接展示）。 */
export const FORBIDDEN_MESSAGE = '没有权限执行该操作，请联系管理员。';

/** 401 统一提示文案。 */
export const UNAUTHORIZED_MESSAGE = '登录已过期，请重新登录。';

/** 判断是否为 ApiError。 */
export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError;
}

/** 从任意异常中提取可展示的消息。 */
export function toErrorMessage(value: unknown): string {
  if (isApiError(value)) return value.message;
  if (value instanceof Error) return value.message;
  if (typeof value === 'string') return value;
  return '未知错误';
}
