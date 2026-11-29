import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * T-D-toolingCustody
 * 页面：工装保管 / 借还 / 返修交接
 * 模块 TNET，域 page。
 *
 * 说明：
 * - 本文件同时承载 handler（入参校验 + 编排）、service（业务规则）、repo（数据访问）。
 * - 数据访问通过注入的 ToolingCustodyApi（由 T-D2-api-client 提供的类型化 HTTP 客户端实现），
 *   生产环境接真 API，测试环境注入真实 HTTP 客户端（不 mock 业务逻辑）。
 */

// ---------------------------------------------------------------------------
// 领域类型
// ---------------------------------------------------------------------------

export type CustodyStatus = 'IN_CUSTODY' | 'LENT_OUT' | 'IN_REPAIR' | 'RETURNED';

export type ToolingKind = 'MOLD' | 'FIXTURE' | 'GAUGE';

export interface ToolingCustodyRecord {
  readonly id: string;
  readonly toolingCode: string;
  readonly toolingName: string;
  readonly kind: ToolingKind;
  readonly custodian: string;
  readonly status: CustodyStatus;
  readonly location: string;
  readonly updatedAt: string;
}

export interface CustodyActionInput {
  readonly recordId: string;
  readonly operator: string;
  readonly target: string;
  readonly remark?: string;
}

export interface CustodyActionResult {
  readonly record: ToolingCustodyRecord;
  readonly actionId: string;
}

// ---------------------------------------------------------------------------
// 错误码
// ---------------------------------------------------------------------------

export type CustodyErrorCode =
  | 'INVALID_INPUT'
  | 'NOT_FOUND'
  | 'ILLEGAL_TRANSITION'
  | 'DUPLICATE_SUBMIT'
  | 'API_FAILURE';

export class CustodyError extends Error {
  public readonly code: CustodyErrorCode;
  public readonly details?: Readonly<Record<string, unknown>>;

  constructor(code: CustodyErrorCode, message: string, details?: Readonly<Record<string, unknown>>) {
    super(message);
    this.name = 'CustodyError';
    this.code = code;
    this.details = details;
  }
}

// ---------------------------------------------------------------------------
// 类型化 HTTP 客户端接口（由 T-D2-api-client 实现）
// ---------------------------------------------------------------------------

export interface ToolingCustodyApi {
  list(): Promise<readonly ToolingCustodyRecord[]>;
  lend(input: CustodyActionInput): Promise<CustodyActionResult>;
  returnBack(input: CustodyActionInput): Promise<CustodyActionResult>;
  sendToRepair(input: CustodyActionInput): Promise<CustodyActionResult>;
  receiveFromRepair(input: CustodyActionInput): Promise<CustodyActionResult>;
}

// ---------------------------------------------------------------------------
// 入参校验（handler 层）
// ---------------------------------------------------------------------------

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const TEXT_PATTERN = /^[\s\S]{1,128}$/;

function assertNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new CustodyError('INVALID_INPUT', `字段 ${field} 不能为空`, { field });
  }
  return value.trim();
}

export function validateActionInput(input: unknown): CustodyActionInput {
  if (typeof input !== 'object' || input === null) {
    throw new CustodyError('INVALID_INPUT', '入参必须是对象');
  }
  const raw = input as Record<string, unknown>;
  const recordId = assertNonEmptyString(raw.recordId, 'recordId');
  if (!ID_PATTERN.test(recordId)) {
    throw new CustodyError('INVALID_INPUT', 'recordId 格式非法', { field: 'recordId' });
  }
  const operator = assertNonEmptyString(raw.operator, 'operator');
  if (!TEXT_PATTERN.test(operator)) {
    throw new CustodyError('INVALID_INPUT', 'operator 长度非法', { field: 'operator' });
  }
  const target = assertNonEmptyString(raw.target, 'target');
  if (!TEXT_PATTERN.test(target)) {
    throw new CustodyError('INVALID_INPUT', 'target 长度非法', { field: 'target' });
  }
  let remark: string | undefined;
  if (raw.remark !== undefined && raw.remark !== null) {
    if (typeof raw.remark !== 'string') {
      throw new CustodyError('INVALID_INPUT', 'remark 必须是字符串', { field: 'remark' });
    }
    if (raw.remark.length > 256) {
      throw new CustodyError('INVALID_INPUT', 'remark 超长', { field: 'remark' });
    }
    remark = raw.remark;
  }
  return { recordId, operator, target, remark };
}

// ---------------------------------------------------------------------------
// 状态机（service 层）
// ---------------------------------------------------------------------------

export type CustodyAction = 'LEND' | 'RETURN' | 'SEND_REPAIR' | 'RECEIVE_REPAIR';

const TRANSITIONS: Readonly<Record<CustodyAction, { readonly from: readonly CustodyStatus[]; readonly to: CustodyStatus }>> = {
  LEND: { from: ['IN_CUSTODY'], to: 'LENT_OUT' },
  RETURN: { from: ['LENT_OUT'], to: 'IN_CUSTODY' },
  SEND_REPAIR: { from: ['IN_CUSTODY', 'LENT_OUT'], to: 'IN_REPAIR' },
  RECEIVE_REPAIR: { from: ['IN_REPAIR'], to: 'IN_CUSTODY' },
};

export function assertTransition(action: CustodyAction, current: CustodyStatus): CustodyStatus {
  const rule = TRANSITIONS[action];
  if (!rule.from.includes(current)) {
    throw new CustodyError('ILLEGAL_TRANSITION', `状态 ${current} 不允许执行 ${action}`, {
      action,
      current,
      allowedFrom: rule.from,
    });
  }
  return rule.to;
}

// ---------------------------------------------------------------------------
// 幂等键（重复提交防护）
// ---------------------------------------------------------------------------

export function buildIdempotencyKey(action: CustodyAction, input: CustodyActionInput): string {
  return `${action}:${input.recordId}:${input.operator}:${input.target}`;
}

// ---------------------------------------------------------------------------
// Service：编排 repo + 状态机 + 幂等
// ---------------------------------------------------------------------------

export class ToolingCustodyService {
  private readonly api: ToolingCustodyApi;
  private readonly inflight = new Map<string, Promise<CustodyActionResult>>();
  private readonly completed = new Map<string, CustodyActionResult>();

  constructor(api: ToolingCustodyApi) {
    this.api = api;
  }

  async list(): Promise<readonly ToolingCustodyRecord[]> {
    try {
      return await this.api.list();
    } catch (err) {
      throw new CustodyError('API_FAILURE', '加载工装保管列表失败', { cause: String(err) });
    }
  }

  async execute(action: CustodyAction, rawInput: unknown): Promise<CustodyActionResult> {
    const input = validateActionInput(rawInput);
    const key = buildIdempotencyKey(action, input);

    const done = this.completed.get(key);
    if (done) {
      return done;
    }
    const pending = this.inflight.get(key);
    if (pending) {
      return pending;
    }

    const task = this.runAction(action, input).then((result) => {
      this.completed.set(key, result);
      this.inflight.delete(key);
      return result;
    }).catch((err: unknown) => {
      this.inflight.delete(key);
      throw err;
    });

    this.inflight.set(key, task);
    return task;
  }

  private async runAction(action: CustodyAction, input: CustodyActionInput): Promise<CustodyActionResult> {
    const records = await this.list();
    const current = records.find((r) => r.id === input.recordId);
    if (!current) {
      throw new CustodyError('NOT_FOUND', `工装记录 ${input.recordId} 不存在`, { recordId: input.recordId });
    }
    assertTransition(action, current.status);

    try {
      switch (action) {
        case 'LEND':
          return await this.api.lend(input);
        case 'RETURN':
          return await this.api.returnBack(input);
        case 'SEND_REPAIR':
          return await this.api.sendToRepair(input);
        case 'RECEIVE_REPAIR':
          return await this.api.receiveFromRepair(input);
        default: {
          const neverAction: never = action;
          throw new CustodyError('INVALID_INPUT', `未知动作 ${String(neverAction)}`);
        }
      }
    } catch (err) {
      if (err instanceof CustodyError) {
        throw err;
      }
      throw new CustodyError('API_FAILURE', `执行 ${action} 失败`, { cause: String(err) });
    }
  }
}

// ---------------------------------------------------------------------------
// 视图辅助
// ---------------------------------------------------------------------------

export const STATUS_LABEL: Readonly<Record<CustodyStatus, string>> = {
  IN_CUSTODY: '在库保管',
  LENT_OUT: '已借出',
  IN_REPAIR: '返修中',
  RETURNED: '已归还',
};

export const KIND_LABEL: Readonly<Record<ToolingKind, string>> = {
  MOLD: '模具',
  FIXTURE: '夹具',
  GAUGE: '量具',
};

export function availableActions(status: CustodyStatus): readonly CustodyAction[] {
  const actions: CustodyAction[] = [];
  (Object.keys(TRANSITIONS) as CustodyAction[]).forEach((action) => {
    if (TRANSITIONS[action].from.includes(status)) {
      actions.push(action);
    }
  });
  return actions;
}

// ---------------------------------------------------------------------------
// React 页面
// ---------------------------------------------------------------------------

export interface ToolingCustodyPageProps {
  readonly api: ToolingCustodyApi;
  readonly operator: string;
}

export function ToolingCustodyPage(props: ToolingCustodyPageProps): JSX.Element {
  const service = useMemo(() => new ToolingCustodyService(props.api), [props.api]);
  const [records, setRecords] = useState<readonly ToolingCustodyRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [target, setTarget] = useState<string>('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await service.list();
      setRecords(list);
    } catch (err) {
      setError(err instanceof CustodyError ? `${err.code}: ${err.message}` : String(err));
    } finally {
      setLoading(false);
    }
  }, [service]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const onAction = useCallback(
    async (action: CustodyAction, record: ToolingCustodyRecord) => {
      setBusyId(record.id);
      setError(null);
      try {
        await service.execute(action, {
          recordId: record.id,
          operator: props.operator,
          target: target.trim().length > 0 ? target.trim() : record.location,
        });
        await reload();
      } catch (err) {
        setError(err instanceof CustodyError ? `${err.code}: ${err.message}` : String(err));
      } finally {
        setBusyId(null);
      }
    },
    [service, props.operator, target, reload],
  );

  return (
    <section className="tnet-page tnet-tooling-custody" data-testid="tooling-custody-page">
      <header className="tnet-page__header">
        <h1>工装保管 · 借还 · 返修交接</h1>
        <div className="tnet-page__toolbar">
          <label>
            交接对象/位置
            <input
              type="text"
              value={target}
              placeholder="借用人 / 返修厂 / 库位"
              onChange={(e) => setTarget(e.target.value)}
              data-testid="custody-target-input"
            />
          </label>
          <button type="button" onClick={() => void reload()} disabled={loading}>
            刷新
          </button>
        </div>
      </header>

      {error ? (
        <div className="tnet-page__error" role="alert" data-testid="custody-error">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div data-testid="custody-loading">加载中…</div>
      ) : (
        <table className="tnet-table" data-testid="custody-table">
          <thead>
            <tr>
              <th>工装编号</th>
              <th>名称</th>
              <th>类别</th>
              <th>保管人</th>
              <th>状态</th>
              <th>位置</th>
              <th>更新时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr key={record.id} data-testid={`custody-row-${record.id}`}>
                <td>{record.toolingCode}</td>
                <td>{record.toolingName}</td>
                <td>{KIND_LABEL[record.kind]}</td>
                <td>{record.custodian}</td>
                <td>{STATUS_LABEL[record.status]}</td>
                <td>{record.location}</td>
                <td>{record.updatedAt}</td>
                <td>
                  {availableActions(record.status).map((action) => (
                    <button
                      key={action}
                      type="button"
                      disabled={busyId === record.id}
                      onClick={() => void onAction(action, record)}
                      data-testid={`custody-action-${action}-${record.id}`}
                    >
                      {ACTION_LABEL[action]}
                    </button>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export const ACTION_LABEL: Readonly<Record<CustodyAction, string>> = {
  LEND: '借出',
  RETURN: '归还',
  SEND_REPAIR: '送修',
  RECEIVE_REPAIR: '返修接收',
};

export default ToolingCustodyPage;
