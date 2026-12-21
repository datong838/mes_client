/**
 * MasterImportsWorkspace —— /page/master-imports（平台治理 · 主资料与受控导入）
 *
 * F7：本页原来是视觉稿移植，整页跑本地样张数据（原 fixtures 文件，943 行 / 202 处演练编号 /
 * `synthetic: true`，明细见 F7 执行记录），在内存里造法人草稿、导入批次、期初批次、退役执行与回执。
 * 现在改成只读真库：
 *   · 主资料口径、法人 / 场地真行、四类暂存真行数、已存导入草稿、退役申请 —— 全部来自
 *     `GET /api/tnet/page/master-imports-board`（一表一 count，端点里不拼假值）
 *   · 真库没有的东西（受控导入模板 0、期初批次 0、法人/场地草稿写入端点）→ 逐 tab 显式空态，
 *     动作按钮保留位置但禁用并写明原因：不造草稿、不造回执、不把"空"写成"已完成"
 *
 * UI 结构（页头 / 待办 / 5 个 tab / 工具栏 / 左主右辅 / 例外区 / 弹层）与视觉稿一致，只换数据源。
 */
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {PlatformTodo, PlatformExceptions} from '../documentJourneyVisual/platformSurface';
import { type NodeStepperStep } from '../../../components/visualShared/NodeStepper';
import {DesignTool} from '../../../components/visualShared/DesignReviewTools';
import MasterImportsRealityReview from './MasterImportsRealityReview';
// N58 · ADM-02 主资料与受控导入：四节点定位条（主资料 → 受控导入 → 期初批次 → 退役）。
// 只做定位与相邻只读跳转，不办理、不写任何业务状态（B08 纪律）。
export const MI_NODE_STEPS: NodeStepperStep[] = [
  { no: 1, label: '主资料', hint: '本页：法人 1、场地 1、标签模板 53；主资料口径来自 master-imports-board', state: 'current' },
  { no: 2, label: '受控导入', hint: '受控导入模板 0、导入草稿 0（五项动作暂未开放办理）', state: 'todo' },
  { no: 3, label: '期初批次', hint: '期初批次 0；新库无写入端点', state: 'todo' },
  { no: 4, label: '退役', hint: '退役申请 0；draft/retirement 写端点空体校验 400', state: 'todo' },
];
export const MI_STEPPER_GOAL = '主资料 → 受控导入 → 期初批次 → 退役';
export const MI_STEPPER_HINT = '本页实际数据：法人 1、场地 1、标签模板 53 是现有台账；受控导入模板 0、导入草稿 0、期初批次 0、退役申请 0（五项动作暂未开放办理），本页仅供查看。';
// P51：4 节点换名死子链路（主资料/受控导入/期初批次/退役 全无 route、复述页内四块数据区）整条不画；
// 常量保留导出供测试。页头加只读范围一句。
export const MI_BOUNDARY = '本页只读核对法人、场地、标签模板与受控导入 / 期初 / 退役底数；受控导入、期初批次、退役等写动作尚未开放，按规则准备与核对资料。';
// R35 甲档：4 段可点步骤条（序号+名称+括注），任意点不强制顺序；1 段→法人资料，2 段→受控导入，3 段→期初批次，4 段→主资料退役。
export const MI_STEP_TABS = [
  { no: 1, id: 'legalEntity', label: '主资料', note: '法人 / 场地底数' },
  { no: 2, id: 'import', label: '受控导入', note: '模板与暂存' },
  { no: 3, id: 'opening', label: '期初批次', note: '期初输入批次' },
  { no: 4, id: 'retirement', label: '退役', note: '退役申请' },
] as const;
import {AiWorkspaceReview} from '../../../components/chainNav/AiReviewLink';
import './masterImports.css';

/* platformSurface / AiReviewLink 是无类型 JS 组件，默认参数把 props 推成 never[]；
   这里只做本地类型放宽，不改公共组件。 */
const Todo = PlatformTodo as unknown as (p: Record<string, unknown>) => React.ReactElement;
const Exceptions = PlatformExceptions as unknown as (p: Record<string, unknown>) => React.ReactElement;

type Source = {type: string; table: string; label: string; rowCount: number; status: string};
type Draft = {id: string; type: string; table: string; rowCount: number; status: string; createdAt: string; rowKeys: string[]};
type Retirement = {id: string; entityType: string; entityCode: string; reason: string; status: string; requestedAt: string};
type LegalEntity = {code: string; name: string; functionalCurrency: string; status: string; version: string};
type Site = {code: string; name: string; timezone: string; status: string; version: string};
type Board = {
  summary: {
    legalEntities: number; legalEntityName: string; sites: number; partners: number; employees: number;
    labelTemplates: number; importTemplates: number; manifestRevisions: number; manifestItems: number;
    openingBatches: number; importDrafts: number; retirements: number;
  };
  legalEntities: LegalEntity[];
  sites: Site[];
  sources: Source[];
  drafts: Draft[];
  retirements: Retirement[];
  evidence: string;
};

const GROUPS: Array<[string, string, string]> = [
  ['import', '受控导入', '按固定模板校验完整业务单元，再按原批准提交；预览不产生正式身份。'],
  ['legalEntity', '法人资料', '编制与完整修订，独立批准后发布；本位币与既往交易分开。'],
  ['site', '场地资料', '受控维护名称与时区；不改变过去业务日，也不授数据库权限。'],
  ['opening', '期初批次', '核期初来源与余额后批准指定输入集合；后续领域过账另行办理。'],
  ['retirement', '主资料退役', '核全量引用，申请、批准、执行分开；保留历史与获准收尾范围。'],
];

const ROUTES: Record<string, Array<[string, string]>> = {
  import: [
    ['核模板与文件', '导入岗核固定模板、精确目标、原文件、稳定行键及字段读取权。'],
    ['看完整预览', '规范化全部业务单元；逐行检查缺项、重复、币种与来源，预览只形成报告。'],
    ['独立核批次', '业务责任岗核完整行集、原文件/映射/报告/模式/来源及目标权限；新预览不自批。'],
    ['按原集合提交', '整批模式全部成功或回滚；独立单元模式保留逐单元真实结果，不自动降级。'],
    ['核原回执与交接', '未知只查原请求号；草稿导入成功后仍须校验审批发布，不能当法人已生效。'],
  ],
  legalEntity: [
    ['核法人原身份', '财务主体维护岗核当前资料、原证据、已发生交易和不可改字段。'],
    ['编制完整草稿', '建立新身份或修改既存身份，完整保存字段与来源，不改正式对象。'],
    ['独立校验审批', '当前正文、修订、目标、依赖、报告、生效时刻须与原批准一致。'],
    ['发布并留历史', '写正式身份与独立内容版；已有交易后不可改本位币或迁移债务。'],
    ['交财务治理', '账套、期间与跨主体经营责任另行办理，本页不创建余额。'],
  ],
  site: [
    ['核场地与日历', '组织维护岗核真实场地、有效时区与经营日历使用情况。'],
    ['编制完整草稿', '完整保存代码/名称/时区和证据；改稿不改变过去业务日。'],
    ['独立校验审批', '核原稿修订、依赖、报告和批准；缺批准正常阻断。'],
    ['发布受控身份', '形成正式场地身份与内容版，既往单据仍按原日历解释。'],
    ['交组织与权限', '人员组织、场地范围和资源日历按各自责任链办理。'],
  ],
  opening: [
    ['冻结期初来源', '导入责任岗按截点和实际范围核完整自然来源，旧新并行来源不可重复。'],
    ['按维度对账', '实物量、货权/保管、在外/预留、金额和币种分别核；未知不是零。'],
    ['核独立批准', '核同一原预览批次、输入集合、来源摘要及真实核对报告。'],
    ['保存本批批准', '仅保存该批输入集合批准，没有库存、资金或会计过账。'],
    ['交各领域正式办理', '库存/债务/人事等真实领域写入者各自复核来源防重与当前许可。'],
  ],
  retirement: [
    ['查完整影响', '主资料责任岗核具体类型/父身份/版本和全部当前引用，未采全就停。'],
    ['申请有限停用', '列出有限既存收尾任务及动作时窗，申请不等实际退役。'],
    ['独立批准范围', '批准岗与申请人分离，引用、例外和生效时刻必须一致。'],
    ['执行前重核', '执行岗再次核当前引用与批准；新增引用或改范围均阻断。'],
    ['保历史与后继守卫', '禁止新业务使用，历史不删；已有义务仅按获准动作和时限收尾。'],
  ],
};

const ACTION_NAMES: Record<string, string[]> = {
  import: ['预览法人草稿导入', '提交已校验完整批次'],
  legalEntity: ['新建法人变更草稿', '完整修订法人草稿', '发布获准法人资料'],
  site: ['新建场地变更草稿', '完整修订场地草稿', '发布获准场地资料'],
  opening: ['批准期初输入批次'],
  retirement: ['申请主资料退役', '批准退役范围', '执行获准退役'],
};

/** 每个 tab 的阻断口径：真库里到底缺什么，用哪个 count 证明。 */
function blockerOf(group: string, b: Board): {title: string; reason: string; next: string} {
  if (group === 'import') {
    return {
      title: '还没有受控导入模板，预览与提交都不成立',
      reason: `受控导入模板 ${b.summary.importTemplates} 条 / 目标清单版本 ${b.summary.manifestRevisions} 条 / `
        + `目标清单项 ${b.summary.manifestItems} 条 —— 还没有发布过模板，无法固定三列模板、映射与目标。`,
      next: '由导入岗先发布固定模板版本（主体代码 / 法定名称 / 本位币），再办预览与提交；本页不代造模板。',
    };
  }
  if (group === 'legalEntity' || group === 'site') {
    const label = group === 'legalEntity' ? '法人' : '场地';
    return {
      title: `现有${label}正式资料可查，但${label}变更草稿办理尚未开放`,
      reason: `正式${label} ${group === 'legalEntity' ? b.summary.legalEntities : b.summary.sites} 条可读；${label}变更草稿与发布办理尚未开放，`
        + '此前界面上的草稿版本与已发布状态均为本地演示数据。',
      next: `等${label}变更草稿与独立批准办理开放后，再按"草稿 → 独立批准 → 发布"办理；当前只读。`,
    };
  }
  if (group === 'opening') {
    return {
      title: '还没有期初批次',
      reason: `期初批次 ${b.summary.openingBatches} 条，也没有期初预览批次或输入集合来源；批准对象不存在。`,
      next: '由期初责任岗先冻结实物与价值两类来源，形成可批准的输入集合；本页不预置批次。',
    };
  }
  return {
    title: '退役只有待决申请，批准与执行办理尚未开放',
    reason: `退役申请 ${b.summary.retirements} 条（均为待决），批准与执行办理尚未开放；`
      + '把待决写成"已退役"会造成新业务误引用。',
    next: '由批准岗与执行岗在各自工作区办理；本页只读展示原申请与影响范围。',
  };
}

const EXCEPTIONS = [
  {title: '预览 ≠ 正式身份', text: '预览只保存完整预览报告与可冻结输入，不调用目标领域正式提交；导入成功也只得到法人草稿，仍须校验审批发布。', tone: 'info'},
  {title: '导入逐行修正，不整批重做', text: '错误预览保留输入集合并逐项修正后重新预览；独立单元模式已成功的单元不重做，被拒单元核其原冲突。', tone: 'warn'},
  {title: '原回执未达 ≠ 未执行', text: '提交后未收到回执时只按同一原请求号查询，不换文件、不改范围补提交，也不把未知改成失败。', tone: 'danger'},
  {title: '期初批准 ≠ 库存或财务过账', text: '只批准指定期初批次及输入集合；实物、价值、债务与人事期初仍由各自领域实际过账。', tone: 'info'},
  {title: '退役 ≠ 删除历史', text: '退役不删除原物料、历史收货或未尽义务，只限制未来使用与获准收尾；实体报废、余额清零与退款另行办理。', tone: 'info'},
  {title: '草稿 ≠ 批准 ≠ 生效', text: '新建与修订只保存草稿及来源；发布另办，且须与独立批准固定同一原稿、完整正文与生效时刻。', tone: 'warn'},
];

function Panel({title, close, children}: {title: string; close: () => void; children: React.ReactNode}) {
  const ref = useRef<HTMLElement | null>(null);
  const back = useRef<Element | null>(null);
  useEffect(() => {
    back.current = document.activeElement;
    ref.current?.focus();
    return () => {
      const el = back.current as HTMLElement | null;
      if (el?.isConnected) el.focus?.();
    };
  }, [title]);
  return (
    <div className="imports-overlay" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <section
        className="imports-panel" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}
        ref={(el) => { ref.current = el; }}
        onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } }}
      >
        <header><h2>{title}</h2><button className="button" onClick={close}>关闭并返回</button></header>
        {children}
      </section>
    </div>
  );
}

export default function MasterImportsWorkspace() {
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState('');
  const [stepNo, setStepNo] = useState(1);
  const [group, setGroup] = useState('import');
  const [panel, setPanel] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/master-imports-board', {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: Board) => { if (alive) setBoard(d); })
      .catch((e: Error) => { if (alive) setError(e.message); });
    return () => { alive = false; };
  }, []);

  const todoRows = useMemo(() => {
    const s = board?.summary;
    return [
      {id: 'import', no: '', name: '受控导入 · 法人草稿批次', note: '固定模板三列，逐完整业务单元校验', amount: String(s?.importTemplates ?? '—'), amountNote: '导入模板版本（现有）', owner: '主资料导入岗', status: s?.importTemplates ? '模板已就绪，可办预览' : '无模板，不能预览', tone: s?.importTemplates ? 'done' : 'warn'},
      {id: 'legalEntity', no: '', name: '法人资料变更', note: '代码、法定名称与本位币', amount: String(s?.legalEntities ?? '—'), amountNote: '正式法人（现有）', owner: '财务主体维护岗', status: '只读，草稿办理尚未开放', tone: 'warn'},
      {id: 'site', no: '', name: '场地资料维护', note: '名称与经营时区', amount: String(s?.sites ?? '—'), amountNote: '正式场地（现有）', owner: '组织维护岗', status: '只读，草稿办理尚未开放', tone: 'warn'},
      {id: 'opening', no: '', name: '期初输入批次', note: '实物与价值两类来源分别核', amount: String(s?.openingBatches ?? '—'), amountNote: '期初批次（现有）', owner: '期初批准岗', status: '无批次，不能批准', tone: 'warn'},
      {id: 'retirement', no: '', name: '主资料退役', note: '全量引用与有限收尾范围', amount: String(s?.retirements ?? '—'), amountNote: '退役申请（现有）', owner: '主资料退役岗', status: '待决申请，批准办理尚未开放', tone: 'info'},
    ];
  }, [board]);

  const block = board ? blockerOf(group, board) : null;
  const actions = ACTION_NAMES[group] ?? [];
  const current = GROUPS.find((g) => g[0] === group) ?? GROUPS[0];

  return (
    <>
    <p className="mi-boundary" data-testid="mi-boundary">{MI_BOUNDARY}</p>
    <div className="compact-tabs mi-step-tabs" role="tablist" aria-label="本页办理步骤">{MI_STEP_TABS.map(t=><button key={t.no} type="button" role="tab" aria-selected={stepNo===t.no} onClick={()=>{setStepNo(t.no);setGroup(t.id);}}><strong>{t.no}. {t.label}</strong><small>{t.note}</small></button>)}</div>
    <MasterImportsRealityReview />
    <main className="imports-workspace">
      <p className="imports-note" role="note">
        {error ? `主资料口径读取失败：${error}` : board ? board.evidence : '正在读取现有主资料口径…'}
      </p>

      <div className="doc-chain-links mi-chain-links"><a href="#/page/account-access">← 上一环节：账号、角色与权限</a><a href="#/page/configuration-governance">下一环节：规则与验证能力管理 →</a></div><header className="imports-heading">
        <div>
          <p className="imports-eyebrow">平台治理 · 主资料与受控导入</p>
          <h1>主资料变更与批次治理</h1>
          <p className="ui-hint">固定原件、核完整范围，分清草稿、批准与正式生效。</p>
        </div>
      </header>

      {board && (
        <section className="imports-review" role="status" aria-label="现有主资料口径">
          <strong>
            {`现有数据：法人 ${board.summary.legalEntities} 个（${board.summary.legalEntityName}）、场地 ${board.summary.sites} 个、`
              + `商业伙伴 ${board.summary.partners} 个、员工 ${board.summary.employees} 人、标签模板版本 ${board.summary.labelTemplates} 个；`
              + `受控导入模板 ${board.summary.importTemplates} 个、导入目标清单 ${board.summary.manifestRevisions} 个。`}
          </strong>
          <p>本页仅查看现有业务数据：正式法人/场地按现有记录展示，草稿、导入批次、期初批次与退役执行只显示已存在的记录，缺什么就写明缺什么。</p>
        </section>
      )}

      <Todo
        dense
        title="当前待办与主资料事项"
        note="本页仅查看现有业务数据；下面每行的数字都取自现有记录，不是页面预设。"
        rows={todoRows}
        value={group}
        onChange={(v: string) => setGroup(v)}
      />

      <nav className="imports-tabs" aria-label="主资料办理任务">
        {GROUPS.map(([key, name]) => (
          <button className={`button${group === key ? ' primary' : ''}`} key={key} onClick={() => setGroup(key)}>{name}</button>
        ))}
      </nav>

      <div className="imports-toolbar">
        <button className="button" onClick={() => setPanel('route')}>办理前看完整路线</button>
        <button className="button" onClick={() => setPanel('conditions')}>核当前条件与权限</button>
        <button className="button" onClick={() => setPanel('history')}>查原稿与历史</button>
      </div>

      <div className="imports-layout">
        <section className="surface imports-main">
          <div className="imports-section-heading">
            <h2>{current[1]}</h2>
            <span className="imports-badge">{block ? '暂缺' : '只读'}</span>
          </div>
          <p className="inline-note">{current[2]}</p>

          {block && (
            <section className="imports-alert" role="status" aria-label={`${current[1]}阻断口径`}>
              <strong>{block.title}</strong>
              <p>{block.reason}</p>
              <p>{block.next}</p>
            </section>
          )}

          {group === 'import' && board && (
            <>
              <h3>四类导入暂存（现有记录数）</h3>
              <div className="imports-table-scroll">
                <table>
                  <thead><tr><th>来源类</th><th>暂存表</th><th>现有记录数</th><th>状态</th></tr></thead>
                  <tbody>
                    {board.sources.map((s) => (
                      <tr key={s.type}><td>{s.label}</td><td>{s.table}</td><td>{s.rowCount.toLocaleString('zh-CN')}</td><td>暂存待导入</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>暂存表只是待导入行；没有模板版本就不能预览或提交，行数多也不等于导入过。</p>
              <h3>已存导入草稿（{board.drafts.length} 条）</h3>
              {board.drafts.length ? (
                <div className="imports-table-scroll">
                  <table>
                    <thead><tr><th>草稿</th><th>来源类</th><th>暂存表</th><th>行数</th><th>列</th><th>建立时间</th></tr></thead>
                    <tbody>
                      {board.drafts.map((d) => (
                        <tr key={d.id}>
                          <td>{d.id}</td><td>{d.type}</td><td>{d.table}</td><td>{d.rowCount}</td>
                          <td>{d.rowKeys.join(' / ') || '—'}</td>
                          <td>{d.createdAt ? d.createdAt.slice(0, 19).replace('T', ' ') : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <p>现有数据没有已存导入草稿。</p>}
            </>
          )}

          {(group === 'legalEntity' || group === 'site') && board && (
            <>
              <h3>现有正式资料</h3>
              <div className="imports-table-scroll">
                <table>
                  {group === 'legalEntity' ? (
                    <>
                      <thead><tr><th>代码</th><th>法定名称</th><th>本位币</th><th>状态</th><th>版本</th></tr></thead>
                      <tbody>{board.legalEntities.map((x) => (
                        <tr key={x.code}><td>{x.code}</td><td>{x.name}</td><td>{x.functionalCurrency}</td><td>{x.status}</td><td>{x.version}</td></tr>
                      ))}</tbody>
                    </>
                  ) : (
                    <>
                      <thead><tr><th>代码</th><th>名称</th><th>经营时区</th><th>状态</th><th>版本</th></tr></thead>
                      <tbody>{board.sites.map((x) => (
                        <tr key={x.code}><td>{x.code}</td><td>{x.name}</td><td>{x.timezone}</td><td>{x.status}</td><td>{x.version}</td></tr>
                      ))}</tbody>
                    </>
                  )}
                </table>
              </div>
              <p>以上是正式身份的当前值，按现有记录读；本页不改写，也不产生草稿。</p>
            </>
          )}

          {group === 'opening' && board && (
            <>
              <h3>期初来源</h3>
              <div className="imports-table-scroll">
                <table>
                  <thead><tr><th>来源类别</th><th>现有批次</th><th>当前值</th><th>说明</th></tr></thead>
                  <tbody>
                    <tr><td>库存价值</td><td>{board.summary.openingBatches}</td><td>未取得</td><td>期初批次表为空，金额不换算成实物数量</td></tr>
                    <tr><td>实物库存</td><td>{board.summary.openingBatches}</td><td>未取得</td><td>预留与在外须按原批次核，未知不是零</td></tr>
                  </tbody>
                </table>
              </div>
            </>
          )}

          {group === 'retirement' && board && (
            <>
              <h3>退役申请（{board.retirements.length} 条）</h3>
              {board.retirements.length ? (
                <div className="imports-table-scroll">
                  <table>
                    <thead><tr><th>对象类型</th><th>对象代码</th><th>原因</th><th>状态</th><th>申请时间</th></tr></thead>
                    <tbody>
                      {board.retirements.map((r) => (
                        <tr key={r.id}>
                          <td>{r.entityType}</td><td>{r.entityCode}</td><td>{r.reason}</td><td>{r.status}</td>
                          <td>{r.requestedAt ? r.requestedAt.slice(0, 19).replace('T', ' ') : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <p>现有数据没有退役申请。</p>}
              <p>退役不删除原对象、历史单据或未尽义务；申请不等于已退役。</p>
            </>
          )}

          <div className="imports-actions">
            {actions.map((name, i) => (
              <button
                className={`button${i === actions.length - 1 ? ' primary' : ''}`}
                key={name}
                disabled
                title={block ? `${block.title}：${block.next}` : '办理尚未开放'}
              >{name}</button>
            ))}
          </div>
        </section>

        <aside className="imports-side">
          <section className="surface">
            <details>
              <summary>完整办理路线</summary>
              <ol className="imports-mini-route">
                {(ROUTES[group] ?? []).map(([t, d], i) => (
                  <li key={t}><button className="link" onClick={() => setPanel(`step-${i}`)}>{i + 1}. {t}</button><p>{d}</p></li>
                ))}
              </ol>
            </details>
          </section>
          <section className="surface">
            <h2>后继岗位</h2>
            <p>
              {group === 'import' ? '导入成功后仍由财务主体维护岗校验、送审与发布，本页不代替。'
                : group === 'opening' ? '库存、财务与人事责任岗按各自专用写入者核实际开账，不因本批准自动产生余额。'
                  : group === 'retirement' ? '相关业务写入者持续核停用与限时继续范围；完整引用未明时不宣称可安全停用。'
                    : '正式身份发布后，账套、经营日历、组织权限与其他用途资格仍须各自办理。'}
            </p>
            <button className="button" onClick={() => setPanel('handoff')}>查看交接责任</button>
          </section>
          <section className="surface">
            <h2>当前原记录</h2>
            <p>
              {board
                ? `导入草稿 ${board.summary.importDrafts} 条 · 退役申请 ${board.summary.retirements} 条 · 期初批次 ${board.summary.openingBatches} 批（全部取自现有业务数据）`
                : '正在读取现有数据…'}
            </p>
          </section>
        </aside>
      </div>

      <Exceptions title="例外与结果" note="以下情形各自独立判定，不能用前一步的结果替代。" items={EXCEPTIONS} />

      <DesignTool title="主资料导入页技术核查说明"><p>域编号 ADM-02；原 4 节点子链路（主资料/受控导入/期初批次/退役，全无 route）已停渲染；构建器口径「新库无写入端点 / draft/retirement 写端点空体校验 400 / 五动作无写入服务 / master-imports-board」移入本核查区，客户可见统一为「尚未开放 / 现有数据」。</p></DesignTool>
    <details className="mimp-ai ai-block">
        <summary>AI 辅助核对 · 主资料导入</summary>
        <p className="ai-review-why"><strong>为什么要核</strong>受控主数据要一次性导入；先核字段与来源版本，避免导入后污染其他工作区。</p>
        <ol>
          <li><strong>确认资料范围：</strong>核对本次模板、目标和填写模式。</li>
          <li><strong>查看候选与依据：</strong>对照原文和建议；来源不足时不把对照写成已经预览。</li>
          <li><strong>人工决定：</strong>由配置岗选择是否预览或提交；批准另办。</li>
        </ol>
        <AiWorkspaceReview ws="masterImport" group="document" role="文控员" script={undefined}/>
        <p>来源变化或读取权限变化时需重新核对；预览与提交分别由责任岗办理。</p>
      </details>

      {panel && (
        <Panel
          title={panel === 'route' ? '办理前：完整办事路线'
            : panel === 'conditions' ? '当前依据与岗位权限'
              : panel === 'history' ? '原稿与原办理历史'
                : panel === 'handoff' ? '后继责任与交接'
                  : `第 ${Number(panel.slice(5)) + 1} 步`}
          close={() => setPanel(null)}
        >
          {panel === 'route' && (
            <ol className="imports-route">
              {(ROUTES[group] ?? []).map(([t, d], i) => (
                <li key={t}><button className="button" onClick={() => setPanel(`step-${i}`)}>{i + 1}. {t}</button><p>{d}</p></li>
              ))}
            </ol>
          )}
          {panel.startsWith('step-') && (
            <>
              <p>{(ROUTES[group] ?? [])[Number(panel.slice(5))]?.[1]}</p>
              <p>本步缺原件、权限受限或原结果未知时，先交原责任岗位核清，不补零或代签。</p>
              <button className="button" onClick={() => setPanel('route')}>返回完整路线</button>
            </>
          )}
          {panel === 'conditions' && (
            <>
              <h3>当前岗位用途</h3>
              <p>本页只读查看现有数据：可读取法人、场地、暂存行数与已存记录；编制、提交、批准与执行办理尚未开放。</p>
              <p>岗位权限不能代替业务批准；批准也不等于领域过账。</p>
            </>
          )}
          {panel === 'history' && (
            <>
              <p>现有原记录只有导入草稿与退役申请两类，逐条列在对应 tab；没有历史回执记录，因此不展示「已提交/已批准」的本地记录。</p>
              {board && (
                <ul>
                  <li>导入草稿：{board.drafts.length} 条（{board.drafts.map((d) => d.type || d.id).join('、') || '—'}）</li>
                  <li>退役申请：{board.retirements.length} 条（{board.retirements.map((r) => `${r.entityType}:${r.entityCode}`).join('、') || '—'}）</li>
                </ul>
              )}
            </>
          )}
          {panel === 'handoff' && (
            <>
              <ol className="imports-route">
                {(ROUTES[group] ?? []).map(([t, d]) => (<li key={t}><h3>{t}</h3><p>{d}</p></li>))}
              </ol>
              <p className="inline-note">本页没有数据库直连、终端同步、任意表导入、通知发送，也不创建其他域的实际库存/财务/组织事实。</p>
              <button className="button" onClick={() => setPanel('route')}>返回整件事路线</button>
            </>
          )}
        </Panel>
      )}
    </main>
    </>
  );
}
