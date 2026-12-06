// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useMemo, useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const Info=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 7.5v3.6M8 5.2v.1"/></svg>;;
import Pager from '../../../components/visualShared/Pager';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './operationLog.css';

// 操作日志：复用 audit_event 的要素（谁、何时、对什么、做了什么、前后值、来源）。
// 老系统 czrz 只有 CRUD 四参，没有业务四态；这里按业务动作记，并区分人工/AI/接口。
const EVENTS = [
  {id: 'AU-2026-1187', at: '2026-11-20 11:42', actor: '主数据 李伟', source: '人工', action: '库位停用', entity: 'R-AB-04', kind: '库位', before: '在用', after: '停用', note: '地坪沉降，待修缮', ref: '—'},
  {id: 'AU-2026-1186', at: '2026-11-20 11:05', actor: '主数据 李伟', source: '人工', action: '库位合并', entity: 'R-AB-01 → R-AB-03', kind: '库位', before: '在用 / 1 批存货', after: '已合并 / 归属转移', note: '只改归属，数量不变', ref: '—'},
  {id: 'AU-2026-1185', at: '2026-11-20 10:31', actor: 'AI 编排（建议）', source: 'AI', action: '生成补货建议', entity: 'XQ-2026-058', kind: '客户需求', before: '—', after: '建议 3 条（未采纳）', note: 'AI 只起草，不提交', ref: 'AI-2026-0091'},
  {id: 'AU-2026-1184', at: '2026-11-20 09:58', actor: '财务主管 罗敏', source: '人工', action: '期初批次签认', entity: 'OP-STK-2026-01', kind: '期初批次', before: '已校验', after: '已签认', note: '库存期初 22 行，8 行零估值已备注', ref: '—'},
  {id: 'AU-2026-1183', at: '2026-11-20 09:40', actor: '接口 MES-EDGE', source: '接口', action: '写入检验结果', entity: 'JY-2026-019', kind: '检验', before: '待检', after: '已出结果', note: '化验室设备直连，失败不重试', ref: 'REQ-88213'},
  {id: 'AU-2026-1182', at: '2026-11-20 09:12', actor: '计划员 张伟', source: '人工', action: '调整排程顺序', entity: 'MO-2026-052', kind: '作业令', before: '第 3 位', after: '第 1 位', note: '客户催交，插单需重核料', ref: '—'},
  {id: 'AU-2026-1181', at: '2026-11-19 18:22', actor: '销售主管 王芳', source: '人工', action: '批准交期变更', entity: 'XS-2026-044', kind: '订单', before: '2026-11-20', after: '2026-11-24', note: '客户书面确认延期 4 天', ref: '—'},
  {id: 'AU-2026-1180', at: '2026-11-19 17:05', actor: '系统', source: '接口', action: '期间结账', entity: '2026-10', kind: '期间', before: '开放', after: '已结账', note: '结账后单据冻结全部失效', ref: '—'},
  {id: 'AU-2026-1179', at: '2026-11-19 16:40', actor: '仓管 周敏', source: '人工', action: '收货入库', entity: 'RC-2026-031', kind: '收货单', before: '待收', after: '已入库 42 托', note: '', ref: '—'},
  {id: 'AU-2026-1178', at: '2026-11-19 15:10', actor: '质量 郑洁', source: '人工', action: '隔离品放行', entity: 'XS-2026-038', kind: '隔离品', before: '隔离', after: '部分放行 1 托', note: '让步接收，客户书面同意', ref: '—'},
  {id: 'AU-2026-1177', at: '2026-11-19 14:02', actor: 'AI 核对（只读）', source: 'AI', action: '核对对账差异', entity: 'REC-2026-003', kind: '对账批次', before: '5 行差异', after: '建议 2 行归因', note: '不修改任何金额', ref: 'AI-2026-0090'},
  {id: 'AU-2026-1176', at: '2026-11-19 11:35', actor: '结算会计 陈静', source: '人工', action: '登记收款', entity: 'SK-2026-044', kind: '收款单', before: '—', after: '¥ 433,800', note: '核销 XS-2026-044', ref: '—'},
  {id: 'AU-2026-1175', at: '2026-11-19 10:08', actor: '接口 WMS', source: '接口', action: '同步库位占用', entity: 'R-XC-01', kind: '库位', before: '40 托', after: '42 托', note: '外部仓回传，差异待核', ref: 'REQ-88190'},
  {id: 'AU-2026-1174', at: '2026-11-18 17:50', actor: '工艺负责人 孙磊', source: '人工', action: '发布工艺路线', entity: 'RT-6063-A3', kind: '工艺路线', before: 'v2', after: 'v3', note: '新增时效工序', ref: '—'},
  {id: 'AU-2026-1173', at: '2026-11-18 16:22', actor: '人事 周敏', source: '人工', action: '任职变更', entity: 'EMP-0162', kind: '员工', before: '挤压操作工', after: '挤压班组长', note: '试用期通过', ref: '—'},
  {id: 'AU-2026-1172', at: '2026-11-18 15:04', actor: '采购员 李强', source: '人工', action: '提交采购申请', entity: 'PR-2026-071', kind: '采购申请', before: '草稿', after: '待批', note: '铝棒 12 吨', ref: '—'},
  {id: 'AU-2026-1171', at: '2026-11-18 11:47', actor: '系统', source: '接口', action: '单据冻结生效', entity: '销售发货', kind: '单据类型', before: '未冻结', after: '冻结（结账后失效）', note: '月结前刹车', ref: '—'},
  {id: 'AU-2026-1170', at: '2026-11-18 09:30', actor: '厂长 陈立', source: '人工', action: '批准期初批次', entity: 'OP-AR-2026-01', kind: '期初批次', before: '已校验', after: '已签认', note: '应收 12 户', ref: '—'},
  {id: 'AU-2026-1169', at: '2026-11-17 18:12', actor: '班组长 马涛', source: '人工', action: '报工', entity: 'MO-2026-041', kind: '作业令', before: '780 支', after: '920 支', note: '补录 140 支', ref: '—'},
  {id: 'AU-2026-1168', at: '2026-11-17 16:05', actor: 'AI 编排（建议）', source: 'AI', action: '排程冲突提示', entity: 'MO-2026-051', kind: '作业令', before: '—', after: '提示 1 条', note: '喷涂线与氧化线抢同一挂具', ref: 'AI-2026-0088'},
];

const KINDS = ['全部', '库位', '期初批次', '作业令', '订单', '对账批次', '检验', '员工'];
const SOURCES = ['全部', '人工', 'AI', '接口'];
const PAGE = 10;

export default function OperationLog() {
  const [kind, setKind] = useWorkspaceState('ol.kind.v1', '全部');
  const [source, setSource] = useWorkspaceState('ol.source.v1', '全部');
  const [keyword, setKeyword] = useWorkspaceState('ol.kw.v1', '');
  const [selected, setSelected] = useWorkspaceState('ol.sel.v1', EVENTS[0].id);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => EVENTS.filter(e => {
    if (kind !== '全部' && e.kind !== kind) return false;
    if (source !== '全部' && e.source !== source) return false;
    const kw = keyword.trim().toLowerCase();
    if (kw && ![e.id, e.actor, e.action, e.entity, e.note].join(' ').toLowerCase().includes(kw)) return false;
    return true;
  }), [kind, source, keyword]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const pageNo = Math.min(page, pages);
  const visible = filtered.slice((pageNo - 1) * PAGE, pageNo * PAGE);
  // 详情跟随当前筛选：筛到「AI」时不能还停在一条人工记录上
  const current = filtered.find(e => e.id === selected) || filtered[0] || EVENTS.find(e => e.id === selected) || EVENTS[0];

  const counts = {human: EVENTS.filter(e => e.source === '人工').length, ai: EVENTS.filter(e => e.source === 'AI').length, api: EVENTS.filter(e => e.source === '接口').length};

  return <div className="ol">
    <header className="ol-head">
      <div>
        <p className="eyebrow">PT-04 · 平台治理</p>
        <h1>操作日志</h1>
        <p className="ol-sub">谁在什么时候、对哪个对象、做了什么、前后值是什么、来自人工还是 AI 或接口。老系统只有增删改查四参，查不出业务含义；这里按业务动作记，且 AI 的每次建议都单独留痕。</p>
      </div>
      <div className="ol-sum" role="group" aria-label="日志概况">
        <div><span>近三日</span><strong>{EVENTS.length}</strong><small>条业务动作</small></div>
        <div><span>人工</span><strong>{counts.human}</strong><small>人做的决定</small></div>
        <div><span>AI / 接口</span><strong>{counts.ai} / {counts.api}</strong><small>建议与实际写入分开</small></div>
      </div>
    </header>

    <div className="ol-layout">
      <section className="ol-list">
        <div className="ol-bar">
          <label className="ol-select">对象
            <select value={kind} onChange={e => { setKind(e.target.value); setPage(1); }}>{KINDS.map(k => <option key={k}>{k}</option>)}</select>
          </label>
          <label className="ol-select">来源
            <select value={source} onChange={e => { setSource(e.target.value); setPage(1); }}>{SOURCES.map(s => <option key={s}>{s}</option>)}</select>
          </label>
          <label className="ol-search">查操作人 / 动作 / 对象
            <input value={keyword} onChange={e => { setKeyword(e.target.value); setPage(1); }} placeholder="如 罗敏、签认、OP-STK" />
          </label>
          {(kind !== '全部' || source !== '全部' || keyword) && <button type="button" className="ol-link" onClick={() => { setKind('全部'); setSource('全部'); setKeyword(''); setPage(1); }}>清除筛选</button>}
        </div>

        <div className="ol-scroll">
          <table className="ol-table">
            <colgroup><col style={{width: '15%'}} /><col style={{width: '12%'}} /><col style={{width: '14%'}} /><col style={{width: '16%'}} /><col style={{width: '20%'}} /><col style={{width: '9%'}} /><col style={{width: '14%'}} /></colgroup>
            <thead><tr><th>时间</th><th>操作人</th><th>动作</th><th>对象</th><th>变化</th><th>来源</th><th>编号</th></tr></thead>
            <tbody>{visible.map(e => <tr key={e.id} className={e.id === current.id ? 'is-selected' : ''}>
              <td>{e.at}</td>
              <td>{e.actor}</td>
              <td>{e.action}</td>
              <td>{e.entity}</td>
              <td className="ol-change">{e.before} → {e.after}</td>
              <td><span className={`ol-badge is-${e.source === '人工' ? 'human' : e.source === 'AI' ? 'ai' : 'api'}`}>{e.source}</span></td>
              <td><button type="button" className="ol-key" onClick={() => setSelected(e.id)}>{e.id}</button></td>
            </tr>)}</tbody>
          </table>
          {!visible.length && <p className="empty-state">当前筛选没有记录。</p>}
        </div>
        <Pager page={pageNo} pages={pages} total={filtered.length} size={PAGE} unit="条" label="操作日志分页" onChange={setPage} />
      </section>

      <aside className="ol-detail" aria-label="日志详情">
        <header className="ol-detail-head">
          <div><small>{current.at} · {current.id}</small><strong>{current.action}</strong></div>
          <span className={`ol-badge is-${current.source === '人工' ? 'human' : current.source === 'AI' ? 'ai' : 'api'}`}>{current.source}</span>
        </header>
        <dl className="ol-facts">
          <div><dt>操作人</dt><dd>{current.actor}</dd></div>
          <div><dt>对象</dt><dd>{current.entity}（{current.kind}）</dd></div>
          <div><dt>前值</dt><dd>{current.before}</dd></div>
          <div><dt>后值</dt><dd>{current.after}</dd></div>
          <div><dt>请求号</dt><dd>{current.ref}</dd></div>
        </dl>
        <div className="ol-block">
          <p className="ol-block-head"><strong>说明</strong><small>办理人填的原话</small></p>
          {current.note ? <p className="ol-note">{current.note}</p> : <p className="ol-muted">本条没有填写说明。</p>}
        </div>

        {current.source === 'AI' && <p className="ol-warn"><Info size={15} />AI 的这一条是建议，不代表已执行：采纳会产生另一条人工动作并单独留痕。</p>}
        {current.source === '接口' && <p className="ol-warn"><Info size={15} />接口写入以请求号为准；失败不重试，补偿另开一次请求，不覆盖本条。</p>}

        <details className="ol-fold" open>
          <summary>这条能证明什么</summary>
          <ul>
            <li><strong>能证明</strong><span>动作发生过、谁做的、前后值；AI 与接口可区分。</span></li>
            <li><strong>不能证明</strong><span>业务上是否合规——那是审批与规则的事，日志只记事实。</span></li>
            <li><strong>不可改</strong><span>日志只追写，不提供编辑与删除；纠错另记一条。</span></li>
          </ul>
        </details>
        <details className="ol-fold">
          <summary>这页不能干什么</summary>
          <ul>
            <li><strong>不撤销动作</strong><span>要撤回走原业务单据，不在这里反向执行。</span></li>
            <li><strong>不改历史</strong><span>没有编辑、没有删除按钮。</span></li>
            <li><strong>不做审计结论</strong><span>只给证据；责任认定走独立流程。</span></li>
          </ul>
        </details>
      </aside>
    </div>
  </div>;
}
