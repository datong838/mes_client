/**
 * 库存域真数据页面（Live）
 *
 * 为什么要单独一层：这 5 个页面（库存总览 / 理论库存 / 物料耗用 / 仓储任务路由 / 库位主数据）
 * 原来都是按视觉原型的数据假设写的，字段名、响应信封、粒度与服务端全不一致
 * （例如仓储任务页要求 {domain,title,status,assignee,updatedAt}，服务端给的是
 *  {taskType,documentNo,partyCode,amount,occurredOn,statusRaw,storageRaw,done}）。
 * 强行改原组件会砸掉既有导出与测试，所以按车间域验证过的做法：
 * 在原页面旁新增 Live 层，路由指向 Live，原代码一行不动。
 *
 * 口径纪律：
 *   - 服务端没给的字段不显示、不猜测；认不出的原值直接展示（如 statusRaw='01'）。
 *   - 表格 + 空态 + 分页统一走一个壳，保证 5 页视觉一致。
 */
import React from 'react';
import { Pager } from '../../../components/Pager.js';

const PAGE_SIZE = 20;

interface Column<T> {
  key: string;
  title: string;
  align?: 'left' | 'right';
  render: (row: T) => React.ReactNode;
}

interface LiveListProps<T> {
  title: string;
  subtitle?: string;
  path: string;
  /** 固定查询参数（服务端必填或默认筛选） */
  query?: Record<string, string | number | undefined>;
  /** 响应里数组所在的键：items / materials / rows … */
  listKey: string;
  totalKey?: string;
  columns: Column<T>[];
  note?: string;
}

function useList<T>(path: string, listKey: string, totalKey: string, page: number, extra?: Record<string, string | number | undefined>) {
  const [rows, setRows] = React.useState<T[]>([]);
  const [total, setTotal] = React.useState(0);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
    for (const [k, v] of Object.entries(extra ?? {})) {
      if (v !== undefined && v !== '') params.append(k, String(v));
    }
    fetch(`${path}?${params.toString()}`, { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((body: Record<string, unknown>) => {
        if (!alive) return;
        const list = body[listKey];
        setRows(Array.isArray(list) ? (list as T[]) : []);
        const t = body[totalKey];
        setTotal(typeof t === 'number' ? t : Array.isArray(list) ? list.length : 0);
      })
      .catch((e: Error) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [path, listKey, totalKey, page, JSON.stringify(extra ?? {})]);

  return { rows, total, loading, error };
}

function LiveList<T extends object>(props: LiveListProps<T>): React.ReactElement {
  const { title, subtitle, path, query, listKey, totalKey = 'total', columns, note } = props;
  const [page, setPage] = React.useState(1);
  const { rows, total, loading, error } = useList<T>(path, listKey, totalKey, page, query);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="live-list">
      <header className="live-list__header">
        <h1>{title}</h1>
        {subtitle ? <p className="live-list__subtitle">{subtitle}</p> : null}
      </header>

      {note ? <div className="live-list__note">{note}</div> : null}
      {error ? (
        <div className="error-banner" role="alert">
          {error}
        </div>
      ) : null}

      <section className="live-list__summary">
        <span>共 {total} 条</span>
        <span>本页 {rows.length} 条</span>
      </section>

      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} style={c.align === 'right' ? { textAlign: 'right' } : undefined}>
                {c.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length}>{loading ? '加载中…' : '暂无数据'}</td>
            </tr>
          ) : (
            rows.map((row, i) => (
              <tr key={(row as { id?: string }).id ?? `${i}`}>
                {columns.map((c) => (
                  <td key={c.key} style={c.align === 'right' ? { textAlign: 'right' } : undefined}>
                    {c.render(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>

      <Pager page={page} pages={pages} onChange={setPage} total={total} size={PAGE_SIZE} label={`${title}分页`} />
    </div>
  );
}

const num = (v: unknown, digits = 2): string => {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString('zh-CN', { maximumFractionDigits: digits });
};

const dash = (v: unknown): string => (v === null || v === undefined || v === '' ? '—' : String(v));

/* ------------------------------------------------------------------ */
/* 1. 库存总览：服务端按 SKU 汇总数量、涉及部门数/工序数、是否负库存        */
/* ------------------------------------------------------------------ */
interface StockRow {
  sku: string;
  quantity: number;
  departmentCount: number;
  processCount: number;
  negative: boolean;
}

export const StockOverviewLivePage: React.FC = () => (
  <LiveList<StockRow>
    title="库存总览"
    subtitle="按物料 SKU 汇总在库数量；部门数/工序数表示该 SKU 在多少个部门、多少道工序上有账面结存。"
    path="/api/tnet/page/inventory"
    listKey="items"
    columns={[
      { key: 'sku', title: '物料 SKU', render: (r) => r.sku },
      { key: 'qty', title: '在库数量', align: 'right', render: (r) => num(r.quantity, 2) },
      { key: 'dept', title: '涉及部门', align: 'right', render: (r) => r.departmentCount },
      { key: 'proc', title: '涉及工序', align: 'right', render: (r) => r.processCount },
      {
        key: 'neg',
        title: '负库存',
        render: (r) => (r.negative ? <span className="badge danger">是</span> : <span className="badge success">否</span>),
      },
    ]}
    note="口径：老系统只到「SKU 级在库数量」，没有批次/库位级的实时库存余额；批次维度见入库明细与物料批次表。"
  />
);

/* ------------------------------------------------------------------ */
/* 2. 理论库存：入/出/理论结存，按物料汇总                                */
/* ------------------------------------------------------------------ */
interface TheoreticalRow {
  materialCode: string;
  materialName: string;
  inboundQty: number;
  outboundQty: number;
  theoreticalStock: number;
}

export const TheoreticalStockLivePage: React.FC = () => (
  <LiveList<TheoreticalRow>
    title="理论库存"
    subtitle="按物料汇总累计入库、累计出库与理论结存（入库 − 出库）。"
    path="/api/tnet/page/theoreticalStock"
    listKey="materials"
    totalKey="totalMaterials"
    columns={[
      { key: 'code', title: '物料编码', render: (r) => r.materialCode },
      { key: 'name', title: '物料名称', render: (r) => dash(r.materialName) },
      { key: 'in', title: '累计入库', align: 'right', render: (r) => num(r.inboundQty, 2) },
      { key: 'out', title: '累计出库', align: 'right', render: (r) => num(r.outboundQty, 2) },
      {
        key: 'stock',
        title: '理论结存',
        align: 'right',
        render: (r) =>
          r.theoreticalStock < 0 ? (
            <span style={{ color: 'var(--danger)' }}>{num(r.theoreticalStock, 2)}</span>
          ) : (
            num(r.theoreticalStock, 2)
          ),
      },
    ]}
    note="理论结存为负说明出库累计大于入库累计（老系统存在先出后入、单据补录），不是计算错误，按原值展示。"
  />
);

/* ------------------------------------------------------------------ */
/* 3. 物料耗用：按物料汇总领用量、出库次数、涉及部门、最后领用时间          */
/* ------------------------------------------------------------------ */
interface ConsumptionRow {
  materialCode: string;
  consumedQty: number;
  ticketCount: number;
  departmentCount: number;
  lastConsumedAt: string;
}

export const MaterialConsumptionLivePage: React.FC = () => (
  <LiveList<ConsumptionRow>
    title="物料耗用"
    subtitle="按物料汇总领用重量、出库单据次数与涉及部门。"
    path="/api/tnet/page/material-consumption"
    listKey="items"
    columns={[
      { key: 'code', title: '物料编码', render: (r) => r.materialCode },
      { key: 'qty', title: '领用量', align: 'right', render: (r) => num(r.consumedQty, 2) },
      { key: 'tickets', title: '出库次数', align: 'right', render: (r) => r.ticketCount },
      { key: 'dept', title: '涉及部门', align: 'right', render: (r) => r.departmentCount },
      { key: 'last', title: '最近领用', render: (r) => dash(r.lastConsumedAt) },
    ]}
    note="口径：老库没有「工单耗用」的逐单归集，只有材料出库明细按物料汇总，因此不展示工单数。"
  />
);

/* ------------------------------------------------------------------ */
/* 4. 仓储任务路由：入库/出库单据待办                                     */
/* ------------------------------------------------------------------ */
interface TaskRow {
  id: string;
  taskType: string;
  documentNo: string;
  partyCode: string;
  departmentCode: string;
  amount: number;
  occurredOn: string;
  statusRaw: string;
  done: boolean;
}

const TASK_TYPE_LABEL: Record<string, string> = {
  inbound: '入库',
  outbound: '出库',
  delivery: '发货',
};

const TASK_DOMAINS = [
  { key: 'all', label: '全部' },
  { key: 'inbound', label: '入库待办' },
  { key: 'outbound', label: '出库待办' },
] as const;

export const WarehouseTaskRouteLivePage: React.FC = () => {
  const [domain, setDomain] = React.useState<'all' | 'inbound' | 'outbound'>('all');
  return (
    <div className="live-tabs-host">
      <div className="live-tabs" role="tablist" aria-label="仓储任务域">
        {TASK_DOMAINS.map((d) => (
          <button
            key={d.key}
            type="button"
            role="tab"
            aria-selected={domain === d.key}
            className={domain === d.key ? 'live-tab is-active' : 'live-tab'}
            onClick={() => setDomain(d.key)}
          >
            {d.label}
          </button>
        ))}
      </div>
      {/* key={domain} 让切换域时重置到第 1 页，避免停在越界页 */}
      <LiveList<TaskRow>
        key={domain}
        title="仓储任务路由"
        subtitle="入库待办来自入库单头，出库待办按出库单头+领用部门聚合；两侧单据量分别为 4,610 与 8,482。"
        path="/api/tnet/page/warehouseTaskRoute"
        query={{ domain }}
        listKey="items"
        columns={[
          { key: 'doc', title: '单据号', render: (r) => r.documentNo },
          { key: 'type', title: '类型', render: (r) => TASK_TYPE_LABEL[r.taskType] ?? dash(r.taskType) },
          { key: 'party', title: '往来/部门', render: (r) => dash(r.partyCode || r.departmentCode) },
          { key: 'amount', title: '金额', align: 'right', render: (r) => (r.amount ? num(r.amount, 2) : '—') },
          { key: 'date', title: '发生日期', render: (r) => dash(String(r.occurredOn).slice(0, 10)) },
          { key: 'status', title: '单据状态', render: (r) => `原始码 ${dash(r.statusRaw)}` },
          {
            key: 'done',
            title: '完成',
            render: (r) => (r.done ? <span className="badge success">已完成</span> : <span className="badge">进行中</span>),
          },
        ]}
        note="单据状态是老系统原始码值：入库侧 jzzt/rkdzt 无字典；出库侧 cklx 有字典（01 生产领用 / 02 盘亏 / 03 报废 / 04 转卖 / 05 部门领用 / 06 部门调拨）。页面统一按原码展示，未做猜测翻译。"
      />
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 5. 库位主数据：库位编码/名称/所属仓库/行列区间/启用状态                 */
/* ------------------------------------------------------------------ */
interface LocationRow {
  id: string;
  code: string;
  name: string;
  storeName: string;
  startRow: number;
  endRow: number;
  startCol: number;
  endCol: number;
  enabled: boolean;
  source: string;
}

export const LocationMasterLivePage: React.FC = () => (
  <LiveList<LocationRow>
    title="库位主数据"
    subtitle="库位编码、所属仓库与货架行列区间；来源标记 legacy 表示由老系统迁移。"
    path="/api/tnet/page/locationMaster/list"
    listKey="items"
    columns={[
      { key: 'code', title: '库位编码', render: (r) => r.code },
      { key: 'name', title: '名称', render: (r) => r.name },
      { key: 'store', title: '所属仓库', render: (r) => dash(r.storeName) },
      {
        key: 'rows',
        title: '行区间',
        align: 'right',
        render: (r) => (r.startRow === r.endRow ? String(r.startRow) : `${r.startRow}–${r.endRow}`),
      },
      {
        key: 'cols',
        title: '列区间',
        align: 'right',
        render: (r) => (r.startCol === r.endCol ? String(r.startCol) : `${r.startCol}–${r.endCol}`),
      },
      {
        key: 'enabled',
        title: '状态',
        render: (r) =>
          r.enabled ? <span className="badge success">启用</span> : <span className="badge danger">停用</span>,
      },
      { key: 'src', title: '来源', render: (r) => dash(r.source) },
    ]}
    note="老库库位没有「库区/更新时间」字段，故不展示该两列；行列区间即货架坐标。"
  />
);
