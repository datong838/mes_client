import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface MoldLifeRecord {
  id: string;
  moldCode: string;
  moldName: string;
  usageCount: number;
  maxUsageCount: number;
  lastMaintainedAt: string | null;
  /** 服务端回原值（如 NO_LIMIT_SET + statusRaw 03）；老系统无寿命状态字典，按原值展示不猜义 */
  status: string;
  statusRaw?: string;
}

export interface MoldLifeApi {
  listMoldLife(): Promise<MoldLifeRecord[]>;
}

export interface MoldLifePageProps {
  api?: MoldLifeApi;
}

export type LoadState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; records: MoldLifeRecord[] };

export const MOLD_LIFE_ENDPOINT = '/api/tnet/mold/life';

export function createHttpMoldLifeApi(fetchImpl: typeof fetch = fetch): MoldLifeApi {
  return {
    async listMoldLife(): Promise<MoldLifeRecord[]> {
      const res = await fetchImpl(MOLD_LIFE_ENDPOINT, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error(`mold life request failed: ${res.status}`);
      }
      const body: unknown = await res.json();
      return parseMoldLifeResponse(body);
    },
  };
}

export function parseMoldLifeResponse(body: unknown): MoldLifeRecord[] {
  // 服务端真返回是分页信封 { items, total, page, pageSize }；
  // 老实现只认裸数组和 { data }，导致真接口一到就报 expected array（2026-12-03 实测）。
  const rawList: unknown = Array.isArray(body)
    ? body
    : typeof body === 'object' && body !== null && Array.isArray((body as { data?: unknown }).data)
      ? (body as { data: unknown[] }).data
      : typeof body === 'object' && body !== null && Array.isArray((body as { items?: unknown }).items)
        ? (body as { items: unknown[] }).items
        : null;
  if (rawList === null) {
    throw new Error('invalid mold life response: expected array');
  }
  return (rawList as unknown[]).map((item, index) => parseRecord(item, index));
}

function parseRecord(item: unknown, index: number): MoldLifeRecord {
  if (typeof item !== 'object' || item === null) {
    throw new Error(`invalid mold life record at index ${index}`);
  }
  const r = item as Record<string, unknown>;
  const id = typeof r.id === 'string' ? r.id : typeof r.id === 'number' ? String(r.id) : null;
  const moldCode = typeof r.moldCode === 'string' ? r.moldCode : null;
  const moldName = typeof r.moldName === 'string' ? r.moldName : null;
  const usageCount = typeof r.usageCount === 'number' ? r.usageCount : null;
  const maxUsageCount = typeof r.maxUsageCount === 'number' ? r.maxUsageCount : null;
  const status = typeof r.status === 'string' && r.status.length > 0 ? r.status : 'UNKNOWN';
  if (
    id === null ||
    moldCode === null ||
    moldName === null ||
    usageCount === null ||
    maxUsageCount === null
  ) {
    throw new Error(`invalid mold life record at index ${index}`);
  }
  const lastMaintainedAt = typeof r.lastMaintainedAt === 'string' ? r.lastMaintainedAt : null;
  const statusRaw = typeof r.statusRaw === 'string' ? r.statusRaw : undefined;
  return { id, moldCode, moldName, usageCount, maxUsageCount, lastMaintainedAt, status, statusRaw };
}

export function usageRatio(record: MoldLifeRecord): number {
  if (record.maxUsageCount <= 0) {
    return 0;
  }
  const ratio = record.usageCount / record.maxUsageCount;
  return ratio > 1 ? 1 : ratio < 0 ? 0 : ratio;
}

export function statusLabel(status: MoldLifeRecord['status']): string {
  switch (status) {
    case 'active':
      return '使用中';
    case 'maintenance':
      return '维护中';
    case 'retired':
      return '已报废';
    default:
      return '未知';
  }
}

export function MoldLifePage({ api }: MoldLifePageProps): React.ReactElement {
  const client = useMemo<MoldLifeApi>(() => api ?? createHttpMoldLifeApi(), [api]);
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState({ kind: 'loading' });
    client
      .listMoldLife()
      .then((records) => {
        if (!cancelled) {
          setState({ kind: 'ready', records });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : '加载模具寿命数据失败';
          setState({ kind: 'error', message });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [client, reloadToken]);

  const reload = useCallback(() => {
    setReloadToken((t) => t + 1);
  }, []);

  return (
    <div className="mold-life-page" data-testid="mold-life-page">
      <header className="mold-life-page__header">
        <h1>模具使用与维护</h1>
        <button type="button" onClick={reload} data-testid="mold-life-reload">
          刷新
        </button>
      </header>
      {state.kind === 'loading' && (
        <p data-testid="mold-life-loading">加载中…</p>
      )}
      {state.kind === 'error' && (
        <p role="alert" data-testid="mold-life-error">
          {state.message}
        </p>
      )}
      {state.kind === 'ready' && (
        <table className="mold-life-table" data-testid="mold-life-table">
          <thead>
            <tr>
              <th>模具编号</th>
              <th>模具名称</th>
              <th>使用次数</th>
              <th>寿命上限</th>
              <th>使用率</th>
              <th>最近维护</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            {state.records.length === 0 ? (
              <tr>
                <td colSpan={7} data-testid="mold-life-empty">
                  暂无模具数据
                </td>
              </tr>
            ) : (
              state.records.map((record) => (
                <tr key={record.id} data-testid={`mold-life-row-${record.id}`}>
                  <td>{record.moldCode}</td>
                  <td>{record.moldName}</td>
                  <td>{record.usageCount}</td>
                  <td>{record.maxUsageCount}</td>
                  <td>{`${Math.round(usageRatio(record) * 100)}%`}</td>
                  <td>{record.lastMaintainedAt ?? '—'}</td>
                  <td>{statusLabel(record.status)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default MoldLifePage;
