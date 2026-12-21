import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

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
  /** F108 模具族合并页内嵌：撤掉旧跨页页签与自写模具链，避免同页两套分段 */
  embedded?: boolean;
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

export function MoldLifePage({ api, embedded }: MoldLifePageProps): React.ReactElement {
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

  // 2026-12-09：补回演示壳的「维护安排预览」（D-66 删壳前置，用户要求"正式页不漏功能"）。
  // 纯前端预览，不创建维护任务、不改变模具资格。
  const [planDate, setPlanDate] = useState('');
  const [planWork, setPlanWork] = useState('清洁与外观检查');

  return (
    <div data-testid="mold-life-page">
      <ProtoPage
        eyebrow="模具寿命与维修复验"
        title="模具使用与维护"
        hint={
          <>
            累计模次、寿命上限与最近维护。这套模「还能不能用」看的是资格，不是资料——
            修完只是返修完成，还要试模判定可用，才能回到可派用。
          </>
        }
        tabs={embedded ? undefined : [
          { label: '模具寿命（本步骤）', path: '/more/mold-life', current: true },
          { label: '模具台账', path: '/more/tooling' },
          { label: '外发加工', path: '/more/mold-out' },
          { label: '处置台账', path: '/more/mold-records' },
        ]}
        stepLabel={embedded ? undefined : { title: '模具链', note: '建档 → 试模验收 → 上机累计 → 维修复验 → 退役' }}
        steps={embedded ? undefined : [
          { title: '建档定资格', owner: '模具岗 / 工程', state: 'done' },
          { title: '试模验收', owner: '质量', state: 'done' },
          { title: '上机累计', owner: '车间', state: 'done' },
          { title: '维修复验', owner: '维修 / 质量', state: 'current' },
          { title: '退役处置', owner: '模具岗' },
        ]}
        status={
          <ProtoStatus
            items={[
              {
                // 2026-12-05：这里只按首页 20 行统计，写成「模具 N 套」会被误读成全库 6212 套
                label: '本页模具',
                value: state.kind === 'ready' ? `${state.records.length} 套` : '读取中',
              },
              { label: '口径', value: '累计模次 / 寿命上限' },
              {
                label: '本页寿命到限',
                value: state.kind === 'ready'
                  ? `${state.records.filter((r) => usageRatio(r) >= 1).length} 套`
                  : '—',
                tone: 'amber',
              },
            ]}
          />
        }
        notice={
          <>
            <div className="toolbar">
              <button type="button" onClick={reload} data-testid="mold-life-reload">
                刷新
              </button>
            </div>
          </>
        }
      >
        {state.kind === 'loading' && (
          <p data-testid="mold-life-loading">加载中…</p>
        )}
        {state.kind === 'error' && (
          <div className="notice" role="alert" data-testid="mold-life-error">
            <span>{state.message}</span>
          </div>
        )}
        {state.kind === 'ready' && (
          <ProtoSection
            title="模具寿命台账"
            meta={`本页 ${state.records.length} 套`}
            lead="使用次数对寿命上限即使用率。寿命到限不等于报废——先看能不能降级用，这要有工程的说法；维修后只给「返修完成」，不等于「可用」。"
          >
            <div className="table-scroll">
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
                  <td>{record.lastMaintainedAt || '—'}</td>
                  <td>{statusLabel(record.status)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
            </div>
          </ProtoSection>
        )}

        <ProtoSection
          title="维护安排预览"
          bleed={false}
          meta="仅为预览"
          lead="填写拟维护时间与检查内容，供交接时核对；本页不创建维护任务，也不改变模具资格。"
        >
          <div className="mold-life-plan" data-testid="mold-life-plan">
            <label>
              计划维护日期
              <input
                type="date"
                value={planDate}
                onChange={(e) => setPlanDate(e.target.value)}
                data-testid="mold-life-plan-date"
              />
            </label>
            <label>
              维护内容
              <input
                value={planWork}
                onChange={(e) => setPlanWork(e.target.value)}
                placeholder="填写检查内容"
                data-testid="mold-life-plan-work"
              />
            </label>
            <div role="status">
              <strong>安排预览</strong>
              <p>
                {planDate || '日期待填写'} · {planWork.trim() || '维护内容待填写'}
              </p>
              <small>仅为页面预览，不创建维护任务。</small>
            </div>
          </div>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>身份永久，资格当下。</strong> 一套模的「身份」是永久的（谁、图纸哪一版），「资格」是当下的（现在能不能用）。资料齐不等于资格在，排产前看资格，不看资料。
          </p>
          <p>
            <strong>修完 ≠ 可用。</strong> 维修只给「返修完成」；下一步是试模，判定可用后才回到可派用。少这一步，这套模就带着「未知」上机，第一批货就是试件。
          </p>
          <p>
            <strong>寿命到限先看降级。</strong> 别急着报废，能不能降到低要求规格用要有工程结论。试模首件实测值（壁厚/公差/表面）是判断「还准不准」的基准。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

export default MoldLifePage;
