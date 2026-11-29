/**
 * Q2-confirm 校验与幂等辅助模块（域 desktop / 模块 I-CONFIRM）
 *
 * 职责：
 *  - 对「待确认卡」的确认/拒绝入参做严格校验（输入校验 + 错误码）
 *  - 提供幂等键生成与重复提交判定
 *  - 提供 TIMCustomElem 不可渲染时的纯文本摘要降级
 *
 * 本文件不依赖 React，可被 vitest 直接单测。
 */

export type ConfirmAction = 'confirm' | 'reject';

export type ConfirmErrorCode =
  | 'E_INVALID_PAYLOAD'
  | 'E_INVALID_ACTION'
  | 'E_INVALID_PLAN_ID'
  | 'E_INVALID_OPERATOR'
  | 'E_INVALID_COMMENT'
  | 'E_DUPLICATE_SUBMIT';

export interface ConfirmRequest {
  /** 计划卡 ID，非空字符串 */
  planId: string;
  /** 确认动作 */
  action: ConfirmAction;
  /** 操作者成员 ID */
  operatorId: string;
  /** 可选备注，长度受限 */
  comment?: string;
  /** 幂等键，缺省时由 planId+action+operatorId 派生 */
  idempotencyKey?: string;
}

export interface ConfirmResult {
  ok: boolean;
  code?: ConfirmErrorCode;
  message?: string;
  /** 校验通过后的规范化请求 */
  value?: Required<Pick<ConfirmRequest, 'planId' | 'action' | 'operatorId' | 'idempotencyKey'>> &
    Pick<ConfirmRequest, 'comment'>;
}

export const MAX_COMMENT_LENGTH = 200;
export const MAX_ID_LENGTH = 128;

const ACTION_SET: ReadonlySet<string> = new Set<ConfirmAction>(['confirm', 'reject']);

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

/** 派生幂等键：同一计划 + 同一动作 + 同一操作者视为同一次提交 */
export function deriveIdempotencyKey(
  planId: string,
  action: ConfirmAction,
  operatorId: string,
): string {
  return `${planId}::${action}::${operatorId}`;
}

/**
 * 校验确认请求。返回 ok=false 时携带错误码，调用方据此渲染错误提示。
 */
export function validateConfirmRequest(input: unknown): ConfirmResult {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, code: 'E_INVALID_PAYLOAD', message: '请求体必须是对象' };
  }
  const raw = input as Record<string, unknown>;

  if (!isNonEmptyString(raw.planId)) {
    return { ok: false, code: 'E_INVALID_PLAN_ID', message: 'planId 不能为空' };
  }
  const planId = raw.planId.trim();
  if (planId.length > MAX_ID_LENGTH) {
    return { ok: false, code: 'E_INVALID_PLAN_ID', message: 'planId 超长' };
  }

  if (!isNonEmptyString(raw.action) || !ACTION_SET.has(raw.action)) {
    return { ok: false, code: 'E_INVALID_ACTION', message: 'action 只能是 confirm 或 reject' };
  }
  const action = raw.action as ConfirmAction;

  if (!isNonEmptyString(raw.operatorId)) {
    return { ok: false, code: 'E_INVALID_OPERATOR', message: 'operatorId 不能为空' };
  }
  const operatorId = raw.operatorId.trim();
  if (operatorId.length > MAX_ID_LENGTH) {
    return { ok: false, code: 'E_INVALID_OPERATOR', message: 'operatorId 超长' };
  }

  let comment: string | undefined;
  if (raw.comment !== undefined && raw.comment !== null) {
    if (typeof raw.comment !== 'string') {
      return { ok: false, code: 'E_INVALID_COMMENT', message: 'comment 必须是字符串' };
    }
    if (raw.comment.length > MAX_COMMENT_LENGTH) {
      return { ok: false, code: 'E_INVALID_COMMENT', message: 'comment 超长' };
    }
    const trimmed = raw.comment.trim();
    comment = trimmed.length > 0 ? trimmed : undefined;
  }

  let idempotencyKey: string;
  if (raw.idempotencyKey !== undefined && raw.idempotencyKey !== null) {
    if (!isNonEmptyString(raw.idempotencyKey)) {
      return { ok: false, code: 'E_INVALID_PAYLOAD', message: 'idempotencyKey 非法' };
    }
    idempotencyKey = raw.idempotencyKey.trim();
  } else {
    idempotencyKey = deriveIdempotencyKey(planId, action, operatorId);
  }

  return {
    ok: true,
    value: { planId, action, operatorId, idempotencyKey, comment },
  };
}

/**
 * 幂等存储：记录已成功提交的幂等键。
 * 重复提交返回 E_DUPLICATE_SUBMIT，且不重复执行副作用。
 */
export class IdempotencyStore {
  private readonly done = new Map<string, ConfirmResult>();

  has(key: string): boolean {
    return this.done.has(key);
  }

  /** 记录一次成功结果；若已存在则保留首次结果 */
  remember(key: string, result: ConfirmResult): void {
    if (!this.done.has(key)) {
      this.done.set(key, result);
    }
  }

  get(key: string): ConfirmResult | undefined {
    return this.done.get(key);
  }

  size(): number {
    return this.done.size;
  }
}

/**
 * 执行一次确认提交（含幂等判定）。
 * submit 为真实副作用（例如调用 IM 接口），仅在首次提交时调用一次。
 */
export async function submitConfirm(
  store: IdempotencyStore,
  input: unknown,
  submit: (req: NonNullable<ConfirmResult['value']>) => Promise<void>,
): Promise<ConfirmResult> {
  const validated = validateConfirmRequest(input);
  if (!validated.ok || !validated.value) {
    return validated;
  }
  const req = validated.value;

  if (store.has(req.idempotencyKey)) {
    return {
      ok: false,
      code: 'E_DUPLICATE_SUBMIT',
      message: '该确认已提交，请勿重复操作',
    };
  }

  await submit(req);
  const success: ConfirmResult = { ok: true, value: req };
  store.remember(req.idempotencyKey, success);
  return success;
}

/**
 * TIMCustomElem 不可渲染时的纯文本摘要降级。
 * 只输出安全字段，不泄露正文。
 */
export function toPlainTextSummary(req: {
  planId: string;
  action: ConfirmAction;
  operatorId: string;
  comment?: string;
}): string {
  const actionText = req.action === 'confirm' ? '已确认' : '已拒绝';
  const base = `[待确认卡] 计划 ${req.planId} ${actionText}（操作者 ${req.operatorId}）`;
  return req.comment ? `${base}：${req.comment}` : base;
}
