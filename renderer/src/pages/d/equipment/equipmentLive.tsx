/**
 * 设备域真数据页面（Live）
 *
 * 覆盖：设备可用性、模具收发、模具报废评估、试模记录、工装寿命、模具台账总览。
 *
 * 口径纪律（与库存/财务域一致）：
 *   - 服务端没给的字段不显示、不猜测；
 *   - 状态给的是老系统原始码（statusRaw='01'/'03'/'08'）时按原码展示，不冒充新系统枚举；
 *   - 空表就是空表，不凑数、不编造。
 */
import React from 'react';
import { LiveList } from '../../../components/LiveList.js';

const num = (v: unknown, digits = 2): string => {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString('zh-CN', { maximumFractionDigits: digits });
};

const dash = (v: unknown): string => (v === null || v === undefined || v === '' ? '—' : String(v));

const dateOnly = (v: unknown): string => (v ? String(v).slice(0, 10) : '—');

/* ------------------------------------------------------------------ */
/* 1. 设备可用性：设备台账 + 是否可排产                                   */
/* ------------------------------------------------------------------ */
interface AvailabilityRow {
  id: string;
  equipmentCode: string;
  equipmentName: string;
  processCode: string;
  statusRaw: string;
  available: boolean;
  reason: string;
}

export const EquipmentAvailabilityLivePage: React.FC = () => (
  <LiveList<AvailabilityRow>
    title="设备可用性"
    subtitle="设备台账与当前可用状态；不可用设备的停用原因一并列出。"
    path="/api/tnet/page/equipmentAvailability"
    listKey="items"
    columns={[
      { key: 'code', title: '设备编码', render: (r) => r.equipmentCode },
      { key: 'name', title: '设备名称', render: (r) => dash(r.equipmentName) },
      { key: 'proc', title: '对应工序', render: (r) => dash(r.processCode) },
      { key: 'raw', title: '状态原码', render: (r) => dash(r.statusRaw) },
      {
        key: 'avail',
        title: '可排产',
        render: (r) =>
          r.available ? <span className="badge success">可用</span> : <span className="badge danger">不可用</span>,
      },
      { key: 'reason', title: '停用原因', render: (r) => dash(r.reason) },
    ]}
    note="状态为老系统原始码（statusRaw）；可用性由服务端按停用标志判定，页面不再二次推断。"
  />
);

/* ------------------------------------------------------------------ */
/* 2. 模具收发：借出/归还流水                                            */
/* ------------------------------------------------------------------ */
interface CustodyRow {
  id: string;
  moldCode: string;
  moldName: string;
  fromUser: string;
  toUser: string;
  handoverAt: string;
  status: string;
  directionRaw: string;
  reason: string;
  source: string;
}

export const MoldCustodyLivePage: React.FC = () => (
  <LiveList<CustodyRow>
    title="模具收发"
    subtitle="模具借出与归还的交接流水（含交接人、时间、事由）。"
    path="/api/tnet/mold-custody"
    listKey="items"
    columns={[
      { key: 'code', title: '模具编码', render: (r) => r.moldCode },
      { key: 'name', title: '模具名称', render: (r) => dash(r.moldName) },
      {
        key: 'dir',
        title: '方向',
        render: (r) =>
          r.status === 'OUT' ? <span className="badge">借出</span> : <span className="badge success">归还</span>,
      },
      { key: 'from', title: '交出人', render: (r) => dash(r.fromUser) },
      { key: 'to', title: '接收人', render: (r) => dash(r.toUser) },
      { key: 'at', title: '交接时间', render: (r) => dateOnly(r.handoverAt) },
      { key: 'reason', title: '事由', render: (r) => dash(r.reason) },
    ]}
    note="来源为老系统模具出入库记录（legacy.full.modelInOut）；方向原始码 directionRaw 已由服务端映射为 OUT/IN，页面按映射展示。"
  />
);

/* ------------------------------------------------------------------ */
/* 3. 模具报废评估                                                      */
/* ------------------------------------------------------------------ */
interface RetirementRow {
  id: string;
  moldCode: string;
  moldName: string;
  usageCount: number;
  totalShots: number;
  status: string;
  retiredAt: string | null;
  lastEvaluatedAt: string;
  evaluationScore: number | null;
  reEvaluationRequired: boolean;
}

const EVAL_LABEL: Record<string, string> = {
  NOT_EVALUATED: '未评估',
  RETIRED: '已报废',
  KEEP: '继续使用',
};

export const MoldRetirementLivePage: React.FC = () => (
  <LiveList<RetirementRow>
    title="模具报废评估"
    subtitle="按模具汇总使用次数与累计模次，给出是否需要重新评估。"
    path="/api/tnet/mold-retirement"
    listKey="items"
    columns={[
      { key: 'code', title: '模具编码', render: (r) => r.moldCode },
      { key: 'name', title: '模具名称', render: (r) => dash(r.moldName) },
      { key: 'cnt', title: '使用次数', align: 'right', render: (r) => r.usageCount },
      { key: 'shots', title: '累计模次', align: 'right', render: (r) => num(r.totalShots, 1) },
      {
        key: 'st',
        title: '评估状态',
        render: (r) => <span className="badge">{EVAL_LABEL[r.status] ?? dash(r.status)}</span>,
      },
      { key: 'retired', title: '报废日期', render: (r) => (r.retiredAt ? dateOnly(r.retiredAt) : '—') },
      {
        key: 're',
        title: '需重评',
        render: (r) => (r.reEvaluationRequired ? <span className="badge danger">是</span> : '—'),
      },
    ]}
    note="老库没有模具寿命上限（designLife 全 0），因此本页只给「使用次数 + 累计模次 + 是否需重评」，不编造剩余寿命。"
  />
);

/* ------------------------------------------------------------------ */
/* 4. 试模记录                                                          */
/* ------------------------------------------------------------------ */
interface TrialRow {
  id: string;
  moldCode: string;
  moldName: string;
  trialNo: string;
  trialDate: string;
  operator: string;
  shots: number;
  outputTon: number;
  result: string;
  statusRaw: string;
  remark: string;
}

export const MoldTrialLivePage: React.FC = () => (
  <LiveList<TrialRow>
    title="试模记录"
    subtitle="模具试模单：日期、试模人、试模模次与产出重量、结果。"
    path="/api/tnet/mold/trial/page"
    listKey="items"
    columns={[
      { key: 'code', title: '模具编码', render: (r) => r.moldCode },
      { key: 'trial', title: '试模单号', render: (r) => dash(r.trialNo) },
      { key: 'date', title: '试模日期', render: (r) => dateOnly(r.trialDate) },
      { key: 'op', title: '试模人', render: (r) => dash(r.operator) },
      { key: 'shots', title: '试模模次', align: 'right', render: (r) => num(r.shots, 0) },
      { key: 'ton', title: '产出(吨)', align: 'right', render: (r) => num(r.outputTon, 3) },
      { key: 'res', title: '结果', render: (r) => (r.result === 'UNKNOWN' ? '—' : dash(r.result)) },
      { key: 'remark', title: '备注', render: (r) => dash(r.remark) },
    ]}
    note="结果为 UNKNOWN 表示老库该单未填判定结论，按「—」显示，不默认判合格。"
  />
);

/* ------------------------------------------------------------------ */
/* 5. 工装寿命                                                          */
/* ------------------------------------------------------------------ */
interface LifecycleRow {
  id: string;
  toolingCode: string;
  toolingName: string;
  usedCount: number;
  designLife: number;
  remainingLife: number | null;
  lifeRate: number | null;
  maintenanceCount: number;
  controlledReuse: boolean;
  lastUsedAt: string;
  status: string;
}

const LIFE_LABEL: Record<string, string> = {
  UNLIMITED: '未设寿命',
  NORMAL: '正常',
  NEAR_END: '临近寿命',
  EXPIRED: '已到期',
};

export const ToolingLifecycleLivePage: React.FC = () => (
  <LiveList<LifecycleRow>
    title="工装寿命"
    subtitle="工装使用次数、设计寿命与剩余寿命；控制复用标记表示是否允许受控重复使用。"
    path="/api/tnet/tooling/lifecycle"
    listKey="items"
    columns={[
      { key: 'code', title: '工装编码', render: (r) => r.toolingCode },
      { key: 'name', title: '工装名称', render: (r) => dash(r.toolingName) },
      { key: 'used', title: '已用次数', align: 'right', render: (r) => r.usedCount },
      {
        key: 'life',
        title: '设计寿命',
        align: 'right',
        render: (r) => (r.designLife > 0 ? r.designLife : '未设置'),
      },
      {
        key: 'remain',
        title: '剩余寿命',
        align: 'right',
        render: (r) => (r.remainingLife === null ? '—' : num(r.remainingLife, 0)),
      },
      {
        key: 'rate',
        title: '寿命使用率',
        align: 'right',
        render: (r) => (r.lifeRate === null ? '—' : `${num(r.lifeRate * 100, 1)}%`),
      },
      { key: 'st', title: '寿命状态', render: (r) => <span className="badge">{LIFE_LABEL[r.status] ?? dash(r.status)}</span> },
      { key: 'last', title: '最近使用', render: (r) => dateOnly(r.lastUsedAt) },
    ]}
    note="老库绝大多数工装未维护设计寿命（designLife=0），这类显示「未设置」，剩余寿命与使用率留空，不用 0 冒充。"
  />
);

/* ------------------------------------------------------------------ */
/* 6. 模具台账总览（含统计条）                                            */
/* ------------------------------------------------------------------ */
interface ToolingStats {
  totalMolds: number;
  pendingHandover: number;
  overdueMaintenance: number;
  acceptedToday: number;
  repairRecords: number;
}

interface ToolingMoldRow {
  id: string;
  moldCode: string;
  moldName: string;
  usageCount: number;
  lastUsedAt: string;
  statusRaw: string;
}

export const ToolingOverviewLivePage: React.FC = () => {
  const [stats, setStats] = React.useState<ToolingStats | null>(null);
  const [molds, setMolds] = React.useState<ToolingMoldRow[]>([]);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const pageSize = 20;

  React.useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    fetch(`/api/tnet/tooling?page=${page}&pageSize=${pageSize}`, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((body: { stats?: ToolingStats; molds?: ToolingMoldRow[] }) => {
        if (!alive) return;
        setStats(body.stats ?? null);
        setMolds(Array.isArray(body.molds) ? body.molds : []);
      })
      .catch((e: Error) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [page]);

  const total = stats?.totalMolds ?? 0;
  const pages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="live-list">
      <header className="live-list__header">
        <h1>模具台账</h1>
        <p className="live-list__subtitle">模具总数、借还/维护待办与模具明细（编码、名称、使用次数、最近使用）。</p>
      </header>

      {error ? (
        <div className="error-banner" role="alert">
          {error}
        </div>
      ) : null}

      {stats ? (
        <section className="live-kpis">
          <div className="live-kpi">
            <span className="live-kpi__label">模具总数</span>
            <strong className="live-kpi__value">{total.toLocaleString('zh-CN')}</strong>
          </div>
          <div className="live-kpi">
            <span className="live-kpi__label">待交接</span>
            <strong className="live-kpi__value">{stats.pendingHandover}</strong>
          </div>
          <div className="live-kpi">
            <span className="live-kpi__label">超期维护</span>
            <strong className="live-kpi__value">{stats.overdueMaintenance}</strong>
          </div>
          <div className="live-kpi">
            <span className="live-kpi__label">今日验收</span>
            <strong className="live-kpi__value">{stats.acceptedToday}</strong>
          </div>
          <div className="live-kpi">
            <span className="live-kpi__label">维修记录</span>
            <strong className="live-kpi__value">{stats.repairRecords}</strong>
          </div>
        </section>
      ) : null}

      <table>
        <thead>
          <tr>
            <th>模具编码</th>
            <th>模具名称</th>
            <th style={{ textAlign: 'right' }}>使用次数</th>
            <th>最近使用</th>
            <th>状态原码</th>
          </tr>
        </thead>
        <tbody>
          {molds.length === 0 ? (
            <tr>
              <td colSpan={5}>{loading ? '加载中…' : '暂无模具'}</td>
            </tr>
          ) : (
            molds.map((m) => (
              <tr key={m.id}>
                <td>{m.moldCode}</td>
                <td>{dash(m.moldName)}</td>
                <td style={{ textAlign: 'right' }}>{m.usageCount}</td>
                <td>{dateOnly(m.lastUsedAt)}</td>
                <td>原始码 {dash(m.statusRaw)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <div className="pager" role="group" aria-label="模具台账分页">
        <button type="button" className="pager-step" disabled={page <= 1} onClick={() => setPage(page - 1)}>
          上一页
        </button>
        <span className="pager-page">
          第 {page} / {pages} 页
        </span>
        <button type="button" className="pager-step" disabled={page >= pages} onClick={() => setPage(page + 1)}>
          下一页
        </button>
        <span className="pager-meta">
          共 {total.toLocaleString('zh-CN')} 副模具 · 每页 {pageSize} 副
        </span>
      </div>
    </div>
  );
};
