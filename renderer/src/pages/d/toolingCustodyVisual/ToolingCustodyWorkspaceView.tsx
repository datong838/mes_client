// 模具借还与位置交接（N21 / MOLD-02）纯展示视图。
// 数据全部由容器从真实端点读取后传入；本组件不发请求、不落库、不编默认值。
import React from 'react';
import NodeStepper, { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import Pager from '../../../components/visualShared/Pager';
import type {
  CustodyHandoffRecord,
  HandoffListStub,
  MoldCustodyItem,
  MoldCustodyResponse,
  MoldCustodyViewFilter,
  MoldTrialSummary,
} from './toolingCustodyApi';

export type CustodyTab = 'tasks' | 'legs' | 'records';
export type TaskTypeFilter = 'all' | 'borrow' | 'return' | 'repair';

export interface ToolingCustodyViewProps {
  tab: CustodyTab;
  onTabChange: (tab: CustodyTab) => void;
  custody: MoldCustodyResponse | null;
  handovers: HandoffListStub | null;
  moldHandoffs: HandoffListStub | null;
  trial: MoldTrialSummary | null;
  loading: boolean;
  error: string | null;
  onReload: () => void;
  legacyPage: number;
  onLegacyPageChange: (page: number) => void;
  legacyFilter: MoldCustodyViewFilter;
  onLegacyFilterChange: (view: MoldCustodyViewFilter) => void;
  legacyCustomer: string;
  onLegacyCustomerChange: (code: string) => void;
  legacyKeyword: string;
  onLegacyKeywordChange: (keyword: string) => void;
  selectedLegacyId: string | null;
  onSelectLegacy: (id: string) => void;
  onExportLegacy: () => void;
  drawerOpen: boolean;
  onDrawerOpenChange: (open: boolean) => void;
}

export const CUSTODY_LEGACY_PAGE_SIZE = 20;

export const CUSTODY_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '核模具定义与验收', hint: '定义 · 试模验收 · 技术资格', state: 'done', route: '/page/tooling' },
  { no: 2, label: '核借还与现场交接', hint: '筹备 → 发出 → 本人受领 → 位置', state: 'current', route: '/page/tooling-custody' },
  { no: 3, label: '核使用维修与复用', hint: '资格 · 占用 · 寿命 · 维护', state: 'todo', route: '/page/tooling-lifecycle' },
];

export const CUSTODY_ROLES = ['筹备岗', '发出经手人', '受领本人', '管理员（只读）'] as const;

export const TASK_TYPE_LABEL: Record<TaskTypeFilter, string> = {
  all: '全部类型',
  borrow: '借出',
  return: '归还',
  repair: '返修',
};

export const LEGACY_VIEW_LABEL: Record<MoldCustodyViewFilter, string> = {
  all: '全部',
  customer: '客户设变',
  quality: '质量返修',
  open: '未回厂',
};

export const LEG_WORKFLOW = ['筹备', '实际发出', '本人受领', '位置核对', '关闭'] as const;

export const TASK_STAT_LABELS: Array<{ key: 'prepared' | 'dispatched' | 'received' | 'done'; label: string }> = [
  { key: 'prepared', label: '待筹备' },
  { key: 'dispatched', label: '待发出' },
  { key: 'received', label: '待本人受领' },
  { key: 'done', label: '已完成' },
];

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '—';
  return value.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

export function formatMoney(value: number): string {
  if (!Number.isFinite(value)) return '—';
  return value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function categoryLabel(category: string): string {
  if (category === 'customer') return '客户设变';
  if (category === 'quality') return '质量返修';
  if (category === 'other') return '其他变更';
  return category || '—';
}

export function legacyStatusText(item: Pick<MoldCustodyItem, 'isOpen'>): string {
  return item.isOpen ? '未回厂' : '已回厂';
}

export function combinedTaskTotal(handovers: HandoffListStub | null, moldHandoffs: HandoffListStub | null): number {
  return (handovers?.total ?? 0) + (moldHandoffs?.total ?? 0);
}

export function countHandoffStatuses(
  handovers: HandoffListStub | null,
  moldHandoffs: HandoffListStub | null,
): { prepared: number; dispatched: number; received: number; done: number } {
  const all: CustodyHandoffRecord[] = [...(handovers?.items ?? []), ...(moldHandoffs?.items ?? [])];
  const has = (status: string, allowed: string[]) => allowed.includes(status);
  return {
    prepared: all.filter((it) => has(it.status, ['prepared', 'PREPARED', 'pending', 'PENDING'])).length,
    dispatched: all.filter((it) => has(it.status, ['dispatched', 'DISPATCHED'])).length,
    received: all.filter((it) => has(it.status, ['received', 'RECEIVED'])).length,
    done: all.filter((it) => has(it.status, ['closed', 'CLOSED', 'done', 'DONE'])).length,
  };
}

export function legacyViewCount(custody: MoldCustodyResponse | null, view: MoldCustodyViewFilter): number {
  if (!custody) return 0;
  if (view === 'customer') return custody.summary.customerCount;
  if (view === 'quality') return custody.summary.qualityCount;
  if (view === 'open') return custody.summary.openCount;
  return custody.summary.total;
}

const LEGACY_CSV_HEADER = ['单据号', '模具', '品名', '客户', '外协单位', '原因', '分类', '发出日', '回厂日', '费用（元）', '状态'];

export function legacyCsv(items: MoldCustodyItem[]): string {
  const escape = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const rows = items.map((it) =>
    [
      it.docNo,
      it.moldCode,
      it.moldName || it.profileName,
      it.customerName || it.customerCode,
      it.supplierName || it.supplierCode,
      it.reason,
      categoryLabel(it.category),
      it.sentAt,
      it.finishedAt || '（未回厂）',
      it.amount.toFixed(2),
      legacyStatusText(it),
    ]
      .map(escape)
      .join(','),
  );
  return [LEGACY_CSV_HEADER.join(','), ...rows].join('\n');
}

function selectedLegacyOf(custody: MoldCustodyResponse | null, id: string | null): MoldCustodyItem | null {
  if (!custody) return null;
  return custody.items.find((it) => it.id === id) ?? custody.items[0] ?? null;
}

export default function ToolingCustodyWorkspaceView(props: ToolingCustodyViewProps) {
  const {
    tab,
    onTabChange,
    custody,
    handovers,
    moldHandoffs,
    trial,
    loading,
    error,
    onReload,
    legacyPage,
    onLegacyPageChange,
    legacyFilter,
    onLegacyFilterChange,
    legacyCustomer,
    onLegacyCustomerChange,
    legacyKeyword,
    onLegacyKeywordChange,
    selectedLegacyId,
    onSelectLegacy,
    onExportLegacy,
    drawerOpen,
    onDrawerOpenChange,
  } = props;

  const items = custody?.items ?? [];
  const summary = custody?.summary ?? null;
  const selected = selectedLegacyOf(custody, selectedLegacyId);
  const taskTotal = combinedTaskTotal(handovers, moldHandoffs);
  const taskStats = countHandoffStatuses(handovers, moldHandoffs);
  const pendingCount = custody?.newHandoffs ?? 0;
  const legacyTotal = custody?.total ?? 0;
  const legacyPages = Math.max(1, Math.ceil(legacyTotal / CUSTODY_LEGACY_PAGE_SIZE));
  const moldTotal = trial ? formatNumber(trial.summary.molds) : '—';
  const acceptances = trial ? trial.summary.acceptances : null;
  const hasLegacyFilter = legacyFilter !== 'all' || legacyCustomer !== '' || legacyKeyword !== '';
  const reasonTop = custody?.reasonStats.slice(0, 5) ?? [];

  return (
    <div className="tcp-page compact-stack">
      <NodeStepper
        steps={CUSTODY_NODE_STEPS}
        goal="模具定义与技术验收 → 借还与位置交接 → 使用、维修与受控复用"
        currentHint="本页办理模具借还与位置交接：先把筹备建单、发出与受领两条实际腿、当前位置与老库只读对照分清"
      />

      <header className="compact-surface compact-stack tcp-head">
        <div className="compact-head">
          <div className="tcp-title">
            <p className="tcp-kicker">模具与工装 · MOLD-02 · N21</p>
            <h1>模具借还与位置交接</h1>
          </div>
          <div className="compact-row tcp-head-actions">
            <a className="tcp-link" href="#/page/tooling">
              模具定义与技术验收
            </a>
            <a className="tcp-link" href="#/page/tooling-lifecycle">
              使用、维修与受控复用
            </a>
            <button type="button" className="button" onClick={() => onDrawerOpenChange(true)}>
              口径与来源
            </button>
          </div>
        </div>
        <div className="tcp-stats">
          <div className="tcp-stat">
            <small>模具台账</small>
            <strong>{moldTotal}</strong>
            <span>模具主档 · 验收记录 {acceptances === null ? '—' : formatNumber(acceptances)} 条</span>
          </div>
          <div className="tcp-stat">
            <small>老库进出</small>
            <strong>{custody ? formatNumber(legacyTotal) : '—'}</strong>
            <span>
              {summary
                ? `${formatNumber(summary.molds)} 副模具 · ${formatNumber(summary.parties)} 家外协 · 仅作历史参考`
                : '仅作历史参考，不直接当交接任务'}
            </span>
          </div>
          <div className="tcp-stat">
            <small>保管任务</small>
            <strong>{handovers && moldHandoffs ? formatNumber(taskTotal) : '—'}</strong>
            <span>
              交接单 {handovers ? formatNumber(handovers.total) : '—'} · 模具交接 {moldHandoffs ? formatNumber(moldHandoffs.total) : '—'}
            </span>
          </div>
          <div className="tcp-stat">
            <small>待办</small>
            <strong>{custody ? formatNumber(pendingCount) : '—'}</strong>
            <span>新登记待接收 · 待筹备 / 待发出 / 待受领 {taskTotal > 0 ? taskTotal : 0}</span>
          </div>
        </div>
        <p className="compact-muted">
          保管交接表（transfer / event / control）当前 {handovers && moldHandoffs ? formatNumber(taskTotal) : '—'} 条，库里全 0；老库进出{' '}
          {custody ? formatNumber(legacyTotal) : '—'} 条
          {summary ? `（${formatNumber(summary.molds)} 副模具 / ${formatNumber(summary.linkedCustomers)} 家客户 / 费用 ${formatMoney(summary.amountTotal)} 元 / 未回厂 ${summary.openCount} 条）` : ''}
          是带金额、客户设变、质量返修的外发加工进出记录，缺交接人字段，不是两条腿交接事实（只读参考，不冒充）。需 MOLD-01 验收授资格后由筹备岗建单。
        </p>
      </header>

      <div className="compact-tabs tcp-tabs" role="tablist" aria-label="模具保管交接分区">
        <button type="button" role="tab" aria-selected={tab === 'tasks'} onClick={() => onTabChange('tasks')}>
          ① 保管任务（筹备 / 新建）
        </button>
        <button type="button" role="tab" aria-selected={tab === 'legs'} onClick={() => onTabChange('legs')}>
          ② 发出与受领（两条实际腿）
        </button>
        <button type="button" role="tab" aria-selected={tab === 'records'} onClick={() => onTabChange('records')}>
          ③ 位置与纠正（当前位置 / 老库只读对照）
        </button>
      </div>

      {error ? (
        <section className="compact-surface tcp-error" role="alert">
          <strong>模具保管数据读取失败</strong>
          <p>{error}</p>
          <button type="button" className="button" onClick={onReload}>
            重新读取
          </button>
        </section>
      ) : null}

      {tab === 'tasks' ? (
        <div className="tcp-two-col">
          <section className="compact-surface compact-stack" aria-label="保管交接任务">
            <div className="compact-head">
              <h3>保管交接任务</h3>
              <span className="compact-count">{formatNumber(taskTotal)} 条</span>
            </div>
            <div className="tcp-roles" aria-label="相关岗位">
              <span className="tcp-role-label">身份</span>
              {CUSTODY_ROLES.map((role) => (
                <span className="tcp-role" key={role}>
                  {role}
                </span>
              ))}
            </div>
            <div className="compact-row tcp-filters">
              <span className="tcp-filter-label">类型</span>
              {(Object.keys(TASK_TYPE_LABEL) as TaskTypeFilter[]).map((key) => (
                <button key={key} type="button" className="tcp-chip is-active" aria-pressed={key === 'all'} disabled>
                  {TASK_TYPE_LABEL[key]}（0）
                </button>
              ))}
              <span className="tcp-spacer" />
              <button type="button" className="button" onClick={() => onTabChange('legs')}>
                ＋ 筹备交接
              </button>
            </div>
            {loading && taskTotal === 0 && !custody ? (
              <p className="tcp-state">正在读取保管交接任务…</p>
            ) : taskTotal === 0 ? (
              <div className="tcp-empty">
                <p>
                  暂无保管交接任务：保管控制在库里 0 条（transfer / event / control 全 0）；已读交接单{' '}
                  {handovers ? formatNumber(handovers.total) : '—'} 条（tooling/handovers）+ 模具交接{' '}
                  {moldHandoffs ? formatNumber(moldHandoffs.total) : '—'} 条（mold/handoff/list）。需 MOLD-01 验收授资格后由筹备岗建单。
                </p>
                <button type="button" className="button" onClick={onReload} disabled={loading}>
                  刷新
                </button>
              </div>
            ) : (
              <div className="tcp-table-scroll" role="region" aria-label="保管交接任务" tabIndex={0}>
                <table className="compact-dense" data-no-pager>
                  <thead>
                    <tr>
                      <th>任务号</th>
                      <th>模具</th>
                      <th>类型</th>
                      <th>当前位置</th>
                      <th>筹备岗</th>
                      <th>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...(handovers?.items ?? []), ...(moldHandoffs?.items ?? [])].map((it) => (
                      <tr key={it.id}>
                        <th scope="row">{it.id}</th>
                        <td>{it.moldCode || '—'}</td>
                        <td>—</td>
                        <td>—</td>
                        <td>—</td>
                        <td>
                          <span className="tcp-badge is-pending">{it.status || '待办理'}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="compact-muted">
              流程：筹备建 transfer → 发出经手人登记 dispatch → 接收本人确认 receive（两条实际腿）→ 写当前位置 / 版本。取消未发出、纠正与核对追加记录，不重演运输。
            </p>
          </section>

          <aside className="compact-surface compact-stack" aria-label="交接办理">
            <div className="compact-head">
              <h3>交接办理 · 新建</h3>
              <span className="compact-count">任务号待生成</span>
            </div>
            <div className="tcp-form">
              <label className="tcp-field">
                模具
                <select disabled aria-label="模具">
                  <option>暂无可用模具（MOLD-01 验收 0 条）</option>
                </select>
              </label>
              <label className="tcp-field">
                类型
                <select disabled aria-label="类型">
                  <option>借出</option>
                  <option>归还</option>
                  <option>返修</option>
                </select>
              </label>
              <label className="tcp-field">
                当前保管
                <input type="text" value="筹备岗 · 模具筹备岗" readOnly disabled aria-label="当前保管" />
              </label>
              <label className="tcp-field">
                筹备岗
                <input type="text" value="模具筹备岗" readOnly disabled aria-label="筹备岗" />
              </label>
              <label className="tcp-field tcp-wide">
                接收方
                <input type="text" value="" placeholder="接收方待业务定岗" readOnly disabled aria-label="接收方" />
              </label>
            </div>
            <div className="tcp-actions">
              <button type="button" className="button" disabled title="保管交接记录尚未开放，暂不能存草稿">
                存草稿
              </button>
              <button type="button" className="button primary" disabled title="保管交接记录尚未开放，暂不能提交筹备">
                提交筹备
              </button>
            </div>
            <p className="tcp-note">
              保管交接表（transfer / event / control）当前 0 行，且模具验收记录 0 条（模具主档全部待资格）；存草稿、提交筹备与后续两条实际腿需服务端校验、幂等与版本，暂不能在本页落库。岗位与时限无真源，留空待业务确认。
            </p>
            <div className="tcp-task-stats">
              {TASK_STAT_LABELS.map((s) => (
                <div className="tcp-task-stat" key={s.key}>
                  <small>{s.label}</small>
                  <strong>{formatNumber(taskStats[s.key])}</strong>
                </div>
              ))}
            </div>
            <div className="compact-row tcp-jump-row">
              <button type="button" className="button" onClick={() => onTabChange('legs')}>
                去发出与受领
              </button>
              <button type="button" className="button" onClick={() => onTabChange('records')}>
                看位置与老库对照
              </button>
            </div>
          </aside>
        </div>
      ) : null}

      {tab === 'legs' ? (
        <div className="tcp-two-col tcp-legs-layout">
          <section className="compact-surface compact-stack" aria-label="发出与受领办理">
            <div className="compact-head">
              <h3>发出与受领 · 两条实际腿</h3>
              <span className="compact-count">任务 {formatNumber(taskTotal)} 条</span>
            </div>
            <ol className="tcp-workflow" aria-label="交接五步">
              {LEG_WORKFLOW.map((step, index) => (
                <li key={step} className="tcp-wf-step">
                  <span className="tcp-wf-no">{index + 1}</span>
                  <strong>{step}</strong>
                </li>
              ))}
            </ol>
            <div className="compact-row tcp-legs-rule">
              <span className="tcp-rule-chip">发出（经手人登记）→ 受领（本人确认）</span>
              <span className="tcp-rule-chip">纠正追加，不重演运输</span>
            </div>
            <div className="tcp-table-scroll" role="region" aria-label="保管交接任务办理" tabIndex={0}>
              <table className="compact-dense tcp-legs-table" data-no-pager>
                <thead>
                  <tr>
                    <th>任务号</th>
                    <th>模具</th>
                    <th>实际发出（经手人 / 时间）</th>
                    <th>实际受领（本人 / 时间）</th>
                    <th>位置</th>
                    <th>状态</th>
                  </tr>
                </thead>
                <tbody>
                  {taskTotal === 0 ? (
                    <tr className="tcp-empty-row">
                      <td colSpan={6}>（暂无）尚无可办理的保管交接任务；筹备建单后由发出经手人登记实际发出、接收本人确认实际受领。</td>
                    </tr>
                  ) : (
                    [...(handovers?.items ?? []), ...(moldHandoffs?.items ?? [])].map((it) => (
                      <tr key={it.id}>
                        <th scope="row">{it.id}</th>
                        <td>{it.moldCode || '—'}</td>
                        <td>—</td>
                        <td>—</td>
                        <td>—</td>
                        <td>
                          <span className="tcp-badge is-pending">{it.status || '待办理'}</span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="tcp-actions">
              <button type="button" className="button" disabled title="保管交接记录尚未开放，暂不能登记实际发出">
                登记实际发出
              </button>
              <button type="button" className="button primary" disabled title="保管交接记录尚未开放，暂不能确认本人受领">
                本人受领确认
              </button>
              <span className="tcp-action-rule">规则：角色切换、AI 或管理员不能替本人确认</span>
            </div>
            <p className="tcp-note">
              发出腿落 custody_dispatched，受领腿落 custody_received，随后更新当前位置与版本；两类事件分别由发出经手人与接收本人确认，当前流转记录 0 条，暂不能在本页办理，办理后回本页读回。
            </p>
            <div className="compact-row tcp-jump-row">
              <button type="button" className="button" onClick={() => onTabChange('tasks')}>
                回筹备建单
              </button>
              <button type="button" className="button" onClick={() => onTabChange('records')}>
                去位置与纠正
              </button>
              <button type="button" className="button" onClick={onReload} disabled={loading}>
                刷新
              </button>
            </div>
          </section>

          <aside className="compact-surface compact-stack" aria-label="两条实际腿说明">
            <div className="compact-head">
              <h3>任务状态分布</h3>
              <span className="compact-count">交接单 + 模具交接</span>
            </div>
            <div className="tcp-task-stats">
              {TASK_STAT_LABELS.map((s) => (
                <div className="tcp-task-stat" key={s.key}>
                  <small>{s.label}</small>
                  <strong>{formatNumber(taskStats[s.key])}</strong>
                </div>
              ))}
            </div>
            <dl className="tcp-fields">
              <div>
                <dt>交接单来源</dt>
                <dd>tooling/handovers 已读 {handovers ? formatNumber(handovers.total) : '—'} 条</dd>
              </div>
              <div>
                <dt>模具交接来源</dt>
                <dd>mold/handoff/list 已读 {moldHandoffs ? formatNumber(moldHandoffs.total) : '—'} 条</dd>
              </div>
              <div>
                <dt>新登记待接收</dt>
                <dd>{custody ? formatNumber(custody.newHandoffs) : '—'} 条（mold-custody newHandoffs）</dd>
              </div>
              <div>
                <dt>交接时限</dt>
                <dd>无真源，留空待业务确认</dd>
              </div>
              <div>
                <dt>本人受领确认</dt>
                <dd>服务端强制本人确认；角色切换 / AI / 管理员不可代签</dd>
              </div>
              <div>
                <dt>下一节点</dt>
                <dd>使用、维修与受控复用（MOLD-03）另办</dd>
              </div>
            </dl>
            <div className="compact-row tcp-jump-row">
              <a className="tcp-link" href="#/page/tooling-lifecycle">
                去 MOLD-03 使用与维修
              </a>
            </div>
          </aside>
        </div>
      ) : null}

      {tab === 'records' ? (
        <div className="compact-stack">
          <div className="tcp-two-col">
            <section className="compact-surface compact-stack" aria-label="当前位置">
              <div className="compact-head">
                <h3>当前位置 · 按模具</h3>
                <span className="compact-count">保管控制 0 条</span>
              </div>
              <div className="compact-row tcp-filters">
                <label className="tcp-select-label">
                  模具编号
                  <input
                    type="text"
                    className="tcp-input"
                    value=""
                    placeholder="保管控制 0 条，暂无位置可查"
                    readOnly
                    disabled
                    aria-label="按模具编号查当前位置"
                  />
                </label>
                <span className="tcp-spacer" />
                <button type="button" className="button" onClick={onReload} disabled={loading}>
                  刷新
                </button>
              </div>
              <div className="tcp-empty">
                <p>暂无位置记录（保管控制 0 条；MOLD-01 验收后建立当前位置、保管经手人与版本）。</p>
              </div>
              <p className="compact-muted">
                当前位置来自保管控制表（control / head / version），只由发出与受领两条实际腿写入，本页不手工填位置。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="原记录纠正">
              <div className="compact-head">
                <h3>原记录纠正</h3>
                <span className="compact-count">追加，不重演运输</span>
              </div>
              <div className="tcp-form">
                <label className="tcp-field">
                  纠正类型
                  <select disabled aria-label="纠正类型">
                    <option>位置补录</option>
                    <option>经手人更正</option>
                  </select>
                </label>
                <label className="tcp-field">
                  原记录
                  <select disabled aria-label="原记录">
                    <option>— 暂无原记录</option>
                  </select>
                </label>
                <label className="tcp-field tcp-wide">
                  依据
                  <input type="text" value="" placeholder="纠正依据（正式记录开放后填写）" readOnly disabled aria-label="依据" />
                </label>
              </div>
              <div className="tcp-actions">
                <button type="button" className="button primary" disabled title="保管交接记录尚未开放，暂不能提交纠正">
                  提交纠正
                </button>
                <span className="tcp-action-rule">纠正追加 custody_corrected / custody_reconciled，不重演运输</span>
              </div>
              <p className="tcp-note">
                原记录纠正与位置核对由纠正 / 核对岗办理：追加记录并保留原结果，不改写历史；当前交接流转记录 0 条，暂不能在本页办理。
              </p>
            </section>
          </div>

          <section className="compact-surface compact-stack" aria-label="老库进出只读对照">
            <div className="compact-head">
              <h3>老库进出（只读对照）</h3>
              <span className="compact-count">
                共 {custody ? formatNumber(legacyTotal) : '—'} 条 · 本页 {items.length} 条
              </span>
            </div>
            {summary ? (
              <div className="tcp-summary-strip" aria-label="老库进出汇总">
                <span className="tcp-summary-chip">模具 {formatNumber(summary.molds)} 副</span>
                <span className="tcp-summary-chip">客户 {formatNumber(summary.linkedCustomers)} 家</span>
                <span className="tcp-summary-chip">外协 {formatNumber(summary.parties)} 家</span>
                <span className="tcp-summary-chip">费用合计 {formatMoney(summary.amountTotal)} 元</span>
                <span className="tcp-summary-chip">客户设变 {formatNumber(summary.customerCount)} 条 / {formatMoney(summary.customerAmount)} 元</span>
                <span className="tcp-summary-chip">质量返修 {formatNumber(summary.qualityCount)} 条 / {formatMoney(summary.qualityAmount)} 元</span>
                <span className="tcp-summary-chip">未回厂 {formatNumber(summary.openCount)} 条</span>
                <span className="tcp-summary-chip">
                  区间 {summary.dateRange || '—'} · 客户归集 {formatNumber(summary.attributed)} / {formatNumber(summary.total)}
                </span>
              </div>
            ) : null}
            <div className="compact-row tcp-filters">
              <span className="tcp-filter-label">视图</span>
              {(Object.keys(LEGACY_VIEW_LABEL) as MoldCustodyViewFilter[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  className={`tcp-chip${legacyFilter === key ? ' is-active' : ''}`}
                  aria-pressed={legacyFilter === key}
                  onClick={() => onLegacyFilterChange(key)}
                >
                  {LEGACY_VIEW_LABEL[key]}（{formatNumber(legacyViewCount(custody, key))}）
                </button>
              ))}
              <label className="tcp-select-label">
                客户
                <select
                  className="tcp-select"
                  value={legacyCustomer}
                  onChange={(e) => onLegacyCustomerChange(e.target.value)}
                  aria-label="按客户筛选老库进出"
                >
                  <option value="">全部客户</option>
                  {(custody?.customerOptions ?? []).map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.name || opt.code}
                    </option>
                  ))}
                </select>
              </label>
              <form
                className="tcp-search"
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  onLegacyKeywordChange(String(fd.get('keyword') ?? '').trim());
                }}
              >
                <input
                  type="text"
                  name="keyword"
                  className="tcp-input"
                  defaultValue={legacyKeyword}
                  placeholder="单据号 / 模具 / 品名 / 客户 / 外协 / 原因"
                  aria-label="搜索老库进出"
                />
                <button type="submit" className="button">
                  查询
                </button>
              </form>
              <button type="button" className="button" onClick={onExportLegacy} disabled={items.length === 0}>
                导出本页
              </button>
              {hasLegacyFilter ? (
                <button
                  type="button"
                  className="button"
                  onClick={() => {
                    onLegacyFilterChange('all');
                    onLegacyCustomerChange('');
                    onLegacyKeywordChange('');
                  }}
                >
                  清除筛选
                </button>
              ) : null}
            </div>
            {error ? null : items.length === 0 ? (
              <div className="tcp-empty">
                <p>
                  {loading && !custody
                    ? '正在读取老库进出…'
                    : hasLegacyFilter
                      ? `当前筛选下老库进出 0 条（全量 ${custody ? formatNumber(summary?.total ?? 0) : '—'} 条）；可清除筛选查看全部。`
                      : '尚未读到老库进出记录：请点「刷新」重新读取。'}
                </p>
                {hasLegacyFilter ? (
                  <button
                    type="button"
                    className="button"
                    onClick={() => {
                      onLegacyFilterChange('all');
                      onLegacyCustomerChange('');
                      onLegacyKeywordChange('');
                    }}
                  >
                    清除筛选
                  </button>
                ) : null}
              </div>
            ) : (
              <div className="tcp-table-scroll" role="region" aria-label="老库进出只读对照" tabIndex={0}>
                <table className="compact-dense tcp-legacy-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>单据号</th>
                      <th>模具</th>
                      <th>品名 · 型材</th>
                      <th>客户</th>
                      <th>外协单位</th>
                      <th>原因</th>
                      <th>发出 → 回厂</th>
                      <th>费用（元）</th>
                      <th>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((it) => (
                      <tr
                        key={it.id}
                        data-selected={selected?.id === it.id ? 'true' : undefined}
                        className={selected?.id === it.id ? 'is-selected' : undefined}
                        onClick={() => onSelectLegacy(it.id)}
                      >
                        <th scope="row">{it.docNo || '—'}</th>
                        <td>{it.moldCode || '—'}</td>
                        <td>
                          {it.moldName || it.profileName || '—'}
                          {it.moldModel ? <small>{it.moldModel}</small> : null}
                        </td>
                        <td>{it.customerName || it.customerCode || '—'}</td>
                        <td title={it.supplierName}>{it.supplierName || it.supplierCode || '—'}</td>
                        <td>
                          {it.reason}
                          <small>{categoryLabel(it.category)}</small>
                        </td>
                        <td>
                          {it.sentAt || '—'}
                          <small>→ {it.finishedAt || '未回厂'}</small>
                        </td>
                        <td className="tcp-num">{it.hasAmount ? it.amount.toFixed(2) : '—'}</td>
                        <td>
                          <span className={`tcp-badge ${it.isOpen ? 'is-open' : 'is-done'}`}>{legacyStatusText(it)}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="compact-muted">
              老库进出记录来自历史外发加工台账，缺「交接人」字段，只有外协单位与接收人代码；原制单人与原接收人只作参考，不直接当作保管交接任务。原因按文本归类（含「客户」→ 客户设变；含 不良/断裂/磨损/维修/返修 → 质量返修；其余 → 其他变更），方向值域无字典，不用于判出入。
            </p>
            {custody && legacyTotal > CUSTODY_LEGACY_PAGE_SIZE ? (
              <Pager
                page={legacyPage}
                pages={legacyPages}
                onChange={onLegacyPageChange}
                total={legacyTotal}
                unit="条"
                size={CUSTODY_LEGACY_PAGE_SIZE}
                label="老库进出分页"
              />
            ) : null}
            {selected ? (
              <div className="tcp-selected" aria-label="所选原记录">
                <div className="compact-head">
                  <h4>所选原记录 · 单据 {selected.docNo}</h4>
                  <span className="compact-count">{legacyStatusText(selected)}</span>
                </div>
                <dl className="tcp-field-list">
                  <div>
                    <dt>单据号</dt>
                    <dd>{selected.docNo || '—'}</dd>
                  </div>
                  <div>
                    <dt>模具</dt>
                    <dd>{selected.moldCode || '—'}</dd>
                  </div>
                  <div>
                    <dt>品名 · 型材</dt>
                    <dd>
                      {selected.moldName || selected.profileName || '—'}
                      {selected.moldModel ? ` · ${selected.moldModel}` : ''}
                    </dd>
                  </div>
                  <div>
                    <dt>客户</dt>
                    <dd>{selected.customerName || selected.customerCode || '—'}</dd>
                  </div>
                  <div>
                    <dt>外协单位</dt>
                    <dd>{selected.supplierName || selected.supplierCode || '—'}</dd>
                  </div>
                  <div>
                    <dt>原因 · 分类</dt>
                    <dd>
                      {selected.reason} · {categoryLabel(selected.category)}
                    </dd>
                  </div>
                  <div>
                    <dt>发出日</dt>
                    <dd>{selected.sentAt || '—'}</dd>
                  </div>
                  <div>
                    <dt>回厂日</dt>
                    <dd>{selected.finishedAt || '（未回厂）'}</dd>
                  </div>
                  <div>
                    <dt>费用（元）</dt>
                    <dd>{selected.hasAmount ? formatMoney(selected.amount) : '未填'}</dd>
                  </div>
                  <div>
                    <dt>原制单人 / 原接收人（参考）</dt>
                    <dd>
                      {selected.maker || '—'} / {selected.receiver || '—'}
                    </dd>
                  </div>
                </dl>
                <p className="compact-muted">
                  原制单人与原接收人只作历史参考，不构成两条腿交接事实；单据来源 {selected.source || '老库进出'}。
                </p>
              </div>
            ) : null}
          </section>
        </div>
      ) : null}

      {drawerOpen ? (
        <aside className="compact-drawer tcp-drawer" aria-label="口径与来源">
          <header>
            <strong>口径与来源</strong>
            <button type="button" className="button" onClick={() => onDrawerOpenChange(false)}>
              关闭
            </button>
          </header>
          <div className="compact-stack">
            <section>
              <h4>模具主档与验收</h4>
              <ul className="tcp-list">
                <li>模具台账：{moldTotal} 副（模具主档）</li>
                <li>验收记录：{acceptances === null ? '—' : formatNumber(acceptances)} 条；使用 {trial ? formatNumber(trial.summary.uses) : '—'} 条、寿命事件 {trial ? formatNumber(trial.summary.lifeEvents) : '—'} 条、保养 {trial ? formatNumber(trial.summary.maintenances) : '—'} 条</li>
                <li>主档状态：{trial && trial.summary.byStatus.length > 0 ? trial.summary.byStatus.map((s) => `${s.status} ${formatNumber(s.count)}`).join(' / ') : '—'}</li>
              </ul>
              <p className="compact-muted">来源：page/mold-trial-summary（模具主档与验收/使用/寿命/保养计数）。</p>
            </section>
            <section>
              <h4>老库进出（只读参考）</h4>
              <ul className="tcp-list">
                <li>共 {custody ? formatNumber(summary?.total ?? 0) : '—'} 条 / {summary ? formatNumber(summary.molds) : '—'} 副模具 / {summary ? formatNumber(summary.linkedCustomers) : '—'} 家客户 / {summary ? formatNumber(summary.parties) : '—'} 家外协</li>
                <li>费用合计 {summary ? formatMoney(summary.amountTotal) : '—'} 元；客户设变 {summary ? formatNumber(summary.customerCount) : '—'} 条 / {summary ? formatMoney(summary.customerAmount) : '—'} 元；质量返修 {summary ? formatNumber(summary.qualityCount) : '—'} 条 / {summary ? formatMoney(summary.qualityAmount) : '—'} 元；未回厂 {summary ? formatNumber(summary.openCount) : '—'} 条</li>
                <li>日期区间：{summary?.dateRange || '—'}；客户归集 {summary ? formatNumber(summary.attributed) : '—'} / {summary ? formatNumber(summary.total) : '—'}</li>
                <li>原因前列：{reasonTop.length > 0 ? reasonTop.map((r) => `${r.reason} ${r.count}`).join('、') : '—'}</li>
              </ul>
              <p className="compact-muted">
                老库进出缺交接人字段，只有外协单位与接收人代码；方向值域无字典，不用于判出入；原因按文本归类，客户按 模具代码 → 型材号 → 客户编码 对应。仅作历史参考，不直接当交接任务。
              </p>
            </section>
            <section>
              <h4>保管交接口径</h4>
              <ul className="tcp-list">
                <li>交接单（tooling/handovers）：{handovers ? formatNumber(handovers.total) : '—'} 条；模具交接（mold/handoff/list）：{moldHandoffs ? formatNumber(moldHandoffs.total) : '—'} 条；新登记待接收：{custody ? formatNumber(pendingCount) : '—'} 条。</li>
                <li>保管控制 / 事件 / 交接表当前 0 行；需 MOLD-01 验收授技术资格后由筹备岗建单。</li>
                <li>两套语义分开：老库进出是外发加工记录（带金额、客户设变、返修），保管交接是位置与两条实际腿（发出经手人登记、接收本人确认）。</li>
                <li>本人受领确认由服务端强制本人办理，角色切换、AI 或管理员不能代签；交接时限无真源，留空待业务确认。</li>
              </ul>
            </section>
            <section>
              <h4>原件与历史（当前所选原记录）</h4>
              {selected ? (
                <dl className="tcp-field-list">
                  <div>
                    <dt>单据号</dt>
                    <dd>{selected.docNo || '—'}</dd>
                  </div>
                  <div>
                    <dt>模具</dt>
                    <dd>{selected.moldCode || '—'}</dd>
                  </div>
                  <div>
                    <dt>品名 · 型材</dt>
                    <dd>{selected.moldName || selected.profileName || '—'}{selected.moldModel ? ` · ${selected.moldModel}` : ''}</dd>
                  </div>
                  <div>
                    <dt>客户</dt>
                    <dd>{selected.customerName || '—'}</dd>
                  </div>
                  <div>
                    <dt>外协单位</dt>
                    <dd>{selected.supplierName || selected.supplierCode || '—'}</dd>
                  </div>
                  <div>
                    <dt>原因 · 分类</dt>
                    <dd>{selected.reason} · {categoryLabel(selected.category)}</dd>
                  </div>
                  <div>
                    <dt>发出日 / 回厂日</dt>
                    <dd>{selected.sentAt || '—'} → {selected.finishedAt || '未回厂'}</dd>
                  </div>
                  <div>
                    <dt>费用（元）</dt>
                    <dd>{selected.hasAmount ? formatMoney(selected.amount) : '未填'}</dd>
                  </div>
                </dl>
              ) : (
                <p className="compact-muted">尚未选原记录。</p>
              )}
              <p className="compact-muted">历史事件：保管交接流转记录 0 条（筹备、发出、受领、纠正、核对均待服务端状态机落库后读回）。</p>
            </section>
            <section>
              <h4>流程边界</h4>
              <p className="compact-muted">
                本页只读老库进出与保管交接计数，筹备、发出、受领、纠正与核对由筹备岗、发出经手人、接收本人、纠正核对岗在服务端校验后办理；使用、归还与维修在 MOLD-03（使用、维修与受控复用）另办，本页只读对照。
              </p>
              <div className="compact-row tcp-jump-row">
                <a className="tcp-link" href="#/page/tooling">
                  模具定义与技术验收
                </a>
                <a className="tcp-link" href="#/page/tooling-lifecycle">
                  使用、维修与受控复用
                </a>
              </div>
            </section>
          </div>
        </aside>
      ) : null}
    </div>
  );
}
