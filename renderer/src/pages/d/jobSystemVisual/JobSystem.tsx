// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useMemo, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import Pager from '../../../components/visualShared/Pager';
import '../../../components/visualShared/reportPage.css';
import './jobSystem.css';

// 职务体系：计件工资的系数表。
// 计件系数是「以挤压主机手 1.00 为基准，其他职务按技能与强度折算」，
// 不是每人的工资数——工资 = 工价 × 系数 × 产量，所以改一个系数会动一整个职务的人。
// 因此这里的版本是硬要求：改系数出新版本，旧版本留在历史期里不动。
const ROLES = [
  {id: 'JT-01', name: '挤压主机手', dept: '挤压车间', process: '挤压', factor: 1.00, trial: 0.80, pay: '计件', holders: 6, periods: 14, since: '2026-07-01', prev: 0.96, note: '基准职务，系数恒为 1.00'},
  {id: 'JT-02', name: '挤压副手', dept: '挤压车间', process: '挤压', factor: 0.85, trial: 0.80, pay: '计件', holders: 4, periods: 14, since: '2026-07-01', prev: 0.85, note: '随主机手同线作业，按主机手产量折算'},
  {id: 'JT-03', name: '加热工', dept: '挤压车间', process: '加热', factor: 0.78, trial: 0.80, pay: '计时', holders: 2, periods: 14, since: '2026-01-01', prev: 0.78, note: '计时岗，系数仅用于加班与津贴折算'},
  {id: 'JT-04', name: '机修工', dept: '设备动力', process: '维修', factor: 0, trial: 0.85, pay: '固定', holders: 3, periods: 14, since: '2026-01-01', prev: 0, note: '不参与计件，系数留空避免被误乘'},
  {id: 'JT-05', name: '拉伸工', dept: '精整车间', process: '拉伸', factor: 0.92, trial: 0.80, pay: '计件', holders: 5, periods: 14, since: '2026-07-01', prev: 0.90, note: '与矫直连岗，产量按精整完工吨计'},
  {id: 'JT-06', name: '矫直工', dept: '精整车间', process: '矫直', factor: 0.88, trial: 0.80, pay: '计件', holders: 4, periods: 14, since: '2026-07-01', prev: 0.88, note: ''},
  {id: 'JT-07', name: '时效工', dept: '精整车间', process: '时效', factor: 0.75, trial: 0.80, pay: '计件', holders: 2, periods: 14, since: '2026-07-01', prev: 0.75, note: '炉次计件，按装入吨而非完工吨'},
  {id: 'JT-08', name: '喷粉工', dept: '喷涂车间', process: '喷涂', factor: 0.95, trial: 0.80, pay: '计件', holders: 6, periods: 14, since: '2026-07-01', prev: 0.92, note: ''},
  {id: 'JT-09', name: '前处理工', dept: '喷涂车间', process: '前处理', factor: 0.80, trial: 0.80, pay: '计件', holders: 3, periods: 14, since: '2026-07-01', prev: 0.80, note: ''},
  {id: 'JT-10', name: '包装工', dept: '喷涂车间', process: '包装', factor: 0.70, trial: 0.80, pay: '计件', holders: 5, periods: 14, since: '2026-07-01', prev: 0.70, note: '按支计件，短料折算系数在定额页'},
  {id: 'JT-11', name: '质检员', dept: '质检部', process: '检验', factor: 0, trial: 0.85, pay: '固定', holders: 4, periods: 14, since: '2026-01-01', prev: 0, note: '固定工资，不参与计件'},
  {id: 'JT-12', name: '仓管员', dept: '仓储部', process: '收发存', factor: 0, trial: 0.85, pay: '固定', holders: 3, periods: 14, since: '2026-01-01', prev: 0, note: ''},
  {id: 'JT-13', name: '班组长', dept: '生产部', process: '带班', factor: 1.15, trial: 0.90, pay: '计时', holders: 6, periods: 14, since: '2026-07-01', prev: 1.12, note: '带班系数含现场管理津贴，按本组人均产量折算'},
];

const DEPTS = [...new Set(ROLES.map(r => r.dept))];
const PAYS = ['计件', '计时', '固定'];
const PAGE_SIZE = 10;

export default function JobSystem() {
  const [dept, setDept] = useWorkspaceState('js.dept.v1', '全部');
  const [pay, setPay] = useWorkspaceState('js.pay.v1', '全部');
  const [selected, setSelected] = useWorkspaceState('js.sel.v1', 'JT-01');
  const [page, setPage] = useWorkspaceState('js.page.v1', 1);
  const [drafts, setDrafts] = useState({});
  const [editing, setEditing] = useState(null);
  const [factor, setFactor] = useState('');
  const [from, setFrom] = useState('2026-12-01');
  const [msg, setMsg] = useState('');

  const rows = useMemo(() => ROLES.filter(r => (dept === '全部' || r.dept === dept) && (pay === '全部' || r.pay === pay)), [dept, pay]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const shown = rows.slice((Math.min(page, pages) - 1) * PAGE_SIZE, Math.min(page, pages) * PAGE_SIZE);
  const current = ROLES.find(r => r.id === selected) || ROLES[0];
  const draft = drafts[current.id];

  const piece = ROLES.filter(r => r.pay === '计件');
  const holders = ROLES.reduce((s, r) => s + r.holders, 0);
  const changed = ROLES.filter(r => r.factor && r.prev && r.factor !== r.prev).length;

  function switch_(setter, value) { setter(value); setPage(1); }

  function submitDraft() {
    const v = Number(factor);
    if (!factor.trim() || Number.isNaN(v) || v < 0 || v > 2) { setMsg('系数须在 0—2 之间；0 表示不参与计件。'); return; }
    setDrafts({...drafts, [current.id]: {factor: v, from, by: '人事 王敏', at: '11 月 20 日 13:40'}});
    setEditing(null); setFactor('');
    setMsg(`已起草 ${current.name} 的新版本（${v.toFixed(2)}，自 ${from} 生效），发布后仅影响 12 月及以后工资期。`);
  }

  return <div className="rp">
    <header className="rp-head">
      <div>
        <p className="eyebrow">HR-02 · 计件系数</p>
        <h1>职务体系</h1>
        <p className="rp-sub">工资算的是「工价 × 职务系数 × 产量」，所以这里改的不是某个人的钱，是<b>一整个职务的人</b>。改系数出新版本，历史工资期按当时版本封存——同一职务在两个月份可以有两个系数，这是正常的。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="职务概况">
        <div><span>职务数</span><strong>{ROLES.length}</strong><small>在册 · 含停用候选 0</small></div>
        <div><span>在岗人数</span><strong>{holders} 人</strong><small>按当前任职统计</small></div>
        <div><span>计件职务</span><strong>{piece.length}</strong><small>其余为计时/固定</small></div>
        <div><span>本期系数变动</span><strong>{changed}</strong><small>2026-07 起生效版本</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <div className="rp-chips" role="group" aria-label="按部门筛选">
        {['全部', ...DEPTS].map(d => <button key={d} type="button" className="rp-chip" aria-pressed={dept === d} onClick={() => switch_(setDept, d)}>
          {d}<strong>{d === '全部' ? ROLES.length : ROLES.filter(r => r.dept === d).length}</strong>
        </button>)}
      </div>
      <label className="rp-select">工资类型
        <select value={pay} onChange={e => switch_(setPay, e.target.value)}>
          <option>全部</option>{PAYS.map(p => <option key={p}>{p}</option>)}
        </select>
      </label>
      <button type="button" className="rp-link" onClick={() => { switch_(setDept, '全部'); switch_(setPay, '全部'); }}>清除筛选</button>
      <span className="rp-muted">计件系数以挤压主机手 1.00 为基准；0 表示该职务不参与计件，不是"系数为零的计件"。</span>
    </div>

    {msg && <p className="rp-warn" role="status">{msg}</p>}

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          <table className="rp-table">
            <colgroup><col style={{width: '19%'}} /><col style={{width: '15%'}} /><col style={{width: '12%'}} /><col style={{width: '11%'}} /><col style={{width: '10%'}} /><col style={{width: '11%'}} /><col style={{width: '22%'}} /></colgroup>
            <thead><tr><th>职务</th><th>部门 / 工序</th><th>计件系数</th><th>试用系数</th><th>工资类型</th><th>在岗</th><th>版本</th></tr></thead>
            <tbody>{shown.map(r => <tr key={r.id} className={r.id === current.id ? 'is-selected' : ''}>
              <td><button type="button" className="rp-key" onClick={() => setSelected(r.id)}>{r.name}</button></td>
              <td>{r.dept} · {r.process}</td>
              <td className="is-num">{r.factor ? r.factor.toFixed(2) : '—'}</td>
              <td className="is-num">{r.trial.toFixed(2)}</td>
              <td>{r.pay}</td>
              <td className="is-num">{r.holders}</td>
              <td>{drafts[r.id] ? <span className="rp-tag is-wait">{drafts[r.id].factor.toFixed(2)} 待发布</span> : <span className="rp-tag is-ok">{r.since} 起现行</span>}</td>
            </tr>)}</tbody>
          </table>
        </div>
        <Pager page={Math.min(page, pages)} pages={pages} total={rows.length} size={PAGE_SIZE} onChange={setPage} />
        <p className="rp-muted">筛选按部门与工资类型，切条件回第 1 页；「在岗」取当前任职人数，不是历史累计。停用职务前必须先把在岗人员转岗或离职结清。</p>
      </section>

      <aside className="rp-detail" aria-label="职务详情">
        <header className="rp-detail-head"><small>{current.dept} · {current.process}</small><strong>{current.name}</strong></header>
        <dl className="rp-facts">
          <div><dt>计件系数</dt><dd>{current.factor ? current.factor.toFixed(2) : '不参与计件'}</dd></div>
          <div><dt>试用系数</dt><dd>{current.trial.toFixed(2)}（试用期按此折算）</dd></div>
          <div><dt>工资类型</dt><dd>{current.pay}</dd></div>
          <div><dt>当前版本</dt><dd>{current.since} 起 · V13</dd></div>
          <div><dt>在岗人数</dt><dd>{current.holders} 人</dd></div>
          <div><dt>引用工资期</dt><dd>{current.periods} 期（2025-10 起）</dd></div>
        </dl>

        {draft && <div className="rp-block">
          <p className="rp-block-head"><strong>待发布版本</strong><small>{draft.from} 生效</small></p>
          <p className="rp-formula">系数 <b>{current.factor.toFixed(2)} → {draft.factor.toFixed(2)}</b>，起草人 {draft.by}（{draft.at}）。发布后只进 12 月及以后工资期；11 月已封存的工资单不重算——要改已发工资走工资更正，不在这里改系数。</p>
          <button type="button" className="rp-link" onClick={() => { setDrafts({...drafts, [current.id]: undefined}); setMsg(`已撤回 ${current.name} 的待发布版本，现行系数仍是 ${current.factor.toFixed(2)}。`); }}>撤回这份草稿</button>
        </div>}

        <div className="rp-block">
          <p className="rp-block-head"><strong>版本链</strong><small>历史不可改</small></p>
          <ul className="js-timeline">
            {draft && <li><span className="rp-tag is-wait">草稿</span><b>{draft.from}</b><em>{draft.factor.toFixed(2)}</em></li>}
            <li><span className="rp-tag is-ok">现行</span><b>{current.since}</b><em>{current.factor ? current.factor.toFixed(2) : '—'}</em></li>
            {current.prev !== current.factor && <li><span className="rp-tag">上一版</span><b>2026-01-01</b><em>{current.prev ? current.prev.toFixed(2) : '—'}</em></li>}
            <li><span className="rp-tag">初始</span><b>2025-10-01</b><em>{current.prev ? (current.prev - 0.04).toFixed(2) : '—'}</em></li>
          </ul>
        </div>

        <div className="rp-block">
          <p className="rp-block-head"><strong>这个职务在哪儿被引用</strong><small>改之前先看</small></p>
          <ul className="rp-facts" style={{border: 0, padding: 0}}>
            <div><dt>在岗任职</dt><dd>{current.holders} 人（人事·任职）</dd></div>
            <div><dt>工资草算</dt><dd>2026-11 已封存 · 用 V13</dd></div>
            <div><dt>定额设置</dt><dd><a className="rp-link" href="#labor-quota">员工定额 · 同口径</a></dd></div>
            <div><dt>报工计件</dt><dd>按本职务系数折算</dd></div>
          </ul>
        </div>

        {editing === current.id ? <div className="rp-block">
          <p className="rp-block-head"><strong>起草新版本</strong><small>不覆盖历史</small></p>
          <div className="js-form">
            <label>新计件系数<input value={factor} onChange={e => setFactor(e.target.value)} inputMode="decimal" placeholder={current.factor.toFixed(2)} /></label>
            <label>生效日<input type="date" value={from} onChange={e => setFrom(e.target.value)} /></label>
          </div>
          <div className="js-actions">
            <button type="button" className="js-btn is-primary" onClick={submitDraft}>保存草稿</button>
            <button type="button" className="js-btn" onClick={() => { setEditing(null); setMsg(''); }}>取消</button>
          </div>
        </div> : <div className="js-actions">
          <button type="button" className="js-btn is-primary" onClick={() => { setEditing(current.id); setFactor(current.factor ? current.factor.toFixed(2) : '0'); setMsg(''); }}>起草新版本</button>
          <button type="button" className="js-btn" disabled={current.holders > 0} title={current.holders > 0 ? `还有 ${current.holders} 人在岗，先转岗或结清离职再停用` : '无在岗引用，可停用'}>停用职务</button>
        </div>}

        <p className="rp-muted">{current.holders > 0 ? `「停用」不可用：仍有 ${current.holders} 人在岗。` : '「停用」可用：当前无在岗引用。'} {current.note}</p>

        <details className="rp-fold" open>
          <summary>口径与不能干的事</summary>
          <ul>
            <li><strong>系数不是工价</strong><span>工价在报价/工艺页；系数只做折算。</span></li>
            <li><strong>不改历史</strong><span>已封存工资期按当时版本，不随本次调整重算。</span></li>
            <li><strong>停用有前置</strong><span>在岗人数归零才能停用；转岗走人事任职。</span></li>
          </ul>
        </details>
      </aside>
    </div>
  </div>;
}
