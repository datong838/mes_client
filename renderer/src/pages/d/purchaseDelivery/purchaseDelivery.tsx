import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface PurchaseDeliveryRow {
  id: string;
  purchaseOrderNo: string;
  supplierName: string;
  materialName: string;
  orderedQty: number;
  deliveredQty: number;
  expectedDate: string;
  status: 'pending' | 'partial' | 'delivered' | 'overdue';
}

export interface PurchaseDeliveryApi {
  list(): Promise<PurchaseDeliveryRow[]>;
  urge(id: string): Promise<{ ok: boolean; id: string }>;
}

export interface PurchaseDeliveryPageProps {
  api: PurchaseDeliveryApi;
}

export type LoadState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; rows: PurchaseDeliveryRow[] };

export const STATUS_LABEL: Record<PurchaseDeliveryRow['status'], string> = {
  pending: '待发货',
  partial: '部分到货',
  delivered: '已到货',
  overdue: '逾期未到',
};

export function validateUrgeId(id: unknown): { ok: true; id: string } | { ok: false; code: 'INVALID_ID'; message: string } {
  if (typeof id !== 'string' || id.trim().length === 0) {
    return { ok: false, code: 'INVALID_ID', message: '采购单行 ID 不能为空' };
  }
  return { ok: true, id: id.trim() };
}

export function summarize(rows: PurchaseDeliveryRow[]): { total: number; overdue: number; pending: number } {
  let overdue = 0;
  let pending = 0;
  for (const row of rows) {
    if (row.status === 'overdue') overdue += 1;
    if (row.status === 'pending' || row.status === 'partial') pending += 1;
  }
  return { total: rows.length, overdue, pending };
}

export function PurchaseDeliveryPage({ api }: PurchaseDeliveryPageProps): JSX.Element {
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [urgedIds, setUrgedIds] = useState<Record<string, true>>({});
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setState({ kind: 'loading' });
    try {
      const rows = await api.list();
      setState({ kind: 'ready', rows });
    } catch (err) {
      setState({ kind: 'error', message: err instanceof Error ? err.message : '加载采购到货数据失败' });
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(() => (state.kind === 'ready' ? summarize(state.rows) : { total: 0, overdue: 0, pending: 0 }), [state]);

  const handleUrge = useCallback(
    async (id: string) => {
      const check = validateUrgeId(id);
      if (!check.ok) {
        setError(check.message);
        return;
      }
      if (urgedIds[check.id] || busyId === check.id) {
        setError('该采购单行已催交，请勿重复提交');
        return;
      }
      setBusyId(check.id);
      setError(null);
      try {
        const res = await api.urge(check.id);
        if (!res.ok) {
          setError('催交失败，请稍后重试');
          return;
        }
        setUrgedIds((prev) => ({ ...prev, [check.id]: true }));
      } catch (err) {
        setError(err instanceof Error ? err.message : '催交请求异常');
      } finally {
        setBusyId(null);
      }
    },
    [api, urgedIds, busyId],
  );

  return (
    <section data-testid="purchase-delivery-page" style={{ padding: 16, fontFamily: 'system-ui, sans-serif' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0 }}>采购到货与催交</h2>
        <button type="button" onClick={() => void load()} data-testid="refresh-btn">
          刷新
        </button>
      </header>

      <div data-testid="summary" style={{ margin: '12px 0', color: '#555' }}>
        共 {stats.total} 条 / 待跟进 {stats.pending} 条 / 逾期 {stats.overdue} 条
      </div>

      {error ? (
        <div role="alert" data-testid="error-banner" style={{ color: '#b00020', marginBottom: 8 }}>
          {error}
        </div>
      ) : null}

      {state.kind === 'loading' ? <div data-testid="loading">加载中…</div> : null}
      {state.kind === 'error' ? (
        <div data-testid="load-error" style={{ color: '#b00020' }}>
          {state.message}
        </div>
      ) : null}

      {state.kind === 'ready' ? (
        <table data-testid="delivery-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 6 }}>采购单号</th>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 6 }}>供应商</th>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 6 }}>物料</th>
              <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd', padding: 6 }}>订购/到货</th>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 6 }}>预计到货</th>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 6 }}>状态</th>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 6 }}>操作</th>
            </tr>
          </thead>
          <tbody>
            {state.rows.map((row) => (
              <tr key={row.id} data-testid={`row-${row.id}`}>
                <td style={{ padding: 6 }}>{row.purchaseOrderNo}</td>
                <td style={{ padding: 6 }}>{row.supplierName}</td>
                <td style={{ padding: 6 }}>{row.materialName}</td>
                <td style={{ padding: 6, textAlign: 'right' }}>
                  {row.deliveredQty}/{row.orderedQty}
                </td>
                <td style={{ padding: 6 }}>{row.expectedDate}</td>
                <td style={{ padding: 6 }}>{STATUS_LABEL[row.status]}</td>
                <td style={{ padding: 6 }}>
                  <button
                    type="button"
                    disabled={row.status === 'delivered' || urgedIds[row.id] === true || busyId === row.id}
                    onClick={() => void handleUrge(row.id)}
                    data-testid={`urge-${row.id}`}
                  >
                    {urgedIds[row.id] ? '已催交' : '催交'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </section>
  );
}

export default PurchaseDeliveryPage;
