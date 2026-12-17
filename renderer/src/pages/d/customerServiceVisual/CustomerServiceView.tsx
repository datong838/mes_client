import React from 'react';
import NodeStepper, { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import Pager from '../../../components/visualShared/Pager';
import type { AiStatusResponse, CustomerServiceOverviewResponse } from './customerServiceApi';

export type ServiceTab = 'service' | 'upgrade' | 'quota';
export type ContractStatusFilter = 'all' | 'active' | 'pending' | 'expired';
export type DemandStatusFilter = 'all' | 'draft' | 'quoted' | 'confirmed';

export const OVERVIEW_PAGE_SIZE = 8;

export const CUSTOMER_SERVICE_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '任务消息', hint: 'N67 · 菜单19', state: 'todo', route: '/page/messages' },
  {
    no: 2,
    label: '企业服务与模型额度',
    hint: 'ADM-01 · N68 · 菜单20',
    state: 'current',
    route: '/page/customer-service',
  },
  { no: 3, label: '办理换棒与委外结算', hint: 'BUY-04 · N69 · 无页签入口', state: 'todo' },
];

export const SERVICE_ROLES = ['企业服务岗', '平台管理员', '客户（查看）'] as const;

export const CONTRACT_STATUS_FILTERS: Array<{ key: ContractStatusFilter; label: string }> = [
  { key: 'all', label: '全部状态' },
  { key: 'active', label: '生效中' },
  { key: 'pending', label: '待生效' },
  { key: 'expired', label: '已到期' },
];

export const DEMAND_STATUS_FILTERS: Array<{ key: DemandStatusFilter; label: string }> = [
  { key: 'all', label: '全部' },
  { key: 'draft', label: '草稿' },
  { key: 'quoted', label: '已报价' },
  { key: 'confirmed', label: '已确认' },
];

export const SERVICE_STEPS: Array<{ no: number; label: string; owner: string; desc: string }> = [
  {
    no: 1,
    label: '企业服务（合同 / 四类费用）',
    owner: '企业服务岗 / 平台管理员',
    desc: '核合同原件与服务期（安装 / 首年 / 后续维护）、交付验收原件、已购模块清单与员工权限分离；四类费用金额统一待定。',
  },
  {
    no: 2,
    label: '升级与报价（需求 / 报价版本）',
    owner: '客户授权管理人 → 服务商 → 客户授权管理人',
    desc: '完整说明需求 → 服务商分类评估并出版本化、限时报价 → 客户只核准确报价版并确认；意向不等于合同、不收款。',
  },
  {
    no: 3,
    label: '模型额度（账户 / 用量 / 充值）',
    owner: '客户授权管理人 → 财务/收款方 → 网关/模型账户方',
    desc: '核账户归属 → 核实际充值主体与原充值意图 → 权威到账/退款原单 → 带 asOf 与 authority 的余额快照 → final / estimate / unknown 三态用量。',
  },
];

export const SERVICE_FAMILIES: Array<{ name: string; missing: string; count: string }> = [
  {
    name: '我的企业服务',
    missing: 'service_contract / service_delivery / service_module 未建',
    count: '合同 0 · 交付 0 · 模块 0',
  },
  {
    name: '升级需求与确认',
    missing: 'service_upgrade_demand / service_quote_revision 未建',
    count: '需求 0 · 报价版本 0',
  },
  {
    name: '我的模型额度',
    missing: 'model_quota_account / model_usage_bill / recharge_record 未建',
    count: '额度账户 0 · 用量账单 0 · 充值/退款原单 0',
  },
];

export const FOUR_FEE_ITEMS: Array<{ name: string; basis: string; amount: string; note: string }> = [
  {
    name: '一次安装 / 实施',
    basis: '按项目',
    amount: '待定',
    note: '按项目范围与交付验收原件确认，金额与口径待业务确认',
  },
  {
    name: '第二年起维护',
    basis: '按年',
    amount: '待定',
    note: '首年起算事件与时区待确认，维护清单与响应约定待定',
  },
  {
    name: '功能升级',
    basis: '按功能范围评估',
    amount: '待定',
    note: '报价须版本化、限时，客户核准确报价版后确认',
  },
  {
    name: 'AI 模型额度',
    basis: '客户自行订阅 / 充值',
    amount: '待定',
    note: '与安装 / 维护 / 升级分开，充值主体、计价、退款待确认',
  },
];

export const SERVICE_ACTIONS: Array<{ key: string; name: string; hint: string }> = [
  {
    key: 'demand',
    name: '保存需求草稿（saveDemand）',
    hint: '原本地意向已移除；需求表 service_upgrade_demand 未建，写端点未建',
  },
  {
    key: 'quote',
    name: '确认报价意向（quoteIntent）',
    hint: '只认服务商发布的准确报价版本；报价表 service_quote_revision 未建，写端点未建',
  },
  {
    key: 'accept',
    name: '验收意向（acceptanceIntent）',
    hint: '须有实际部署证据与交付验收原件；验收表 service_delivery 未建，写端点未建',
  },
  {
    key: 'recharge',
    name: '保存充值备注（saveRechargeNote）',
    hint: '本地备注不是充值意图单或支付请求；充值表 recharge_record 未建，写端点未建',
  },
];

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
  return Number(value).toLocaleString('en-US');
}

export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
  return `${Number(value).toFixed(2)}%`;
}

export interface CustomerServiceViewProps {
  tab: ServiceTab;
  onTabChange: (tab: ServiceTab) => void;
  loading: boolean;
  error: string | null;
  onReload: () => void;
  overview: CustomerServiceOverviewResponse | null;
  aiStatus: AiStatusResponse | null;
  contractStatus: ContractStatusFilter;
  onContractStatusChange: (status: ContractStatusFilter) => void;
  demandStatus: DemandStatusFilter;
  onDemandStatusChange: (status: DemandStatusFilter) => void;
  keyword: string;
  onKeywordChange: (keyword: string) => void;
  overviewPage: number;
  onOverviewPageChange: (page: number) => void;
  drawerOpen: boolean;
  onDrawerOpenChange: (open: boolean) => void;
}

export default function CustomerServiceView(props: CustomerServiceViewProps) {
  const {
    tab,
    onTabChange,
    loading,
    error,
    onReload,
    overview,
    aiStatus,
    contractStatus,
    onContractStatusChange,
    demandStatus,
    onDemandStatusChange,
    keyword,
    onKeywordChange,
    overviewPage,
    onOverviewPageChange,
    drawerOpen,
    onDrawerOpenChange,
  } = props;

  const contractLabel =
    CONTRACT_STATUS_FILTERS.find((f) => f.key === contractStatus)?.label ?? '全部状态';
  const demandLabel =
    DEMAND_STATUS_FILTERS.find((f) => f.key === demandStatus)?.label ?? '全部';

  // 企业服务主表在本库均未建表（0 行）：计数如实恒 0，不补写。
  const contractCount = 0;
  const deliveryCount = 0;
  const moduleCount = 0;
  const quotaAccountCount = 0;

  const overviewItems = overview?.items ?? [];
  const kw = keyword.trim().toLowerCase();
  const filteredItems = kw
    ? overviewItems.filter(
        (item) =>
          item.id.toLowerCase().includes(kw) || item.name.toLowerCase().includes(kw),
      )
    : overviewItems;
  const filteredTotal = filteredItems.length;
  const filteredPages = Math.max(1, Math.ceil(filteredTotal / OVERVIEW_PAGE_SIZE));
  const safePage = Math.min(Math.max(1, overviewPage), filteredPages);
  const overviewRows = filteredItems.slice(
    (safePage - 1) * OVERVIEW_PAGE_SIZE,
    safePage * OVERVIEW_PAGE_SIZE,
  );
  const ticketsTotal = overviewItems.reduce((sum, item) => sum + Number(item.monthlyTickets || 0), 0);

  const aiUsed = aiStatus?.quota.used ?? null;
  const aiLimit = aiStatus?.quota.limit ?? null;
  const aiRemain = aiUsed !== null && aiLimit !== null ? Math.max(0, aiLimit - aiUsed) : null;
  const aiPct = aiUsed !== null && aiLimit !== null && aiLimit > 0 ? (aiUsed / aiLimit) * 100 : null;

  return (
    <div className="csw-page compact-stack">
      <NodeStepper
        steps={CUSTOMER_SERVICE_NODE_STEPS}
        goal="任务消息 → 企业服务与模型额度 → 废铝换棒与委外差异结算交接"
        currentHint="本页看企业服务合同 / 四类费用、升级需求与报价版本、模型额度账户与用量充值；三族真源均未建表，页面如实空态并保留真实相邻口径对照。"
      />

      <header className="compact-surface compact-stack csw-head">
        <div className="compact-head">
          <div className="csw-title">
            <p className="csw-kicker">企业服务与平台治理 · ADM-01 · N68</p>
            <h1>企业服务与模型额度</h1>
          </div>
          <div className="compact-row csw-head-actions">
            <a className="csw-link" href="#/page/messages">
              任务消息
            </a>
            <button type="button" className="button" onClick={onReload}>
              刷新
            </button>
            <button type="button" className="button" onClick={() => onDrawerOpenChange(true)}>
              口径与来源
            </button>
          </div>
        </div>

        <div className="csw-stats">
          <div className="csw-stat">
            <small>合同</small>
            <strong>{formatNumber(contractCount)}</strong>
            <span>service_contract 未建 · 真实 0</span>
          </div>
          <div className="csw-stat">
            <small>交付</small>
            <strong>{formatNumber(deliveryCount)}</strong>
            <span>service_delivery 未建 · 验收原件 0</span>
          </div>
          <div className="csw-stat">
            <small>已购模块</small>
            <strong>{formatNumber(moduleCount)}</strong>
            <span>service_module 未建 · 模块清单 0</span>
          </div>
          <div className="csw-stat">
            <small>额度账户</small>
            <strong>{formatNumber(quotaAccountCount)}</strong>
            <span>model_quota_account 未建 · 客户账户 0</span>
          </div>
        </div>

        <div className="csw-roles" aria-label="相关岗位">
          <span className="csw-role-label">身份</span>
          {SERVICE_ROLES.map((role) => (
            <span className="csw-role" key={role}>
              {role}
            </span>
          ))}
        </div>

        <p className="compact-muted">
          本页口径为企业服务与模型额度：企业服务合同 / 服务期 / 交付验收 / 已购模块 / 升级需求与报价版本 / 模型额度账户 / 用量账单 / 充值退款原单在本库均无表（0），页头不再取「售后与退回」摘要，本页不展示此类售后条目。相邻真实可读：客户维保概览（page/customerService/overview，共{' '}
          {formatNumber(overview?.total ?? null)} 个客户 / 在线 {formatNumber(overview?.online ?? null)} / 月工单合计{' '}
          {formatNumber(overview ? ticketsTotal : null)}）与 AI 审查计费（ai/status，已用 {formatNumber(aiUsed)} / 上限{' '}
          {formatNumber(aiLimit)} tokens）；两者仅作边界对照，不充当合同或客户额度。
        </p>
        {loading ? (
          <p className="compact-muted" role="status">
            正在读取客户维保概览与 AI 审查计费口径…
          </p>
        ) : null}
      </header>

      <div className="compact-tabs csw-tabs" role="tablist" aria-label="企业服务与模型额度分区">
        <button type="button" role="tab" aria-selected={tab === 'service'} onClick={() => onTabChange('service')}>
          ① 我的企业服务（合同 / 交付 / 四类费用 / 模块）
        </button>
        <button type="button" role="tab" aria-selected={tab === 'upgrade'} onClick={() => onTabChange('upgrade')}>
          ② 升级需求与确认（需求 / 报价版本）
        </button>
        <button type="button" role="tab" aria-selected={tab === 'quota'} onClick={() => onTabChange('quota')}>
          ③ 我的模型额度（账户 / 用量 / 充值）
        </button>
      </div>

      {error ? (
        <section className="compact-surface csw-error" role="alert">
          <strong>企业服务与模型额度读取失败</strong>
          <p>{error}</p>
          <button type="button" className="button" onClick={onReload}>
            重新读取
          </button>
        </section>
      ) : null}

      {tab === 'service' ? (
        <div className="csw-two-col">
          <div className="compact-stack csw-left-col">
            <section className="compact-surface compact-stack" aria-label="企业服务合同与交付">
              <div className="compact-head">
                <h3>企业服务合同与交付</h3>
                <span className="compact-count">
                  合同 {formatNumber(contractCount)} 份 · 交付 {formatNumber(deliveryCount)} 套 · 已购模块{' '}
                  {formatNumber(moduleCount)} 项
                </span>
              </div>
              <div className="compact-row csw-filters" role="group" aria-label="合同状态筛选">
                <span className="csw-filter-label">状态</span>
                {CONTRACT_STATUS_FILTERS.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    className={`csw-chip${contractStatus === f.key ? ' is-active' : ''}`}
                    aria-pressed={contractStatus === f.key}
                    onClick={() => onContractStatusChange(f.key)}
                  >
                    {f.label}
                  </button>
                ))}
                <span className="csw-spacer" />
                <button type="button" className="button" onClick={onReload}>
                  刷新
                </button>
              </div>
              <div className="csw-table-scroll">
                <table className="compact-dense csw-contract-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>合同号</th>
                      <th>服务期</th>
                      <th>交付阶段</th>
                      <th>维护期间</th>
                      <th>已购模块</th>
                      <th>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={6} className="csw-empty-cell">
                        暂无企业服务合同（service_contract / service_delivery / service_module 未建；本地合成合同、交付与模块已移除；当前筛选：{contractLabel}）
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                合同与服务期须以原件版本为准；交付阶段看验收原件；已购模块清单与员工权限分离判断；维护到期不默认停产。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="已购模块与员工权限">
              <div className="compact-head">
                <h3>已购模块与员工权限</h3>
                <span className="compact-count">模块 {formatNumber(moduleCount)} 项 · 与员工权限分离</span>
              </div>
              <div className="csw-table-scroll">
                <table className="compact-dense csw-module-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>模块</th>
                      <th>授权范围</th>
                      <th>员工权限</th>
                      <th>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={4} className="csw-empty-cell">
                        暂无已购模块（service_module 未建；客户服务权限、模型凭据与原 MES 员工权限分开判断，不能从服务页直接取得其他客户、企业账单、数据库或上游密钥）
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section className="compact-surface compact-stack" aria-label="四类费用">
              <div className="compact-head">
                <h3>四类费用，分别看清</h3>
                <span className="compact-count">四项金额统一「待定」· 不引用本地数值</span>
              </div>
              <div className="csw-table-scroll">
                <table className="compact-dense csw-fee-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>费用项</th>
                      <th>口径</th>
                      <th>金额</th>
                      <th>说明</th>
                    </tr>
                  </thead>
                  <tbody>
                    {FOUR_FEE_ITEMS.map((item) => (
                      <tr key={item.name}>
                        <td>{item.name}</td>
                        <td>{item.basis}</td>
                        <td className="csw-strong">{item.amount}</td>
                        <td>{item.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                金额与口径待业务确认，不引用本地 COMMERCIAL 数值，不把任何本地金额当已确认口径；AI 模型额度由客户自行订阅 / 充值，与安装、维护、升级分开。
              </p>
            </section>
          </div>

          <div className="compact-stack csw-right-col">
            <section className="compact-surface compact-stack" aria-label="客户维保概览（相邻真实口径）">
              <div className="compact-head">
                <h3>客户维保概览（相邻真实口径）</h3>
                <span className="compact-count">
                  {overview
                    ? `共 ${formatNumber(overview.total)} 个客户 · 在线 ${formatNumber(overview.online)} · 月工单合计 ${formatNumber(ticketsTotal)}`
                    : '读取中…'}
                </span>
              </div>
              <div className="compact-row csw-filters">
                <label className="csw-field-inline csw-kw">
                  <span>客户</span>
                  <input
                    type="text"
                    value={keyword}
                    onChange={(e) => onKeywordChange(e.target.value)}
                    placeholder="客户名称 / 编号，如 讯廷 / CS-XT"
                    aria-label="客户维保搜索"
                  />
                </label>
                {keyword ? (
                  <button type="button" className="button" onClick={() => onKeywordChange('')}>
                    清除筛选
                  </button>
                ) : null}
              </div>
              <div className="csw-table-scroll">
                <table className="compact-dense csw-overview-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>编号</th>
                      <th>客户</th>
                      <th>月工单（订单数代替）</th>
                      <th>响应（分）</th>
                      <th>满意度</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overviewRows.length > 0 ? (
                      overviewRows.map((item) => (
                        <tr key={item.id}>
                          <td>{item.id}</td>
                          <td>{item.name}</td>
                          <td className="csw-num">{formatNumber(item.monthlyTickets)}</td>
                          <td className="csw-num">{formatNumber(item.responseMinutes)}</td>
                          <td className="csw-num">{formatNumber(item.satisfaction)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="csw-empty-cell">
                          {overview
                            ? keyword
                              ? '没有符合条件的客户（按客户名称或编号筛选）'
                              : '暂无客户维保记录'
                            : '正在读取客户维保概览…'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {overview && filteredTotal > OVERVIEW_PAGE_SIZE ? (
                <Pager
                  page={safePage}
                  pages={filteredPages}
                  onChange={onOverviewPageChange}
                  total={filteredTotal}
                  unit="个客户"
                  size={OVERVIEW_PAGE_SIZE}
                  label="客户维保概览分页"
                />
              ) : null}
              <p className="compact-muted">
                {overview?.note ||
                  '现有数据没有客服工单表；monthlyTickets 用该客户累计订单数代替，responseMinutes / satisfaction 无数据源恒 0。'}
              </p>
              <p className="compact-muted">
                来源 page/customerService/overview：仅作相邻对照，不是合同、交付或模型额度数据。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="企业服务口径边界">
              <div className="compact-head">
                <h3>企业服务口径边界</h3>
                <span className="compact-count">三族真源未建 · 空态写缺哪张表</span>
              </div>
              <dl className="csw-facts">
                <dt>合同 / 交付</dt>
                <dd>无表（0 行）：不展示合成合同号、交付阶段或验收结论。</dd>
                <dt>升级 / 报价</dt>
                <dd>无表（0 行）：报价须版本化、限时，金额待定。</dd>
                <dt>模型额度</dt>
                <dd>无表（0 行）：客户额度账户另行建账，不用 AI 审查计费充当。</dd>
                <dt>售后 / 退回</dt>
                <dd>不属本页主题，本页不再取用其摘要，另页 / 另卡处理。</dd>
              </dl>
            </section>
          </div>
        </div>
      ) : null}

      {tab === 'upgrade' ? (
        <div className="csw-two-col">
          <div className="compact-stack csw-left-col">
            <section className="compact-surface compact-stack" aria-label="升级需求与报价版本">
              <div className="compact-head">
                <h3>升级需求与报价版本</h3>
                <span className="compact-count">需求 0 条 · 报价版本 0 版</span>
              </div>
              <div className="compact-row csw-filters" role="group" aria-label="升级需求状态筛选">
                <span className="csw-filter-label">状态</span>
                {DEMAND_STATUS_FILTERS.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    className={`csw-chip${demandStatus === f.key ? ' is-active' : ''}`}
                    aria-pressed={demandStatus === f.key}
                    onClick={() => onDemandStatusChange(f.key)}
                  >
                    {f.label}
                  </button>
                ))}
                <span className="csw-spacer" />
                <button
                  type="button"
                  className="button"
                  disabled
                  title="需求与报价表未建，新建升级需求入口禁用"
                >
                  ＋ 新建升级需求
                </button>
              </div>
              <div className="csw-table-scroll">
                <table className="compact-dense csw-demand-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>需求号</th>
                      <th>来源（客户 / 合同）</th>
                      <th>功能范围</th>
                      <th>报价版本</th>
                      <th>金额</th>
                      <th>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={6} className="csw-empty-cell">
                        暂无升级需求与报价版本（service_upgrade_demand / service_quote_revision 未建；本地合成 QUOTE 两版已移除；当前筛选：{demandLabel}）
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                发起 = 客户授权管理人；承接 = 服务商分类评估并出版本化、限时报价；客户只核准确报价版并确认。报价确认不等于部署验收，意向不等于合同、不收款、不续费。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="报价版本口径">
              <div className="compact-head">
                <h3>报价版本口径</h3>
                <span className="compact-count">版本化 · 限时 · 金额待定</span>
              </div>
              <dl className="csw-facts">
                <dt>版本化</dt>
                <dd>同一需求的多版报价各自保留版本号与有效期，旧版不覆盖、不混用。</dd>
                <dt>限时</dt>
                <dd>报价超过有效期须重新确认；确认意向带版本与截止时间。</dd>
                <dt>金额</dt>
                <dd>按功能范围评估，金额待业务确认；不写死、不引用本地数值。</dd>
                <dt>验收</dt>
                <dd>发布 / 部署评审 → 实际部署证据 → 客户按原条件验收；验收后进入维护归属。</dd>
              </dl>
            </section>
          </div>

          <div className="compact-stack csw-right-col">
            <section className="compact-surface compact-stack" aria-label="需求与报价动作">
              <div className="compact-head">
                <h3>需求与报价动作</h3>
                <span className="compact-count">写端点未建 · 本地意向已移除</span>
              </div>
              <div className="csw-form-grid">
                <label className="csw-field">
                  <span>需求号</span>
                  <input type="text" disabled placeholder="提交后由服务端生成" />
                </label>
                <label className="csw-field">
                  <span>功能范围</span>
                  <input type="text" disabled placeholder="说明需要升级的功能模块" />
                </label>
                <label className="csw-field">
                  <span>报价版本</span>
                  <input type="text" disabled placeholder="服务商发布后回填" />
                </label>
                <label className="csw-field">
                  <span>金额</span>
                  <input type="text" disabled placeholder="待定" />
                </label>
              </div>
              <div className="compact-row csw-form-actions">
                <button
                  type="button"
                  className="button"
                  disabled
                  title="需求写端点未建，本页不保存本地草稿"
                >
                  保存需求草稿
                </button>
                <button
                  type="button"
                  className="button primary"
                  disabled
                  title="报价版本与写端点未建，本页不伪造确认回执"
                >
                  确认报价意向
                </button>
              </div>
              <p className="compact-muted">
                原 saveDemand / quoteIntent 本地意向已移除；若要真提交须建命令端点并带幂等键 + 版本 CAS + 岗位权限；当前不产生本地会话数据，不伪造需求号或报价。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="升级需求边界">
              <div className="compact-head">
                <h3>升级需求边界</h3>
                <span className="compact-count">三族真源均未建 · 仅口径</span>
              </div>
              <ul className="csw-list">
                <li>需求草稿不代表商业确认，报价版本不代表合同生效。</li>
                <li>客户只核准确报价版并确认；不联系人代确认、不以群消息代批准。</li>
                <li>部署证据、验收原件缺失时不推进验收，不填默认验收结论。</li>
                <li>金额与口径待业务确认，本页不展示任何写死金额。</li>
              </ul>
            </section>
          </div>
        </div>
      ) : null}

      {tab === 'quota' ? (
        <div className="csw-two-col">
          <div className="compact-stack csw-left-col">
            <section className="compact-surface compact-stack" aria-label="模型额度账户">
              <div className="compact-head">
                <h3>模型额度账户</h3>
                <span className="compact-count">账户 0 个 · 余额快照 0 条</span>
              </div>
              <div className="csw-table-scroll">
                <table className="compact-dense csw-account-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>账户</th>
                      <th>归属</th>
                      <th>余额</th>
                      <th>余额截至</th>
                      <th>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={5} className="csw-empty-cell">
                        暂无模型额度账户（model_quota_account 待建；库内 ai_quota 1 行为 AI 审查计费探针，非客户额度账户）
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                额度账户须带归属、余额截至 asOf 与 authority（权威账本）；余额快照不等于上游采购余额；客户自行订阅 / 充值，与安装、维护、升级费用分开。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="用量与充值退款原单">
              <div className="compact-head">
                <h3>用量与充值 / 退款原单</h3>
                <span className="compact-count">用量账单 0 条 · 充值 / 退款原单 0 条</span>
              </div>
              <div className="csw-table-scroll">
                <table className="compact-dense csw-usage-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>日期</th>
                      <th>账户</th>
                      <th>用量</th>
                      <th>口径</th>
                      <th>来源</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={5} className="csw-empty-cell">
                        暂无用量账单与充值 / 退款原单（model_usage_bill / recharge_record 待建）
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="compact-muted">
                用量必须分 final（最终计费）/ estimate（估算，非已扣费）/ unknown（原请求待核）三态展示，不能把估算当最终；未知只查原请求，不重复扣费；充值须核实际充值主体与到账原单。
              </p>
            </section>
          </div>

          <div className="compact-stack csw-right-col">
            <section
              className="compact-surface compact-stack"
              aria-label="AI 审查计费口径（真实读回，非客户模型额度）"
            >
              <div className="compact-head">
                <h3>AI 审查计费口径（真实读回，非客户模型额度）</h3>
                <span className="compact-count">
                  {aiStatus ? 'ai_quota / ai_usage · 只读对照' : '读取中…'}
                </span>
              </div>
              {aiStatus ? (
                <>
                  <dl className="csw-facts">
                    <dt>服务状态</dt>
                    <dd>{aiStatus.enabled ? '已启用' : '未启用'}</dd>
                    <dt>供应商</dt>
                    <dd>{aiStatus.provider || '—'}</dd>
                    <dt>模型</dt>
                    <dd>{aiStatus.model || '—'}</dd>
                    <dt>配置来源</dt>
                    <dd>{aiStatus.source || '—'}</dd>
                    <dt>已用 tokens</dt>
                    <dd>{formatNumber(aiUsed)}</dd>
                    <dt>上限 tokens</dt>
                    <dd>{formatNumber(aiLimit)}</dd>
                    <dt>剩余 tokens</dt>
                    <dd>{formatNumber(aiRemain)}</dd>
                    <dt>使用率</dt>
                    <dd>{aiPct !== null ? formatPercent(aiPct) : '—'}</dd>
                  </dl>
                  {aiPct !== null ? (
                    <div
                      className="csw-bar"
                      role="progressbar"
                      aria-label="AI 审查计费额度使用率"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(aiPct)}
                    >
                      <span style={{ width: `${Math.min(100, aiPct)}%` }} />
                    </div>
                  ) : null}
                </>
              ) : (
                <p className="compact-muted">正在读取 AI 审查计费口径…</p>
              )}
              <p className="compact-muted">
                来自 POST /api/tnet/ai/status：ai_quota（limit_tokens）与 ai_usage 汇总为 AI 审查计费口径，只读；非本页客户模型额度账户，不能作为客户余额或充值依据。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="账户与充值动作">
              <div className="compact-head">
                <h3>账户与充值动作</h3>
                <span className="compact-count">写端点未建 · 本地意向已移除</span>
              </div>
              <div className="compact-row csw-form-actions">
                <button
                  type="button"
                  className="button"
                  disabled
                  title="充值表与写端点未建，本地备注不是充值意图单或支付请求"
                >
                  保存充值备注
                </button>
                <button
                  type="button"
                  className="button primary"
                  disabled
                  title="到账 / 退款原单写端点未建，本页不伪造到账结果"
                >
                  核到账 / 退款原单
                </button>
              </div>
              <ul className="csw-list">
                <li>核账户归属 → 核实际充值主体 → 原充值意图与实际办理 → 权威到账 / 原单待核 → 有据余额与用量。</li>
                <li>客户授权管理人可以提交意向；到账与退款原单以权威账本为准，本地备注不是充值意图单或支付请求。</li>
                <li>服务中心权限、模型凭据与原 MES 员工权限分开判断；用「客户（查看）」身份仅可见本企业口径。</li>
              </ul>
            </section>
          </div>
        </div>
      ) : null}

      {drawerOpen ? (
        <aside className="compact-drawer csw-drawer" aria-label="口径与来源">
          <header>
            <strong>口径与来源</strong>
            <button type="button" className="button" onClick={() => onDrawerOpenChange(false)}>
              关闭
            </button>
          </header>
          <div className="compact-stack">
            <section>
              <h4>真实来源与当前计数</h4>
              <ul className="csw-list">
                <li>
                  客户维保概览（GET /api/tnet/page/customerService/overview）：共{' '}
                  {formatNumber(overview?.total ?? null)} 个客户 / 在线 {formatNumber(overview?.online ?? null)} / 月工单合计{' '}
                  {formatNumber(overview ? ticketsTotal : null)}（用累计订单数代替）；avgResponseMinutes{' '}
                  {formatNumber(overview?.avgResponseMinutes ?? null)} / avgSatisfaction{' '}
                  {formatNumber(overview?.avgSatisfaction ?? null)}。
                </li>
                <li>
                  AI 审查计费（POST /api/tnet/ai/status）：provider {aiStatus?.provider ?? '—'} / model{' '}
                  {aiStatus?.model ?? '—'} / 已用 {formatNumber(aiUsed)} tokens / 上限 {formatNumber(aiLimit)} tokens /
                  使用率 {aiPct !== null ? formatPercent(aiPct) : '—'}。
                </li>
                <li>
                  企业服务合同、交付验收、已购模块、升级需求、报价版本、模型额度账户、用量账单、充值 / 退款原单：本库均无表（0 行），页面按真实空态展示。
                </li>
                <li>售后与退回摘要（GET page/customer-service-summary）为售后口径，不属本页主题，本页不再取用（另页 / 另卡处理）。</li>
              </ul>
            </section>

            <section>
              <h4>3 步办理路线（责任岗）</h4>
              <ul className="csw-list">
                {SERVICE_STEPS.map((s) => (
                  <li key={s.no}>
                    0{s.no} {s.label}（{s.owner}）：{s.desc}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h4>三族空态与缺源表</h4>
              <ul className="csw-list">
                {SERVICE_FAMILIES.map((f) => (
                  <li key={f.name}>
                    {f.name}：{f.missing}（当前：{f.count}）
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h4>四类费用口径（金额待定）</h4>
              <ul className="csw-list">
                {FOUR_FEE_ITEMS.map((item) => (
                  <li key={item.name}>
                    {item.name}：{item.basis} · 金额 {item.amount} · {item.note}
                  </li>
                ))}
              </ul>
              <p className="compact-muted">金额与口径待业务确认，不引用本地 COMMERCIAL 数值。</p>
            </section>

            <section>
              <h4>身份与动作边界</h4>
              <ul className="csw-list">
                {SERVICE_ACTIONS.map((a) => (
                  <li key={a.key}>
                    {a.name}：{a.hint}
                  </li>
                ))}
              </ul>
              <p className="compact-muted">
                客户授权管理人 / 项目联系人 / 普通业务员工 / 已撤权四类身份；employee 看不见企业额度，revoked 全拒；全部写动作须服务端校验（幂等键 + 版本 CAS + 岗位权限），当前写端点未建，页面全部禁用并保留口径。
              </p>
            </section>

            <section>
              <h4>相邻口径与未知回执</h4>
              <ul className="csw-list">
                <li>客户维保概览的 monthlyTickets 是累计订单数代替，不是客服工单；响应与满意度无数据源恒 0，不能当服务承诺。</li>
                <li>ai_quota / ai_usage / ai_review_audit 为 AI 审查计费的库内真实行，不是客户模型额度账户。</li>
                <li>余额、用量、报价任一缺失时不推断、不填 0：空态写「未建表 / 0 行」并说明去哪建。</li>
                <li>跨页口径：售后与退回另页处理；任务消息（N67）可提醒「报价待确认 / 交付待验收 / 余额不足」，提醒不代确认、收款或充值。</li>
              </ul>
            </section>
          </div>
        </aside>
      ) : null}
    </div>
  );
}
