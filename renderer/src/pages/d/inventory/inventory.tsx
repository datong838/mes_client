import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  warehouse: string;
  quantity: number;
  unit: string;
  status: 'in_stock' | 'low' | 'out_of_stock';
  updatedAt: string;
}

export interface InventoryMovement {
  id: string;
  itemId: string;
  type: 'in' | 'out' | 'return';
  quantity: number;
  operator: string;
  note: string;
  createdAt: string;
}

export interface InventoryPageData {
  items: InventoryItem[];
  movements: InventoryMovement[];
  approveCount: number;
}

export interface InventoryApiClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export interface InventoryPageProps {
  client: InventoryApiClient;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; code: string; message: string }
  | { kind: 'ready'; data: InventoryPageData };

export const INVENTORY_ENDPOINT = '/api/tnet/page/inventory';
export const MOVEMENT_ENDPOINT = '/api/tnet/inventory/movements';

export const ERROR_CODES = {
  INVALID_QUANTITY: 'INVALID_QUANTITY',
  INVALID_ITEM: 'INVALID_ITEM',
  INVALID_TYPE: 'INVALID_TYPE',
  DUPLICATE_SUBMIT: 'DUPLICATE_SUBMIT',
  NETWORK: 'NETWORK',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export interface MovementDraft {
  itemId: string;
  type: InventoryMovement['type'];
  quantity: number;
  note: string;
}

export interface ValidationResult {
  ok: boolean;
  code?: ErrorCode;
  message?: string;
}

const MOVEMENT_TYPES: readonly InventoryMovement['type'][] = ['in', 'out', 'return'];

export function validateMovementDraft(draft: MovementDraft): ValidationResult {
  if (!draft.itemId || draft.itemId.trim().length === 0) {
    return { ok: false, code: ERROR_CODES.INVALID_ITEM, message: '请选择库存物料' };
  }
  if (!MOVEMENT_TYPES.includes(draft.type)) {
    return { ok: false, code: ERROR_CODES.INVALID_TYPE, message: '作业类型非法' };
  }
  if (!Number.isFinite(draft.quantity) || !Number.isInteger(draft.quantity) || draft.quantity <= 0) {
    return { ok: false, code: ERROR_CODES.INVALID_QUANTITY, message: '数量必须为正整数' };
  }
  return { ok: true };
}

export function movementKey(draft: MovementDraft): string {
  return `${draft.itemId}|${draft.type}|${draft.quantity}|${draft.note.trim()}`;
}

export function statusLabel(status: InventoryItem['status']): string {
  switch (status) {
    case 'in_stock':
      return '在库';
    case 'low':
      return '低库存';
    case 'out_of_stock':
      return '缺货';
    default:
      return '未知';
  }
}

export function typeLabel(type: InventoryMovement['type']): string {
  switch (type) {
    case 'in':
      return '入库';
    case 'out':
      return '出库';
    case 'return':
      return '退料';
    default:
      return '未知';
  }
}

export function InventoryPage({ client }: InventoryPageProps): JSX.Element {
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [draft, setDraft] = useState<MovementDraft>({ itemId: '', type: 'in', quantity: 1, note: '' });
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submittedKeys, setSubmittedKeys] = useState<ReadonlySet<string>>(new Set());

  const load = useCallback(async (): Promise<void> => {
    setState({ kind: 'loading' });
    try {
      const data = await client.get<InventoryPageData>(INVENTORY_ENDPOINT);
      setState({ kind: 'ready', data });
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载库存数据失败';
      setState({ kind: 'error', code: ERROR_CODES.NETWORK, message });
    }
  }, [client]);

  useEffect(() => {
    void load();
  }, [load]);

  const items = state.kind === 'ready' ? state.data.items : [];
  const movements = state.kind === 'ready' ? state.data.movements : [];
  const approveCount = state.kind === 'ready' ? state.data.approveCount : 0;

  const lowCount = useMemo(
    () => items.filter((it) => it.status === 'low' || it.status === 'out_of_stock').length,
    [items],
  );

  const onSubmit = useCallback(async (): Promise<void> => {
    setFormError(null);
    const validation = validateMovementDraft(draft);
    if (!validation.ok) {
      setFormError(validation.message ?? '参数非法');
      return;
    }
    const key = movementKey(draft);
    if (submittedKeys.has(key)) {
      setFormError('该作业已提交，请勿重复提交');
      return;
    }
    setSubmitting(true);
    try {
      await client.post<InventoryMovement>(MOVEMENT_ENDPOINT, {
        itemId: draft.itemId,
        type: draft.type,
        quantity: draft.quantity,
        note: draft.note.trim(),
      });
      setSubmittedKeys((prev) => {
        const next = new Set(prev);
        next.add(key);
        return next;
      });
      setDraft((prev) => ({ ...prev, quantity: 1, note: '' }));
      await load();
    } catch (err) {
      const message = err instanceof Error ? err.message : '提交库存作业失败';
      setFormError(message);
    } finally {
      setSubmitting(false);
    }
  }, [client, draft, load, submittedKeys]);

  return (
    <div className="tnet-inventory-page" data-testid="tnet-inventory-page">
      <header className="tnet-inventory-header">
        <h1>库存作业与领退</h1>
        <div className="tnet-inventory-summary" data-testid="inventory-summary">
          <span data-testid="summary-items">物料 {items.length}</span>
          <span data-testid="summary-low">预警 {lowCount}</span>
          <span data-testid="summary-approve">待审批 {approveCount}</span>
        </div>
        <button type="button" onClick={() => void load()} data-testid="inventory-refresh">
          刷新
        </button>
      </header>

      {state.kind === 'loading' && <p data-testid="inventory-loading">加载中…</p>}
      {state.kind === 'error' && (
        <p className="tnet-inventory-error" data-testid="inventory-error">
          [{state.code}] {state.message}
        </p>
      )}

      <section className="tnet-inventory-form" data-testid="inventory-form">
        <h2>库存作业</h2>
        <label>
          物料
          <select
            value={draft.itemId}
            onChange={(e) => setDraft((prev) => ({ ...prev, itemId: e.target.value }))}
            data-testid="movement-item"
          >
            <option value="">请选择</option>
            {items.map((it) => (
              <option key={it.id} value={it.id}>
                {it.sku} - {it.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          类型
          <select
            value={draft.type}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, type: e.target.value as InventoryMovement['type'] }))
            }
            data-testid="movement-type"
          >
            {MOVEMENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {typeLabel(t)}
              </option>
            ))}
          </select>
        </label>
        <label>
          数量
          <input
            type="number"
            min={1}
            step={1}
            value={draft.quantity}
            onChange={(e) => setDraft((prev) => ({ ...prev, quantity: Number(e.target.value) }))}
            data-testid="movement-quantity"
          />
        </label>
        <label>
          备注
          <input
            type="text"
            value={draft.note}
            onChange={(e) => setDraft((prev) => ({ ...prev, note: e.target.value }))}
            data-testid="movement-note"
          />
        </label>
        <button type="button" disabled={submitting} onClick={() => void onSubmit()} data-testid="movement-submit">
          {submitting ? '提交中…' : '提交作业'}
        </button>
        {formError !== null && (
          <p className="tnet-inventory-form-error" data-testid="movement-error">
            {formError}
          </p>
        )}
      </section>

      <section className="tnet-inventory-items" data-testid="inventory-items">
        <h2>库存列表</h2>
        <table>
          <thead>
            <tr>
              <th>SKU</th>
              <th>名称</th>
              <th>仓库</th>
              <th>数量</th>
              <th>状态</th>
              <th>更新时间</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.id} data-testid={`item-row-${it.id}`}>
                <td>{it.sku}</td>
                <td>{it.name}</td>
                <td>{it.warehouse}</td>
                <td>
                  {it.quantity} {it.unit}
                </td>
                <td>{statusLabel(it.status)}</td>
                <td>{it.updatedAt}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="tnet-inventory-movements" data-testid="inventory-movements">
        <h2>作业记录</h2>
        <ul>
          {movements.map((m) => (
            <li key={m.id} data-testid={`movement-row-${m.id}`}>
              {typeLabel(m.type)} · {m.quantity} · {m.operator} · {m.note} · {m.createdAt}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default InventoryPage;
