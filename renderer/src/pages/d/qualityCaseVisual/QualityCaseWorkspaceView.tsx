import React from 'react';
import { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
import type { QualityCaseSummary, QualityCaseSummaryResponse } from './caseApi';

export type QualityCaseTab = 'ledger' | 'measure' | 'verify';

export type CaseStatusFilter =
  | 'all'
  | 'draft'
  | 'registered'
  | 'investigating'
  | 'measuring'
  | 'pendingVerify'
  | 'closed';

export const CASE_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '客诉登记', hint: '登记 / 列表', state: 'current', route: '/page/quality-case' },
  { no: 2, label: '调查', hint: '调查结论', state: 'todo' },
  { no: 3, label: '措施', hint: '计划 / 证据', state: 'todo' },
  { no: 4, label: '效果验证', hint: '复验 / 关案', state: 'todo' },
];

// P38：4 节点子链路含自指假链接（节点1 route=/page/quality-case 指回本页）+ 换名复述三页签，整条不画；
// R35 无 /page/quality-case 行；常量保留导出供测试。
export const CASE_BOUNDARY = '本页按客诉台账、调查与措施、效果验证三步办理；当前只能查看真实计数与说明，登记、调查、复验、关案等办理动作尚未开放，先按规则准备资料，开放后再正式登记。';
// R35 甲档：4 段可点步骤条（序号+名称+括注），任意点、不强制顺序。1→客诉台账、2/3→调查与措施、4→效果验证。
export const CASE_STEP_TABS = [
  { no: 1, id: 'ledger', label: '客诉登记', note: '台账 / 列表' },
  { no: 2, id: 'measure', label: '调查', note: '调查结论' },
  { no: 3, id: 'measure', label: '措施', note: '计划 / 证据' },
  { no: 4, id: 'verify', label: '效果验证', note: '复验 / 关案' },
] as const;
export const CASE_ROLES = ['客诉接待', '调查责任岗', '独立复验岗', '关案批准岗'] as const;

export const CASE_STATUS_FILTERS: Array<{ key: CaseStatusFilter; label: string }> = [
  { key: 'all', label: '全部状态' },
  { key: 'draft', label: '草稿' },
  { key: 'registered', label: '已登记' },
  { key: 'investigating', label: '调查中' },
  { key: 'measuring', label: '措施中' },
  { key: 'pendingVerify', label: '待复验' },
  { key: 'closed', label: '已关案' },
];

export const CASE_DEMAND_TYPES = ['质量异议', '退货', '索赔'] as const;

export interface CaseActionDef {
  key: string;
  name: string;
  hint: string;
  desc: string;
}

export const CASE_ACTIONS: CaseActionDef[] = [
  {
    key: 'create',
    name: '新建草稿',
    hint: '客户反馈草稿 · 登记前可改',
    desc: '保存原客户反馈、真实数量与未知批次；草稿阶段可修订，未登记不产生正式案件。',
  },
  {
    key: 'revise',
    name: '修订草稿',
    hint: '完整修订 · 保原版本',
    desc: '完整修订替代草稿并保留原版本；登记前可改，登记后追加修订不改旧原件。',
  },
  {
    key: 'register',
    name: '正式登记',
    hint: '须检查报告与独立批准',
    desc: '正式登记须对应检查报告与独立批准，生成正式客诉案件后再进入调查。',
  },
  {
    key: 'measure',
    name: '调查与措施',
    hint: '计划≠完成 · 证据分开',
    desc: '登记调查结论与措施计划；实际执行须责任人、实际完成时间与执行证据。',
  },
  {
    key: 'verify',
    name: '独立效果复验',
    hint: '独立人 · 窗口 · 复发范围',
    desc: '由独立复验岗核验（不能由措施执行人自验），结论有效 / 无效 / 暂不能确定，追加记录不改旧结论。',
  },
  {
    key: 'close',
    name: '关案独立批准',
    hint: '核齐全部条件 · 不代办退款',
    desc: '关案前核齐全部必需措施、有效验证、客户回应、商业条件与独立批准；关案不代办退款或质量放行。',
  },
];

export interface CaseRouteStep {
  no: number;
  label: string;
  full: string;
  owner: string;
  before: string;
  boundary: string;
}

export const CASE_ROUTE_STEPS: CaseRouteStep[] = [
  {
    no: 1,
    label: '客诉登记',
    full: '客诉反馈与正式登记',
    owner: '客诉接待 / 质量岗',
    before: '原客户反馈与照片、真实数量 / 未知批次、原检验 / 观察、检查报告与独立批准。',
    boundary: '登记前可改；正式登记生成客诉案件，登记后追加修订保原件。',
  },
  {
    no: 2,
    label: '调查',
    full: '登记调查结论',
    owner: '调查责任岗',
    before: '基于原客户反馈、原检验 / 观察与批次范围形成结论。',
    boundary: '调查结论只追加，不改旧反馈原件。',
  },
  {
    no: 3,
    label: '措施计划',
    full: '登记措施计划',
    owner: '调查责任岗 / 措施责任岗',
    before: '每项措施须责任人、计划完成时间与预期效果。',
    boundary: '计划≠完成，不能以计划冒完成。',
  },
  {
    no: 4,
    label: '执行证据',
    full: '实际执行证据',
    owner: '措施责任岗',
    before: '责任人、实际完成时间、执行证据（原件）。',
    boundary: '完成须实际证据，原计划保留；逾期不改计划。',
  },
  {
    no: 5,
    label: '独立效果复验',
    full: '独立效果验证',
    owner: '独立复验岗',
    before: '独立人（不能由措施执行人自验）、明确窗口与复发范围。',
    boundary: '结论有效 / 无效 / 暂不能确定，追加记录不改旧结论。',
  },
  {
    no: 6,
    label: '关案',
    full: '关案独立批准',
    owner: '独立审阅 / 批准岗',
    before: '核齐全部必需措施、有效验证、客户回应、商业处理条件与独立批准。',
    boundary: '关案不代办退款、库存或质量放行。',
  },
];

export const CASE_RULES: Array<{ title: string; body: string }> = [
  {
    title: '调查与措施分离',
    body: '调查结论与措施计划分别登记；计划≠完成，实际执行须责任人、实际完成时间与执行证据。',
  },
  {
    title: '独立复验',
    body: '独立复验岗核验，不能由措施执行人自验；须明确窗口与复发范围。',
  },
  {
    title: '关案条件',
    body: '全部必需措施完成、效果验证通过、客户回应、商业条件与独立批准齐备才可关案。',
  },
  {
    title: '退款与放行另办',
    body: '关案不代办退款、库存或质量放行；相关业务各自留原件。',
  },
];

export const CASE_HANDOFF: Array<{ role: string; duty: string }> = [
  { role: '客诉接待', duty: '登记与修订原客户反馈，登记前可改；正式登记须对应检查报告与独立批准。' },
  { role: '调查责任岗', duty: '登记调查结论与措施计划；计划与完成分开，不混合为一条。' },
  { role: '措施责任岗', duty: '登记实际执行证据（责任人、实际完成时间、证据），对措施完成负责。' },
  { role: '独立复验岗', duty: '独立于措施执行人，明确窗口与复发范围，给出有效 / 无效 / 暂不能确定结论。' },
  { role: '关案批准岗', duty: '核齐全部必需措施、有效验证、客户回应、商业条件后独立批准；退款与质量放行另办。' },
];

export const CASE_CLOSE_CHECKS = ['全部措施完成', '效果验证通过', '客户回应', '商业条件', '独立批准'] as const;

export interface QualityCaseViewProps {
  tab: QualityCaseTab;
  onTabChange: (tab: QualityCaseTab) => void;
  loading: boolean;
  error: string | null;
  onReload: () => void;
  summary: QualityCaseSummaryResponse | null;
  statusFilter: CaseStatusFilter;
  onStatusFilterChange: (filter: CaseStatusFilter) => void;
  drawerOpen: boolean;
  onDrawerOpenChange: (open: boolean) => void;
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
  return Number(value).toLocaleString('en-US');
}

function summaryOf(res: QualityCaseSummaryResponse | null): QualityCaseSummary | null {
  return res ? res.summary : null;
}

export default function QualityCaseWorkspaceView(props: QualityCaseViewProps) {
  const {
    tab,
    onTabChange,
    loading,
    error,
    onReload,
    summary,
    statusFilter,
    onStatusFilterChange,
    drawerOpen,
    onDrawerOpenChange,
  } = props;

  const s = summaryOf(summary);
  const cases = s?.cases ?? null;
  const measures = s?.measures ?? null;
  const dispositions = s?.dispositions ?? null;
  const effectiveness = s?.effectiveness ?? null;
  const nonconformances = s?.nonconformances ?? null;
  const inspections = s?.inspections ?? null;
  const inspectionResults = s?.inspectionResults ?? null;
  const legacyItemTypes = s?.legacyItemTypes ?? null;
  const legacyFinishRows = s?.legacyFinishRows ?? null;
  const legacyQaPass1 = s?.legacyQaPass1 ?? null;
  const legacyQaState2 = s?.legacyQaState2 ?? null;
  const legacyQaZero = s?.legacyQaZero ?? null;

  return (
    <div className="qcs-page compact-stack">
      <p className="qcs-boundary" data-testid="case-boundary">{CASE_BOUNDARY}</p>
      <div className="compact-tabs qcs-step-tabs" role="tablist" aria-label="本页办理步骤">
        {CASE_STEP_TABS.map((t) => (
          <button
            key={`${t.no}-${t.label}`}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => onTabChange(t.id)}
          >
            <strong>{t.no}. {t.label}</strong>
            <small>{t.note}</small>
          </button>
        ))}
      </div>

      <header className="compact-surface compact-stack qcs-head">
        <div className="compact-head">
          <div className="qcs-title">
            <p className="qcs-kicker">质量与处置 · 客诉与整改验证</p>
            <h1>客诉调查与效果验证</h1>
          </div>
          <div className="compact-row qcs-head-actions">
            <a className="qcs-link" href="#/page/quality-scope">
              上节点 · 免检与件质量
            </a>
            <a className="qcs-link" href="#/page/procurement">
              下节点 · 需求与报价核准
            </a>
            <button type="button" className="button" onClick={onReload}>
              刷新
            </button>
            <button type="button" className="button" onClick={() => onDrawerOpenChange(true)}>
              口径与来源
            </button>
          </div>
        </div>

        <div className="qcs-stats">
          <div className="qcs-stat">
            <small>客诉</small>
            <strong>{formatNumber(cases)}</strong>
            <span>客诉件数</span>
          </div>
          <div className="qcs-stat">
            <small>措施</small>
            <strong>{formatNumber(measures)}</strong>
            <span>措施条数</span>
          </div>
          <div className="qcs-stat">
            <small>效果验证</small>
            <strong>{formatNumber(effectiveness)}</strong>
            <span>验证条数</span>
          </div>
          <div className="qcs-stat">
            <small>不合格</small>
            <strong>{formatNumber(nonconformances)}</strong>
            <span>不合格条数</span>
          </div>
        </div>

        <div className="qcs-roles" aria-label="相关岗位">
          <span className="qcs-role-label">身份</span>
          {CASE_ROLES.map((role) => (
            <span className="qcs-role" key={role}>
              {role}
            </span>
          ))}
        </div>

        <p className="compact-muted">
          现有数据：客诉与质量案件 {formatNumber(cases)} 件、措施 {formatNumber(measures)} 条、处置决定 {formatNumber(dispositions)} 条、效果验证{' '}
          {formatNumber(effectiveness)} 条、不合格 {formatNumber(nonconformances)} 条；检验单 {formatNumber(inspections)}{' '}
          条历史迁移记录（不是本批正式检验单）、检验结果 {formatNumber(inspectionResults)} 行。本页不展示合成客诉与合成措施编号，案件、措施与验证均为空；先由客诉接待岗保存草稿、独立批准后正式登记。
        </p>
        {loading && !summary ? (
          <p className="compact-muted" role="status">
            正在读取客诉与质量案件数据…
          </p>
        ) : null}
      </header>

      <div className="compact-tabs qcs-tabs" role="tablist" aria-label="客诉与整改验证分区">
        <button type="button" role="tab" aria-selected={tab === 'ledger'} onClick={() => onTabChange('ledger')}>
          ① 客诉台账（登记 / 列表）
        </button>
        <button type="button" role="tab" aria-selected={tab === 'measure'} onClick={() => onTabChange('measure')}>
          ② 调查与措施（计划 / 证据）
        </button>
        <button type="button" role="tab" aria-selected={tab === 'verify'} onClick={() => onTabChange('verify')}>
          ③ 效果验证（复验 / 关案）
        </button>
      </div>

      {error ? (
        <section className="compact-surface qcs-error" role="alert">
          <strong>客诉口径读取失败</strong>
          <p>{error}</p>
          <button type="button" className="button" onClick={onReload}>
            重新读取
          </button>
        </section>
      ) : null}

      {tab === 'ledger' ? (
        <div className="qcs-two-col">
          <section className="compact-surface compact-stack" aria-label="客诉台账">
            <div className="compact-head">
              <h3>客诉台账</h3>
              <span className="compact-count">客诉 {formatNumber(cases)} 件 · 共 {formatNumber(cases)} 条</span>
            </div>
            <div className="compact-row qcs-filters">
              {CASE_STATUS_FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={`qcs-chip${statusFilter === f.key ? ' is-active' : ''}`}
                  aria-pressed={statusFilter === f.key}
                  onClick={() => onStatusFilterChange(f.key)}
                >
                  {f.label}
                </button>
              ))}
              <span className="qcs-spacer" />
              <button
                type="button"
                className="button"
                onClick={() => {
                  onStatusFilterChange('all');
                  onTabChange('ledger');
                }}
              >
                ＋ 新建客诉
              </button>
            </div>
            <div className="qcs-table-scroll">
              <table className="compact-dense qcs-ledger-table" data-no-pager>
                <thead>
                  <tr>
                    <th>客诉号</th>
                    <th>客户</th>
                    <th>产品 / 批次</th>
                    <th>原检验报告</th>
                    <th>登记日期</th>
                    <th>状态</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td colSpan={6} className="qcs-empty-cell">
                      暂无客诉（客诉 {formatNumber(cases)} 件；当前无案件可点选）。
                      正式登记须原客户反馈、真实数量 / 未知批次、原检验 / 观察、检查报告与独立批准。
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="compact-muted">
              现有计数：客诉 {formatNumber(cases)} 件 / 措施 {formatNumber(measures)} 条 / 处置 {formatNumber(dispositions)} 条 / 效果验证{' '}
              {formatNumber(effectiveness)} 条 / 不合格 {formatNumber(nonconformances)} 条；检验单 {formatNumber(inspections)} 条历史迁移记录 /
              检验结果 {formatNumber(inspectionResults)} 行。办理动作尚未开放，本页按空态如实展示，不伪造案件与状态。
            </p>
          </section>

          <div className="compact-stack qcs-right-col">
            <section className="compact-surface compact-stack" aria-label="客诉登记">
              <div className="compact-head">
                <h3>客诉登记</h3>
                <span className="compact-count">新建草稿</span>
              </div>
              <div className="qcs-form-grid">
                <label className="qcs-field">
                  <span>客户</span>
                  <input type="text" disabled placeholder="选择客户（客户来源待补）" />
                </label>
                <label className="qcs-field">
                  <span>诉求类型</span>
                  <select disabled aria-label="诉求类型">
                    {CASE_DEMAND_TYPES.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
                <label className="qcs-field qcs-field-wide">
                  <span>产品 / 批次</span>
                  <input type="text" disabled placeholder="产品、批次或真实数量（未知批次不补默认）" />
                </label>
                <label className="qcs-field qcs-field-wide">
                  <span>原检验报告</span>
                  <input type="text" disabled placeholder="关联原检验报告编号（无报告留空）" />
                </label>
                <label className="qcs-field qcs-field-wide">
                  <span>问题描述</span>
                  <input type="text" disabled placeholder="原客户反馈的问题描述与照片依据" />
                </label>
              </div>
              <div className="compact-row qcs-form-actions">
                <button type="button" className="button" disabled title="该办理尚未开放，本页不保存草稿">
                  存草稿
                </button>
                <button type="button" className="button primary" disabled title="正式登记须有检查报告与独立批准，登记尚未开放">
                  提交登记
                </button>
              </div>
              <p className="compact-muted">
                当前客诉 {formatNumber(cases)} 件；新建草稿、修订草稿、正式登记、调查与措施、独立效果复验、关案独立批准六个办理动作尚未开放，
                本页只展示登记字段口径，不保存草稿、不伪造案件状态。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="现有数据与办理边界">
              <div className="compact-head">
                <h3>现有数据与办理边界</h3>
                <span className="compact-count">可查看 · 办理待开放</span>
              </div>
              <dl className="qcs-facts">
                <dt>可查看</dt>
                <dd>现有计数与说明：客诉 {formatNumber(cases)} / 措施 {formatNumber(measures)} / 处置 {formatNumber(dispositions)} / 效果验证{' '}
                  {formatNumber(effectiveness)} / 检验结果 {formatNumber(inspectionResults)} / 历史迁移记录 {formatNumber(inspections)}</dd>
                <dt>办理待开放</dt>
                <dd>新建草稿 / 修订草稿 / 正式登记 / 调查与措施 / 独立效果复验 / 关案独立批准</dd>
                <dt>现有数据可用</dt>
                <dd>
                  检验项目字典 {formatNumber(legacyItemTypes)} 类；检验结论记在完工明细上（只按原值计数，不编状态名）
                </dd>
              </dl>
            </section>
          </div>
        </div>
      ) : null}

      {tab === 'measure' ? (
        <div className="qcs-two-col">
          <section className="compact-surface compact-stack" aria-label="措施与执行证据">
            <div className="compact-head">
              <h3>措施与执行证据</h3>
              <span className="compact-count">本案 0 条（暂无客诉）</span>
            </div>
            <div className="compact-row qcs-filters">
              <span className="qcs-filter-label">调查与措施</span>
              <button type="button" className="button" disabled title="须先正式登记客诉案件，登记尚未开放">
                保存调查结论
              </button>
              <button type="button" className="button" disabled title="措施计划登记须案件已正式登记，该登记尚未开放">
                添加措施
              </button>
            </div>
            <div className="qcs-flow" aria-label="客诉整改六步路线">
              {CASE_ROUTE_STEPS.map((step, idx) => (
                <React.Fragment key={step.no}>
                  {idx > 0 ? (
                    <span className="qcs-flow-arrow" aria-hidden="true">
                      ›
                    </span>
                  ) : null}
                  <span className="qcs-flow-step" title={`${step.full} · ${step.owner}`}>
                    <i aria-hidden="true">{step.no}</i>
                    {step.label}
                  </span>
                </React.Fragment>
              ))}
            </div>
            <div className="qcs-table-scroll">
              <table className="compact-dense qcs-measure-table" data-no-pager>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>措施</th>
                    <th>责任人</th>
                    <th>计划完成</th>
                    <th>实际完成</th>
                    <th>执行证据</th>
                    <th>状态</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>—</td>
                    <td>—</td>
                    <td>—</td>
                    <td>—</td>
                    <td>—</td>
                    <td>—</td>
                    <td>—</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="qcs-rules">
              规则：调查与措施分离（计划≠完成）；实际执行需责任人、实际完成时间与证据；措施 / 验证 / 客户回应 / 商业条件与独立批准齐备才可关案。
            </p>
            <p className="compact-muted">
              暂无措施：措施 {formatNumber(measures)} 条、客户回应记录 0 条；先由客诉接待岗正式登记客诉（客诉 {formatNumber(cases)} 件）后，才能登记调查结论与措施计划。本页不伪造措施与执行证据。
            </p>
          </section>

          <div className="compact-stack qcs-right-col">
            <section className="compact-surface compact-stack" aria-label="调查与措施规则">
              <div className="compact-head">
                <h3>调查与措施规则</h3>
                <span className="compact-count">计划≠完成</span>
              </div>
              <dl className="qcs-facts">
                {CASE_RULES.map((r) => (
                  <React.Fragment key={r.title}>
                    <dt>{r.title}</dt>
                    <dd>{r.body}</dd>
                  </React.Fragment>
                ))}
              </dl>
              <div className="qcs-handoff">
                {CASE_HANDOFF.map((h) => (
                  <div key={h.role} className="qcs-handoff-item">
                    <strong>{h.role}</strong>
                    <span>{h.duty}</span>
                  </div>
                ))}
              </div>
              <p className="compact-muted">
                当前无客诉可登记调查结论或措施；办理动作尚未开放，本页只展示口径与岗位边界。
              </p>
            </section>
          </div>
        </div>
      ) : null}

      {tab === 'verify' ? (
        <>
          <div className="qcs-two-col">
            <section className="compact-surface compact-stack" aria-label="独立效果复验">
              <div className="compact-head">
                <h3>独立效果复验</h3>
                <span className="compact-count">待复验 0</span>
              </div>
              <div className="qcs-form-grid">
                <label className="qcs-field">
                  <span>复验人</span>
                  <select disabled aria-label="复验人">
                    <option>独立复验岗</option>
                  </select>
                </label>
                <label className="qcs-field">
                  <span>复验窗口</span>
                  <input type="text" disabled placeholder="起止时间（来源待填）" />
                </label>
                <label className="qcs-field qcs-field-wide">
                  <span>复发范围</span>
                  <input type="text" disabled placeholder="批次 / 数量 / 范围（按实际证据）" />
                </label>
                <label className="qcs-field qcs-field-wide">
                  <span>结论</span>
                  <select disabled aria-label="复验结论">
                    <option>有效</option>
                    <option>无效</option>
                    <option>暂不能确定</option>
                  </select>
                </label>
              </div>
              <div className="compact-row qcs-form-actions">
                <button type="button" className="button" disabled title="独立复验须由措施执行人以外的人办理，办理尚未开放">
                  保存复验
                </button>
                <button type="button" className="button primary" disabled title="关案前须核齐 5 项，关案尚未开放">
                  提交关案批准
                </button>
              </div>
              <p className="compact-muted">
                暂无待复验客诉（效果验证 {formatNumber(effectiveness)} 条）；复验须独立人、明确窗口与复发范围，结论有效 / 无效 /
                暂不能确定，保存为追加记录不改旧结论。
              </p>
            </section>

            <section className="compact-surface compact-stack" aria-label="关案前核对">
              <div className="compact-head">
                <h3>关案前核对</h3>
                <span className="compact-count">5 项</span>
              </div>
              <div className="qcs-table-scroll">
                <table className="compact-dense qcs-check-table" data-no-pager>
                  <thead>
                    <tr>
                      <th>核对项</th>
                      <th>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {CASE_CLOSE_CHECKS.map((item) => (
                      <tr key={item}>
                        <td>{item}</td>
                        <td>
                          <span className="qcs-badge">未开始</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="qcs-rules">关案不代办退款或质量放行；完工质量原值口径未统一前按原值计数。</p>
            </section>
          </div>

          <section className="compact-surface compact-stack" aria-label="完工质量原值计数">
            <div className="compact-head">
              <h3>完工质量原值与历史检验结论</h3>
              <span className="compact-count">
                检验项目字典 {formatNumber(legacyItemTypes)} 类 · 检验单 {formatNumber(inspections)} 条历史迁移记录
              </span>
            </div>
            <div className="compact-row qcs-summary-row" aria-label="完工明细质量原值计数">
              <span className="qcs-sum-chip">完工明细 {formatNumber(legacyFinishRows)} 行</span>
              <span className="qcs-sum-chip">质量原值=1 {formatNumber(legacyQaPass1)} 行</span>
              <span className="qcs-sum-chip">质量原值=2 {formatNumber(legacyQaState2)} 行</span>
              <span className="qcs-sum-chip">质量原值=0（未检）{formatNumber(legacyQaZero)} 行</span>
              <span className="qcs-sum-chip">检验结果 {formatNumber(inspectionResults)} 行</span>
            </div>
            <p className="compact-muted">
              完工质量原值口径尚未统一（分别对应 0 正常 / 1 返工 / 2 报废 / 未检），本页只按原值计数、不编状态名。检验结果
              当前 {formatNumber(inspectionResults)} 行；上游检验产出检验结果与不合格后，客诉才能关联原检验事实与批次。
            </p>
          </section>
        </>
      ) : null}

      {drawerOpen ? (
        <aside className="compact-drawer qcs-drawer" aria-label="口径与来源">
          <header>
            <strong>口径与来源</strong>
            <button type="button" className="button" onClick={() => onDrawerOpenChange(false)}>
              关闭
            </button>
          </header>
          <div className="compact-stack">
            <section>
              <h4>真实来源与当前计数</h4>
              <ul className="qcs-list">
                <li>
                  现有数据：客诉 {formatNumber(cases)} 件、措施 {formatNumber(measures)} 条、处置决定{' '}
                  {formatNumber(dispositions)} 条、效果验证 {formatNumber(effectiveness)} 条、不合格 {formatNumber(nonconformances)} 条、检验单{' '}
                  {formatNumber(inspections)} 条历史迁移记录、检验结果 {formatNumber(inspectionResults)} 行。
                </li>
                <li>
                  处置范围 0、处置证据 0、检验观察 0、检验特性{' '}
                  {formatNumber(s?.characteristics ?? null)}、测量尝试 0、现场发生 0；客诉相关记录全部 0 行。
                </li>
                <li>
                  现有数据只有检验项目字典 {formatNumber(legacyItemTypes)} 类可用；独立检验台账 {formatNumber(s?.legacyInspectionProbe ?? null)}{' '}
                  行（本来就空）；检验结论记在完工明细上：完工 {formatNumber(legacyFinishRows)} 行中质量原值=1 有{' '}
                  {formatNumber(legacyQaPass1)} 行、=2 有 {formatNumber(legacyQaState2)} 行、=0（未检）{formatNumber(legacyQaZero)} 行。
                </li>
                <li>
                  原合成客诉与合成措施编号已移除；本页不展示任何合成案件。六个办理动作尚未开放，页面写按钮全部禁用并说明。
                </li>
              </ul>
            </section>

            <section>
              <h4>6 动作与边界</h4>
              <ul className="qcs-list">
                {CASE_ACTIONS.map((a) => (
                  <li key={a.key}>
                    {a.name}：{a.desc}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h4>6 步路线（责任岗与完成边界）</h4>
              <ul className="qcs-list">
                {CASE_ROUTE_STEPS.map((step) => (
                  <li key={step.no}>
                    0{step.no} {step.full}（{step.owner}）：开始前 {step.before}；边界 {step.boundary}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h4>未知回执与缺源</h4>
              <ul className="qcs-list">
                <li>原结果未知：保留原请求号与内容查询，不重复登记、不重做措施或复验；未查到也不能再建重复案件。</li>
                <li>
                  缺项：原客户反馈 / 照片、真实数量 / 批次、原检验 / 观察、检查报告与独立批准，分别找原责任岗；允许登记草稿但不正式登记。
                </li>
                <li>登记前可改；登记后追加修订与追加记录均不改旧原件，历史保留。</li>
              </ul>
            </section>

            <section>
              <h4>后继岗位与不能越过的责任</h4>
              <ul className="qcs-list">
                {CASE_HANDOFF.map((h) => (
                  <li key={h.role}>
                    {h.role}：{h.duty}
                  </li>
                ))}
                <li>本节点产生交接（措施交责任部门 / 供应商整改、效果验证交独立人、关案交客户回应与商业处理）与待办；不直接产生消息。</li>
              </ul>
            </section>

            <section>
              <h4>身份覆盖与待办推送口径</h4>
              <p className="compact-muted">
                本页按 4 岗位（客诉接待 / 调查责任岗 / 独立复验岗 / 关案批准岗）展示口径；客诉待调查、措施逾期、效果验证待办、关案待批可推送到质量群 /
                责任部门群 / 供应商协调群作为可认领通知，责任人确认后回执落入措施或验证记录；是否强制回执待业务确认。退款与质量放行另办，不随关案自动发生。
              </p>
            </section>
          </div>
        </aside>
      ) : null}
      <DesignTool title="客诉页技术核查说明"><p>域编号 QLT-04 / N37 只在设计核查区出现；右侧节点说明以原 QLT 编号标注的字典口径（N35 / N36 / N37）属历史记录，仅此保留；原「读 1 已接 · 写 6 待接」实现清单已改为业务说法「可查看 · 办理待开放」，六个办理动作未挂服务写入，页面写按钮全部禁用；原数据表名（quality_case / inspection_result 等）不再出现在正文。</p></DesignTool>
    </div>
  );
}
