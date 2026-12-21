// @ts-nocheck — 视觉稿移植（九十三节）
//
// 2026-12-10（Q63）：本页原来是一台「客户确认沙盒」——27 个案例 + 2,658 行合成请求/响应
// （假客户/法人、假规格版本、假联系人与假回复原话），把合成 payload 当「独立批准」的证据展示。
// 按用户要求（不存在演练数据，静态假数据一律去掉）：
//   · 删掉 engineeringApprovals.ts 与 engineeringModel.ts（状态机）；
//   · 本页只保留**规则文案**（10 个动作的口径、6 个办理环节、26 条边界规则）；
//   · 页面不出现任何客户名、规格版本号与回复原话。
//
// 2026-12-17（N06 · SAL-05 客户工程确认 紧凑版 · B08 共享件）：
//   · 2026-12-18 复审：删顶部子链路节点条（4 个节点只是主链 4 个页面换名复述），只保留上方业务链定位；
//   · 客户产品资料清单走真实服务端分页（page / pageSize，total=905，不再一次取 200 条后截断）；
//   · 10 步角色链压成紧凑轨迹条；办理区与时间线并排为「左办理 · 右时间线」两栏；
//   · 动作口径 / 办理路线 / 边界规则 / 岗位 / 时限边界收进右侧「口径与来源」抽屉，删掉页内平铺说明块。
import React, {useEffect, useState} from 'react';
import { setCurrentObject } from '../../../components/chainNav/currentObjectStore';
import {AiPageBlock} from '../../../components/chainNav/AiPageBlock';
import Pager from '../../../components/visualShared/Pager';
import {useEngagementOverview, useEngagementTimeline, postEngagementAction, FALLBACK_ACTIONS} from './useEngagementChain';
import {labels, actionRules, actionWhys, route, rules, roles} from './engineeringFixtures';
import './customerEngineering.css';

/** 每页条数：与全站统一口径一致每页 20 条（905 条共 46 页）；服务端按 page/pageSize 返回，不一次拉全量。 */
export const CUSTOMER_ENGINEERING_PAGE_SIZE = 12; // 2026-12-21 紧凑化：20 条/页 × 686px → 12 条/页

const ROLE_NOTES: Record<string, string> = {
  sales: '登记客户回复、评价条件、采用决定、登记授权声明',
  engineer: '冻结送审资料包、启用授权、独立核验',
  verifier: '按原回复时点独立核验客户响应与授权',
  acceptor: '对采用决定做独立接受，不沿用旧批准',
  manager: '逐原因办理案件限制与授权限制',
  reader: '只读查看链路与规则，不办理',
};

const STATUS_CN: Record<string, string> = {DRAFT: '草稿', ARCHIVED: '已归档', CONFIRMED: '已确认'};
void STATUS_CN;

/** 右侧「口径与来源」抽屉：真实端点 / 岗位 / 口径解析三页签（动作 10 / 路线 6 / 规则 26）/ 时限边界。 */
export function CustomerEngineeringDrawer({onClose}: {onClose: () => void}) {
  const [tab, setTab] = useState<'actions' | 'route' | 'rules'>('actions');
  const actionKeys = Object.keys(labels);
  return <aside className="ceng-drawer" data-testid="customer-engineering-drawer" role="dialog" aria-label="口径与来源">
    <header><strong>口径与来源</strong><button type="button" className="button secondary" onClick={onClose}>关闭</button></header>
    <section>
      <h3>数据来源（真实端点）</h3>
      <ul className="ceng-drawer-list">
        <li><code>GET /api/tnet/page/customerEngagement/list?page=&amp;pageSize=</code>（服务端分页：total=905 条客户产品资料 wlmz，docId=型号码）</li>
        <li><code>GET /api/tnet/page/customerEngagement/{'{docId}'}/timeline</code>（所选资料的事件流、stepsDone、nextAction、complete）</li>
        <li><code>POST /api/tnet/page/customerEngagement/{'{docId}'}/action</code>（办理一步，append-only；跳步须带 responsibilityNote）</li>
      </ul>
    </section>
    <section>
      <h3>岗位与责任（{roles.length} 个岗位）</h3>
      <ul className="ceng-drawer-list ceng-drawer-roles">
        {roles.map(([key, name]) => <li key={key}><strong>{name}</strong>：{ROLE_NOTES[key] || '按动作定义办理'}</li>)}
      </ul>
    </section>
    <section>
      <h3>口径解析</h3>
      <div className="ceng-drawer-tabs" role="tablist" aria-label="口径解析切换">
        <button type="button" role="tab" className="ceng-drawer-tab" aria-selected={tab === 'actions'}
          aria-controls="ceng-drawer-panel-actions" onClick={() => setTab('actions')}>
          每个动作各自能做什么（{actionKeys.length}）
        </button>
        <button type="button" role="tab" className="ceng-drawer-tab" aria-selected={tab === 'route'}
          aria-controls="ceng-drawer-panel-route" onClick={() => setTab('route')}>
          整件事怎样从头办到尾（{route.length} 环）
        </button>
        <button type="button" role="tab" className="ceng-drawer-tab" aria-selected={tab === 'rules'}
          aria-controls="ceng-drawer-panel-rules" onClick={() => setTab('rules')}>
          边界规则（{rules.length} 条）
        </button>
      </div>
      <div className="ceng-drawer-tabpanel" role="tabpanel" id="ceng-drawer-panel-actions" hidden={tab !== 'actions'}>
        <table className="ceng-drawer-table" data-no-pager>
          <thead><tr><th>动作</th><th>为什么这么做（设计意图）</th><th>口径与边界</th></tr></thead>
          <tbody>{actionKeys.map((key) => <tr key={key}>
            <td><strong>{labels[key]}</strong></td>
            <td>{actionWhys[key] || '—'}</td>
            <td>{actionRules[key]}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <div className="ceng-drawer-tabpanel" role="tabpanel" id="ceng-drawer-panel-route" hidden={tab !== 'route'}>
        {route.map(([name, text], i) => <article className="ceng-drawer-route" key={name}>
          <h4>{i + 1} · {name}</h4>
          <p>{text}</p>
        </article>)}
        <p className="ceng-empty-text">本页只说明边界，没有「一键确认」「自动发布」「代替客户同意」这类按钮。</p>
      </div>
      <div className="ceng-drawer-tabpanel" role="tabpanel" id="ceng-drawer-panel-rules" hidden={tab !== 'rules'}>
        <p className="ceng-empty-text">每条都是办理时必须守住的约束，不针对任何一张具体单据。</p>
        <table className="ceng-drawer-table" data-no-pager>
          <thead><tr><th>类别</th><th>规则</th></tr></thead>
          <tbody>{rules.map(([kind, text], i) => <tr key={i}>
            <td>{kind}</td><td>{text}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </section>
    <section>
      <h3>时限与数据边界</h3>
      <p>页面不设默认时限或 SLA；无真源一律留空待业务。确认/授权过程 5 张表当前 0 行，10 步事件只由办理动作 append-only 写入，不预置任何办理记录。</p>
      <p>10 步走完 complete=true 后才可供 SAL-03 订单与分批交付读取；采用客户决定不等于工程发布，也不等于可以发货。</p>
    </section>
  </aside>;
}

export default function CustomerEngineeringWorkspace() {
  const [picked, setPicked] = useState<string>(() => { try { const q = new URLSearchParams((globalThis.location && globalThis.location.hash || '').split('?')[1] || ''); return q.get('docId') || ''; } catch { return ''; } });
  // 2026-12-21 第十三轮：selected 在下方定义——当前对象写入放到其后的 useEffect（见下）
  const [page, setPage] = useState(1);
  const chain = useEngagementOverview(page, CUSTOMER_ENGINEERING_PAGE_SIZE);
  const pages = Math.max(1, Math.ceil((chain.total || 0) / CUSTOMER_ENGINEERING_PAGE_SIZE));
  const selected = chain.rows.find((r) => r.docId === picked) || chain.rows[0] || null;
  const chainDocId = selected?.docId || null;
  // 2026-12-21 第十三轮：当前对象（客户工程资料号 docId）写入全站当前对象；targets 声明能接住本资料的页
  // （SAL-01 需求池按 customer= 客户编码筛，SAL-05 的资料号与客户编码不同源 → 不列）；报价明细行各自有「去工程确认 →」。
  useEffect(() => { if (selected?.docId) setCurrentObject({ page: '/page/customer-engineering', key: 'docId', value: selected.docId, targets: { '/page/quotation': 'docId' } }); }, [selected?.docId]);
  const timeline = useEngagementTimeline(chainDocId);
  const [acting, setActing] = useState(false);
  const [msg, setMsg] = useState('');
  // 10 步链路办理表单：点轨迹条任意一步或「办理下一步」展开
  const [formAction, setFormAction] = useState<string>('');
  const [formBy, setFormBy] = useState<string>('');
  const [formNote, setFormNote] = useState<string>('');
  const [formResp, setFormResp] = useState<string>('');
  const [drawerOpen, setDrawerOpen] = useState(false);

  // X07 · 从需求域「查看客户工程确认协同」带 ?docId= 进来：若该资料不在当前页，自动翻到它所在页并选中（看→办不落空）
  // 2026-12-21 修复：原一次 fetch pageSize=2000 但接口硬上限 200 条 → 找不到后排页资料（如 XD-03-0005 在第 6 页）
  // 改为按 200/页逐页循环查找，找到即翻到对应页选中。
  const [docLocating, setDocLocating] = useState(false);
  useEffect(() => {
    if (!picked || docLocating) return;
    if (chain.rows.some((r) => r.docId === picked)) return;
    if (chain.loading || chain.total <= 0) return;
    setDocLocating(true);
    const PAGE_SIZE = 200;
    const maxPages = Math.max(1, Math.ceil((chain.total || 0) / PAGE_SIZE));
    // 用独立的 async 一次性跑完（不在 effect cleanup 里中断——chain 状态变化会让 effect 重跑，不能用 alive 掐断循环）
    (async () => {
      try {
        for (let pno = 1; pno <= maxPages; pno += 1) {
          const resp = await fetch(`/api/tnet/page/customerEngagement/list?page=${pno}&pageSize=${PAGE_SIZE}`, { headers: { Accept: 'application/json' } });
          if (!resp.ok) continue;
          const d = await resp.json();
          const items: Array<{ docId?: string }> = Array.isArray(d?.items) ? d.items : [];
          const idx = items.findIndex((x) => x.docId === picked);
          if (idx >= 0) {
            const globalIdx = (pno - 1) * PAGE_SIZE + idx;
            setPage(Math.floor(globalIdx / CUSTOMER_ENGINEERING_PAGE_SIZE) + 1);
            return;
          }
        }
      } finally {
        setDocLocating(false);
      }
    })().catch(() => {});
  }, [picked, chain.rows, chain.loading, chain.total, docLocating]);

  // 换资料/翻页后收起上一条资料的办理表单与回执文案，避免张冠李戴
  useEffect(() => { setFormAction(''); setMsg(''); }, [chainDocId]);

  const chainActions = chain.actions.length ? chain.actions : FALLBACK_ACTIONS;
  const doneActions = new Set(timeline.events.map((e) => e.action));
  const currentNext = timeline.nextAction;
  const currentForm = formAction ? chainActions.find((x) => x.key === formAction) || null : null;
  const nextDef = currentNext ? chainActions.find((x) => x.key === currentNext.key) || null : null;
  const rowsWithSteps = chain.rows.filter((x) => Number(x.stepsDone) > 0).length;
  const rowsMissingCustomer = chain.rows.filter((x) => !String(x.customer ?? '').trim()).length;

  const statusLine = chain.loading && !chain.rows.length
    ? '正在读取客户产品资料口径…'
    : chain.error && !chain.rows.length
      ? ('客户产品资料读取失败：' + chain.error)
      : `客户产品资料 ${chain.total} 条（第 ${page} / ${pages} 页 · 每页 ${CUSTOMER_ENGINEERING_PAGE_SIZE} 条）· 本页已启动链路 ${rowsWithSteps} 条 · 本页未登记客户名 ${rowsMissingCustomer} 条。老库无确认/授权过程记录，链路从此页起记。`;

  // 办理一步：失败原样回显（含 E_NEED_RESPONSIBILITY 跳步提示），成功后刷新链路与时间线
  const handleAct = async () => {
    if (!chainDocId || !formAction || acting) return;
    if (!formBy.trim()) { setMsg('请填办理人工号'); return; }
    if (!formNote.trim()) { setMsg('请填办理说明'); return; }
    setActing(true); setMsg('');
    const r = await postEngagementAction({
      docId: chainDocId, action: formAction, by: formBy.trim(), note: formNote.trim(),
      ...(formResp.trim() ? {responsibilityNote: formResp.trim()} : {}),
    });
    setMsg(r.message);
    if (r.ok) {
      setFormNote(''); setFormResp(''); setFormAction('');
      timeline.reload(); chain.reload();
    }
    setActing(false);
  };
  const openForm = (key: string) => {
    setFormAction(key); setFormNote(''); setFormResp(''); setMsg('');
  };
  const changePage = (n: number) => {
    const target = Math.min(Math.max(1, n), pages);
    if (target === page) return;
    setPage(target);
    setPicked('');
  };

  return <div className="ceng-workspace ceng-compact">
    <header className="ceng-heading ceng-head">
      <div>
        <small>工程 / SAL-05 · 客户工程确认协同</small>
        <h1>客户工程确认协同</h1>
        <p className="ceng-sub">按型号码逐份走 10 步角色链：冻结送审资料包 → 登记客户原回复 → … → 独立核验客户授权；每步带岗位与前置，跳步须填责任声明并留痕。前序需求/报价正式单据当前 0 行，链路按型号码独立起走、不借用其它页面的单据号。</p>
        <p className="ui-state" role="status">{statusLine}</p>
      </div>
      <div className="ceng-head-actions">
        <button type="button" className="button" onClick={() => setDrawerOpen(true)}>口径与来源</button>
      </div>
    </header>

    <section className="surface ceng-panel" aria-label="客户产品资料清单">
      <div className="ceng-panel-head">
        <h2>客户产品资料（{chain.total} 条）</h2>
        <span>{chain.loading && chain.rows.length ? `正在读取第 ${page} 页…` : `第 ${page} / ${pages} 页 · 每页 ${CUSTOMER_ENGINEERING_PAGE_SIZE} 条 · 服务端分页`}</span>
      </div>
      {chain.loading && !chain.rows.length && <p className="ceng-block" role="status">正在读取客户产品资料…</p>}
      {!chain.loading && chain.error && !chain.rows.length && <p className="ceng-block" role="status">读取失败：{chain.error}</p>}
      {!chain.loading && !chain.error && chain.rows.length === 0 && (
        <p className="ceng-block" role="status">当前没有客户产品资料（wlmz 0 行）。</p>
      )}
      {chain.rows.length > 0 && <>
        <div className="ceng-table-wrap"><table data-no-pager>
          <thead><tr><th>型号码</th><th>型号名</th><th>客户产品</th><th>材质</th><th>颜色</th><th>客户</th><th>链路</th></tr></thead>
          <tbody>{chain.rows.map((r) => (
            <tr key={r.docId}
              className={`ceng-row${selected?.docId === r.docId ? ' is-on' : ''}`}
              tabIndex={0}
              aria-selected={selected?.docId === r.docId}
              title={selected?.docId === r.docId ? '当前选中（下方显示所选资料与 10 步链路）' : '点这行选中，下方显示所选资料与 10 步链路'}
              onClick={() => setPicked(r.docId)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPicked(r.docId); } }}>
              <td><button type="button" className="ceng-pick" aria-pressed={selected?.docId === r.docId}
                title="选中这份资料">{r.docId || '—'}</button></td>
              <td>{r.caption || '—'}</td>
              <td>{r.product || '—'}</td>
              <td>{r.material || '—'}</td>
              <td>{r.color || '—'}</td>
              <td>{String(r.customer ?? '').trim() ? r.customer : '未登记'}</td>
              <td>{`${Number(r.stepsDone ?? 0)}/10${r.complete ? ' · 走完' : r.nextAction ? ' · ' + r.nextAction.label : ''}`}</td>
            </tr>
          ))}</tbody>
        </table></div>
        <Pager page={page} pages={pages} total={chain.total} unit="条" size={CUSTOMER_ENGINEERING_PAGE_SIZE} label="客户产品资料分页" onChange={changePage} />
      </>}
    </section>

    {selected && <section className="surface ceng-panel" aria-label="所选资料与 10 步链路">
      <div className="ceng-picked-head">
        <h2>所选资料 · {selected.docId}</h2>
        <span>
          {selected.caption || '（型号名未登记）'} · 产品 {selected.product || '—'} · 材质 {selected.material || '—'} · 颜色 {selected.color || '—'}
          {' · 客户 '}{(String(selected.customer ?? '').trim() ? selected.customer : '未登记（该资料行客户字段为空，不能据此判断客户是否同意）')}
        </span>
      </div>

      {/* 10 步链路轨迹条（紧凑单行横向，可点任一步展开办理） */}
      <div className="ceng-chain" aria-label="十步链路轨迹">
        <div className="ceng-chain-track" role="list">
          {chainActions.map((a, i) => {
            const done = doneActions.has(a.key);
            const evt = timeline.events.find((e) => e.action === a.key);
            const isNext = currentNext?.key === a.key;
            const isForm = formAction === a.key;
            return <React.Fragment key={a.key}>
              {i > 0 && <span className="ceng-chain-arrow" aria-hidden="true">›</span>}
              <button type="button" role="listitem"
                className={`ceng-chain-node${done ? ' is-done' : ''}${isNext ? ' is-next' : ''}${isForm ? ' is-form' : ''}`}
                title={done
                  ? `${a.no}. ${a.label}（${a.role}）\n已办：工号 ${evt?.by ?? '—'} · ${String(evt?.at ?? '').slice(0, 16).replace('T', ' ')}${evt?.skippedPrev ? '\n跳步 · 声明：' + evt.responsibilityNote : ''}`
                  : `${a.no}. ${a.label}（${a.role}）\n${a.prev ? '正常前置：' + (chainActions.find((x) => x.key === a.prev)?.label ?? a.prev) + '（未办可跳，需责任声明）' : '链路起点'}`}
                onClick={() => openForm(a.key)}>
                <span className="ceng-chain-top">
                  <span className="ceng-chain-no">{done ? '✓' : a.no}</span>
                  <span className="ceng-chain-title">{a.label}</span>
                  {isNext && !done && <span className="ceng-chain-flag">下一步</span>}
                  {evt?.skippedPrev && <span className="ceng-chain-flag is-skip">跳步</span>}
                </span>
                <span className="ceng-chain-sub">
                  <span className="ceng-chain-role">{a.role}</span>
                  {done && evt && <span className="ceng-chain-meta">{String(evt.at).slice(5, 10)} {evt.by}</span>}
                </span>
              </button>
            </React.Fragment>;
          })}
        </div>
        <p className="ceng-chain-note">
          已办 {timeline.stepsDone}/10 步
          {currentNext ? ` · 下一步「${currentNext.label}」由 ${currentNext.role}办理` : timeline.complete ? ' · 链路已走完（complete=true）' : ''}。
          每一步都可人工干预：正常前置没办时，填责任声明即可继续——系统不冻结链路，责任由办理人承担并留痕。
        </p>
        {timeline.loading && <p className="ceng-chain-note" role="status">正在读取本资料的时间线…</p>}
        {timeline.error && <p className="ceng-chain-note" role="alert">时间线读取失败：{timeline.error}</p>}
      </div>

      {/* 左办理 · 右时间线 两栏 */}
      <div className="ceng-split">
        <div className="ceng-do" aria-label="办理区">
          <h3>办理区 · 第 {timeline.stepsDone}/10 步</h3>
          {currentForm ? (() => {
            const a = currentForm;
            const done = doneActions.has(a.key);
            const evt = timeline.events.find((e) => e.action === a.key);
            const needResp = !done && !!a.prev && !doneActions.has(a.prev);
            return <div className="ceng-form">
              <p className="ceng-form-title"><strong>{a.no} · {a.label}</strong> <span>岗位 {a.role}{a.prev ? ` · 正常前置：${chainActions.find((x) => x.key === a.prev)?.label}` : ' · 链路起点'}</span></p>
              {done && evt && <p className="ceng-form-note" role="status">该步已办理（工号 {evt.by} · {String(evt.at).slice(0, 16).replace('T', ' ')}）。再点提交将幂等回放，不重复写入。</p>}
              <div className="ceng-form-row">
                <label>办理人工号（必填）<input value={formBy} onChange={(e) => setFormBy(e.target.value)} placeholder="如 0574" /></label>
                <label>办理说明（必填）<input value={formNote} onChange={(e) => setFormNote(e.target.value)} placeholder="这一步做了什么" /></label>
                {needResp && <label className="ceng-resp">责任声明（必填：前置「{chainActions.find((x) => x.key === a.prev)?.label}」未办理，跳步须担责）<input value={formResp} onChange={(e) => setFormResp(e.target.value)} placeholder="我已知晓跳过前置，责任由本人承担，原因…" /></label>}
              </div>
              <div className="ceng-form-btns">
                <button type="button" className="button primary" disabled={acting} onClick={() => void handleAct()}>
                  {acting ? '提交中…' : (done ? '重放（幂等）' : `办理 · ${a.label}`)}
                </button>
                <button type="button" className="button secondary" onClick={() => setFormAction('')}>收起</button>
                {msg && <span className="ceng-msg" role="status">{msg}</span>}
              </div>
            </div>;
          })() : <div className="ceng-do-idle">
            {currentNext ? <>
              <p>下一步：{nextDef?.no ?? ''} · {currentNext.label}（{currentNext.role}）{nextDef?.prev ? `；正常前置：${chainActions.find((x) => x.key === nextDef.prev)?.label ?? nextDef.prev}` : '；链路起点'}。</p>
              <div className="ceng-form-btns">
                <button type="button" className="button primary" onClick={() => openForm(currentNext.key)}>办理下一步 · {currentNext.label}</button>
                <span className="ceng-empty-text">或在轨迹条上点任意一步</span>
              </div>
            </> : timeline.complete
              ? <p>10 步已走完（complete=true），本资料可交 SAL-03 订单与分批交付读取。</p>
              : <p>{timeline.loading ? '正在读取下一步…' : '在轨迹条上点任意一步开始办理。'}</p>}
            {msg && <p className="ceng-msg" role="status">{msg}</p>}
          </div>}
        </div>

        <div className="ceng-timeline" aria-label="时间线">
          <h3>时间线 · append-only（{timeline.events.length} 条）</h3>
          {timeline.loading && !timeline.events.length && <p className="ceng-empty-text" role="status">正在读取时间线…</p>}
          {timeline.error && <p className="ceng-empty-text" role="alert">时间线读取失败：{timeline.error}</p>}
          {!timeline.loading && !timeline.error && timeline.events.length === 0 && (
            <p className="ceng-empty-text" role="status">尚无办理事件（events=0）：型号码 {chainDocId ?? '—'} 从未走过这 10 步，5 张过程表 0 行；办理第一步后事件按时间追加到这里，不覆盖旧记录。</p>
          )}
          {timeline.events.length > 0 && <div className="ceng-timeline-wrap"><table>
            <thead><tr><th>时间</th><th>步骤</th><th>岗位</th><th>工号</th><th>说明</th><th>跳步 / 责任声明</th></tr></thead>
            <tbody>{[...timeline.events].reverse().map((e) => <tr key={e.docId + e.action + e.at}>
              <td>{String(e.at).slice(0, 16).replace('T', ' ')}</td>
              <td><strong>{e.actionNo} · {e.actionLabel}</strong></td>
              <td>{e.role}</td>
              <td>{e.by}</td>
              <td>{e.note}</td>
              <td>{e.skippedPrev ? `跳步 ·「${e.responsibilityNote}」` : '—'}</td>
            </tr>)}</tbody>
          </table></div>}
        </div>
      </div>
    </section>}

    <AiPageBlock ws="customerEng" group="engineering" role="客户工程确认岗" summary="先让 AI 核客户工程确认"/>
    {drawerOpen ? <CustomerEngineeringDrawer onClose={() => setDrawerOpen(false)} /> : null}
  </div>;
}
