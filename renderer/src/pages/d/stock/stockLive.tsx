/**
 * 库存域真数据页面（Live）
 *
 * 这 5 个页面原来都按视觉原型的数据假设写，字段名/信封/粒度与服务端不一致；
 * 强行改原组件会砸掉既有导出与测试，所以新增 Live 层，路由指向 Live，原代码不动。
 *
 * 口径纪律：服务端没给的字段不显示、不猜测；认不出的原值直接展示（如 statusRaw='01'）。
 */
import React from 'react';
import { LiveList } from '../../../components/LiveList.js';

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
    eyebrow="库存总览"
    title="库存总览"
    lead="按 SKU 汇总的是账面在库量，不是「能用多少」。占用、待检、在外都要另外扣——只看这一列会高估可用。"
tabs={[
        { label: '库存总览', path: '/stock/inventory', current: true },
        { label: '理论库存', path: '/stock/theoretical' },
        { label: '物料耗用', path: '/stock/material-consumption' },
        { label: '仓储任务路线', path: '/stock/warehouse-task-route' },
        { label: '库位主数据', path: '/stock/location-master' },
    ]}
    steps={[
          { title: '到货暂收', owner: '收货岗' },
          { title: '检验判定', owner: '质检' },
          { title: '上架入库', owner: '仓库' },
          { title: '领用出库', owner: '仓库', state: 'current' },
          { title: '发货出库', owner: '仓库' },
        ]}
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
    note="口径：现有系统只到「SKU 级在库数量」，没有批次/库位级的实时库存余额；批次维度见入库明细与物料批次表。"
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
    eyebrow="理论库存"
    title="理论库存"
    lead="理论库存 = 累计入库 − 累计出库，是推算值。负数说明出库记多了或入库漏记，是追查线索，不是账面余额。"
tabs={[
        { label: '库存总览', path: '/stock/inventory' },
        { label: '理论库存', path: '/stock/theoretical', current: true },
        { label: '物料耗用', path: '/stock/material-consumption' },
        { label: '仓储任务路线', path: '/stock/warehouse-task-route' },
        { label: '库位主数据', path: '/stock/location-master' },
    ]}
    steps={[
          { title: '到货暂收', owner: '收货岗' },
          { title: '检验判定', owner: '质检' },
          { title: '上架入库', owner: '仓库' },
          { title: '领用出库', owner: '仓库', state: 'current' },
          { title: '发货出库', owner: '仓库' },
        ]}
    subtitle="按物料汇总累计入库、累计出库与理论结存（入库 − 出库）。"
    chainLinks={[
      { href: '#/page/inventory', label: '← 去库存作业看实际占用' },
      { href: '#/page/stocktake', label: '差异追查：去截点盘点 →' },
    ]}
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
    note="理论结存为负说明出库累计大于入库累计（现有系统存在先出后入、单据补录），不是计算错误，按原值展示。"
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
    eyebrow="物料耗用"
    title="物料耗用"
    lead="耗用按实际领用算，不按 BOM 倒推。倒推会把损耗抹平，永远查不出超耗。"
tabs={[
        { label: '库存总览', path: '/stock/inventory' },
        { label: '理论库存', path: '/stock/theoretical' },
        { label: '物料耗用', path: '/stock/material-consumption', current: true },
        { label: '仓储任务路线', path: '/stock/warehouse-task-route' },
        { label: '库位主数据', path: '/stock/location-master' },
    ]}
    steps={[
          { title: '到货暂收', owner: '收货岗' },
          { title: '检验判定', owner: '质检' },
          { title: '上架入库', owner: '仓库' },
          { title: '领用出库', owner: '仓库', state: 'current' },
          { title: '发货出库', owner: '仓库' },
        ]}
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
    note="口径：现有数据没有「工单耗用」的逐单归集，只有材料出库明细按物料汇总，因此不展示工单数。"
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
        eyebrow="仓储任务路由"
    title="仓储任务路由"
    lead="入库待办与出库待办是两套单据。看任务先找没人接的，再看完没完成的——任务完成不等于账做完。"
tabs={[
        { label: '库存总览', path: '/stock/inventory' },
        { label: '理论库存', path: '/stock/theoretical' },
        { label: '物料耗用', path: '/stock/material-consumption' },
        { label: '仓储任务路线', path: '/stock/warehouse-task-route', current: true },
        { label: '库位主数据', path: '/stock/location-master' },
    ]}
    steps={[
          { title: '到货暂收', owner: '收货岗' },
          { title: '检验判定', owner: '质检' },
          { title: '上架入库', owner: '仓库' },
          { title: '领用出库', owner: '仓库', state: 'current' },
          { title: '发货出库', owner: '仓库' },
        ]}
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
        note="单据状态是现有系统原始码值：入库侧 jzzt/rkdzt 无字典；出库侧 cklx 有字典（01 生产领用 / 02 盘亏 / 03 报废 / 04 转卖 / 05 部门领用 / 06 部门调拨）。页面统一按原码展示，未做猜测翻译。"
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
    eyebrow="库位主数据"
    title="库位主数据"
    lead="库位是「这支料落在哪个架子上」。停用库位前要清空：停用但还有料，就成了找不到位置的库存。"
tabs={[
        { label: '库存总览', path: '/stock/inventory' },
        { label: '理论库存', path: '/stock/theoretical' },
        { label: '物料耗用', path: '/stock/material-consumption' },
        { label: '仓储任务路线', path: '/stock/warehouse-task-route' },
        { label: '库位主数据', path: '/stock/location-master', current: true },
    ]}
    steps={[
          { title: '到货暂收', owner: '收货岗' },
          { title: '检验判定', owner: '质检' },
          { title: '上架入库', owner: '仓库' },
          { title: '领用出库', owner: '仓库', state: 'current' },
          { title: '发货出库', owner: '仓库' },
        ]}
    subtitle="库位编码、所属仓库与货架行列区间；来源标记 legacy 表示由现有系统迁移。"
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
    note="现有数据库位没有「库区/更新时间」字段，故不展示该两列；行列区间即货架坐标。"
  />
);
