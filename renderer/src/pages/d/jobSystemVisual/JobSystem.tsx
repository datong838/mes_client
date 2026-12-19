// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import Pager from '../../../components/visualShared/Pager';
import '../../../components/visualShared/reportPage.css';
import './jobSystem.css';

// 数据来源：GET /api/tnet/job-factor/list（真实职务系数表，版本化）
//   计件系数以挤压主机手 1.0000 为基准；改系数出新版本，旧版本保留（prevFactor 记录上一版）
//   老库无此业务对象；job-system 端点是权限点清单，语义不同源
const API = '/api/tnet/job-factor';
const PAY_TEXT = {piece: '计件', time: '计时', fixed: '固定'};

const PAGE_SIZE = 10;

export default function JobSystem() {
  const [dept, setDept] = useWorkspaceState('js.dept.v1', '全部');
  const [pay, setPay] = useWorkspaceState('js.pay.v1', '全部');
  const [selected, setSelected] = useWorkspaceState('js.sel.v1', '');
  const [page, setPage] = useWorkspaceState('js.page.v1', 1);
  const [drafts, setDrafts] = useState({});
  const [editing, setEditing] = useState(null);
  const [factor, setFactor] = useState('');
  const [from, setFrom] = useState('2026-12-01');
  const [msg, setMsg] = useState('');

  const [data, setData] = useState([]);
  const [meta, setMeta] = useState({departments: [], total: 0});
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [msg2, setMsg2] = useState('');

  const load = useCallback(() => {
    setLoading(true); setErr('');
    return fetch(`${API}/list?pageSize=200`)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(d => {
        const list = (d.items || []).map(x => ({
          id: x.id,
          code: x.roleCode,
          name: x.roleName,
          dept: x.department || '未分部门',
          process: x.processName || '',
          factor: x.factor,
          trial: x.trialFactor,
          pay: PAY_TEXT[x.payKind] || x.payKind,
          payKind: x.payKind,
          holders: x.holderCount === null ? null : x.holderCount,
          since: x.effectiveFrom,
          prev: x.prevFactor,
          note: x.note || '',
        }));
        setData(list);
        setMeta({departments: d.departments || [], total: d.total || list.length});
        if (list.length && !list.some(r => r.id === selected)) setSelected(list[0].id);
      })
      .catch(e => setErr(String(e.message || e)))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const rows = useMemo(() => data.filter(r => (dept === '全部' || r.dept === dept) && (pay === '全部' || r.pay === pay)), [data, dept, pay]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const shown = rows.slice((Math.min(page, pages) - 1) * PAGE_SIZE, Math.min(page, pages) * PAGE_SIZE);
  const current = rows.find(r => r.id === selected) || data.find(r => r.id === selected) || rows[0] || data[0] || null;
  const draft = current ? drafts[current.id] : undefined;

  const piece = data.filter(r => r.payKind === 'piece');
  const holders = data.reduce((s, r) => s + (r.holders ?? 0), 0);
  const changed = data.filter(r => r.prev !== null && r.prev !== undefined && r.factor !== r.prev).length;

  function switch_(setter, value) { setter(value); setPage(1); }

  async function submitDraft() {
    if (!current) return;
    const v = Number(factor);
    if (!factor.trim() || Number.isNaN(v) || v < 0 || v > 10) { setMsg('系数须在 0—10 之间；0 表示不参与计件。'); return; }
    try {
      const r = await fetch(`${API}/upsert`, {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          roleCode: current.code, roleName: current.name, department: current.dept === '未分部门' ? null : current.dept,
          processName: current.process, factor: v, trialFactor: current.trial,
          payKind: current.payKind, holderCount: current.holders, effectiveFrom: from,
          note: `系数由 ${current.factor} 调整为 ${v}`,
        }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d?.message || `HTTP ${r.status}`);
      setEditing(null); setFactor('');
      setMsg2(`已保存 ${current.name} 的新版本（${v}，自 ${from} 生效）：${d.note || ''}`);
      await load();
    } catch (e) {
      setMsg2(`保存失败：${e.message || e}`);
    }
  }

  return <div className="rp">

    <header className="rp-head">
      <div>
        <p className="eyebrow">人事 · 计件系数</p>
        <h1>职务体系</h1>
        <p className="rp-sub">工资算的是「工价 × 职务系数 × 产量」，所以这里改的不是某个人的钱，是<b>一整个职务的人</b>。改系数出新版本，历史工资期按当时版本封存——同一职务在两个月份可以有两个系数，这是正常的。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="职务概况">
        <div><span>职务数</span><strong>{data.length}</strong><small>在册</small></div>
        <div><span>在岗人数</span><strong>{holders} 人</strong><small>按当前任职统计</small></div>
        <div><span>计件职务</span><strong>{piece.length}</strong><small>其余为计时/固定</small></div>
        <div><span>系数变动</span><strong>{changed}</strong><small>与上一版不同</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <div className="rp-chips" role="group" aria-label="按部门筛选">
        {['全部', ...meta.departments].map(d => <button key={d} type="button" className="rp-chip" aria-pressed={dept === d} onClick={() => switch_(setDept, d)}>
          {d}<strong>{d === '全部' ? data.length : data.filter(r => r.dept === d).length}</strong>
        </button>)}
      </div>
      <label className="rp-select">工资类型
        <select value={pay} onChange={e => switch_(setPay, e.target.value)}>
          <option>全部</option>{['计件', '计时', '固定'].map(p => <option key={p}>{p}</option>)}
        </select>
      </label>
      <button type="button" className="rp-link" onClick={() => { switch_(setDept, '全部'); switch_(setPay, '全部'); }}>清除筛选</button>
      <span className="rp-muted">计件系数以挤压主机手 1.00 为基准；0 表示该职务不参与计件，不是"系数为零的计件"。</span>
    </div>

    {(msg || msg2) && <p className="rp-warn" role="status">{msg2 || msg}</p>}
    {loading && <p className="empty-state">正在读取职务系数…</p>}
    {!loading && err && <p className="empty-state">读取失败：{err}（未用本地假数据替代）</p>}
    {!loading && !err && !data.length && <p className="empty-state">还没有维护过职务系数；系数调整入口在职务办理流程中，本页先查看现有职务。</p>}

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          <table className="rp-table">
            <colgroup><col style={{width: '19%'}} /><col style={{width: '15%'}} /><col style={{width: '12%'}} /><col style={{width: '11%'}} /><col style={{width: '10%'}} /><col style={{width: '11%'}} /><col style={{width: '22%'}} /></colgroup>
            <thead><tr><th>职务</th><th>部门 / 工序</th><th>计件系数</th><th>试用系数</th><th>工资类型</th><th>在岗</th><th>版本</th></tr></thead>
            <tbody>{shown.map(r => <tr key={r.id} className={current && r.id === current.id ? 'is-selected' : ''}>
              <td><button type="button" className="rp-key" onClick={() => setSelected(r.id)}>{r.name}</button></td>
              <td>{r.dept} · {r.process || '—'}</td>
              <td className="is-num">{r.factor ? r.factor.toFixed(2) : '不参与'}</td>
              <td className="is-num">{r.trial === null ? '—' : r.trial.toFixed(2)}</td>
              <td>{r.pay}</td>
              <td className="is-num">{r.holders === null ? '—' : r.holders}</td>
              <td>{r.prev !== null && r.prev !== undefined && r.prev !== r.factor
                ? <span className="rp-tag is-wait">{r.since} 起 {r.factor.toFixed(2)}（原 {r.prev.toFixed(2)}）</span>
                : <span className="rp-tag is-ok">{r.since} 起现行</span>}</td>
            </tr>)}</tbody>
          </table>
        </div>
        <Pager page={Math.min(page, pages)} pages={pages} total={rows.length} size={PAGE_SIZE} onChange={setPage} />
        <p className="rp-muted">筛选按部门与工资类型，切条件回第 1 页；「在岗」取当前任职人数，不是历史累计。停用职务前必须先把在岗人员转岗或离职结清。</p>
      </section>

      <aside className="rp-detail" aria-label="职务详情">
        {!current && <p className="rp-muted">未选中职务。</p>}
        {current && <>
        <header className="rp-detail-head"><small>{current.dept} · {current.process || '工序未填'}</small><strong>{current.name}</strong></header>
        <dl className="rp-facts">
          <div><dt>计件系数</dt><dd>{current.factor ? current.factor.toFixed(2) : '不参与计件'}</dd></div>
          <div><dt>试用系数</dt><dd>{current.trial === null ? '—（未设）' : `${current.trial.toFixed(2)}（试用期按此折算）`}</dd></div>
          <div><dt>工资类型</dt><dd>{current.pay}</dd></div>
          <div><dt>当前版本</dt><dd>{current.since} 起</dd></div>
          <div><dt>在岗人数</dt><dd>{current.holders === null ? '—（未维护）' : `${current.holders} 人`}</dd></div>
          <div><dt>职务代码</dt><dd>{current.code}</dd></div>
        </dl>

        {draft && <div className="rp-block">
          <p className="rp-block-head"><strong>待发布版本</strong><small>{draft.from} 生效</small></p>
          <p className="rp-formula">系数 <b>{current.factor.toFixed(2)} → {draft.factor.toFixed(2)}</b>，起草人 {draft.by}（{draft.at}）。发布后只进 12 月及以后工资期；11 月已封存的工资单不重算——要改已发工资走工资更正，不在这里改系数。</p>
          <button type="button" className="rp-link" onClick={() => { setDrafts({...drafts, [current.id]: undefined}); setMsg(`已撤回 ${current.name} 的待发布版本，现行系数仍是 ${current.factor.toFixed(2)}。`); }}>撤回这份草稿</button>
        </div>}

        <div className="rp-block">
          <p className="rp-block-head"><strong>版本链</strong><small>历史不可改</small></p>
          <ul className="js-timeline">
            <li><span className="rp-tag is-ok">现行</span><b>{current.since}</b><em>{current.factor ? current.factor.toFixed(2) : '—'}</em></li>
            {current.prev !== null && current.prev !== undefined && (
              <li><span className="rp-tag">上一版</span><b>（前一版）</b><em>{current.prev.toFixed(2)}</em></li>
            )}
          </ul>
          <p className="rp-muted">历史版本在数据库里各占一行（按生效日），本列表只显示最近一条。</p>
        </div>

        <div className="rp-block">
          <p className="rp-block-head"><strong>这个职务在哪儿被引用</strong><small>改之前先看</small></p>
          <ul className="rp-facts" style={{border: 0, padding: 0}}>
            <div><dt>在岗任职</dt><dd>{current.holders === null ? '未维护' : `${current.holders} 人`}（人事·任职）</dd></div>
            <div><dt>定额设置</dt><dd><a className="rp-link" href="#labor-quota">员工定额 · 同口径</a></dd></div>
            <div><dt>报工计件</dt><dd>按本职务系数折算</dd></div>
          </ul>
        </div>

        {editing === current.id ? <div className="rp-block">
          <p className="rp-block-head"><strong>起草新版本</strong><small>不覆盖历史</small></p>
          <div className="js-form">
            <label>新计件系数<input value={factor} onChange={e => setFactor(e.target.value)} inputMode="decimal" placeholder={current.factor ? current.factor.toFixed(2) : '如 1.00'} /></label>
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
        </>}
      </aside>
    </div>
  </div>;
}
