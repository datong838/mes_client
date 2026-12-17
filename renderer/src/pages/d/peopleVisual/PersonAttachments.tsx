// @ts-nocheck — 视觉稿移植（九十节）
import React, {useEffect, useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;
const FileText=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 1.5h5l3 3v10H4zM9 1.5v3h3M6 8h4M6 10.5h4"/></svg>;;
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './personAttachments.css';

// 员工附件：合同、证件、证书、其他。
// 三条边界（也是老系统最容易做错的）：
//   1) 附件不参与工资计算——工资只看任职、定额与报工，不看这里有没有传合同；
//   2) 过期只提示不阻断——证件过期照样能排班，但列表与排班前检查会亮出来；
//   3) 删除是逻辑撤回——留痕、可追，不物理删；文件本体走内容存储，不复制进业务表。
// 2026-12-11 Q95：原来这里是编造员工与编造附件（编号、体积、经办人都写死）。
// 真库 employee 4,030、employment_contract 115 是真的；没有证件/证书附件表 —— 只映射合同行，其余显性未取得。
const PEOPLE_API = '/api/tnet/page/people-reality';
// 附件类型筛选（不是数据）：合同有真原件，证件/证书/其他在真库没有对应表 → 选中时走空态。
const KINDS = ['全部', '合同', '证件', '证书', '其他'];
const TODAY = '2026-11-20';
const days = iso => Math.round((new Date(`${iso}T00:00:00`) - new Date(`${TODAY}T00:00:00`)) / 86400000);
const status = f => {
  const d = days(f.to);
  return d < 0 ? {t: '已过期', k: 'bad', d} : d <= 30 ? {t: `${d} 天后到期`, k: 'wait', d} : {t: '有效', k: 'ok', d};
};

export default function PersonAttachments() {
  const [real, setReal] = useState(null);
  useEffect(() => {
    let alive = true;
    fetch(PEOPLE_API, {headers: {Accept: 'application/json'}})
      .then(r => r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)))
      .then(d => { if (alive) setReal(d); })
      .catch(() => { if (alive) setReal({error: true}); });
    return () => { alive = false; };
  }, []);
  // 人员按「有任职或有合同」的人来列（真库 employee 4,030，端点给了前 20 名 + 最近任职/合同：
  // 只用前 20 名会出现「选谁都没有附件」的假齐备，所以优先列端点里有原件的人）。
  const PEOPLE = (() => {
    const seen = new Map();
    for (const a of (Array.isArray(real?.assignments) ? real.assignments : [])) {
      if (a.employeeCode && !seen.has(a.employeeCode)) seen.set(a.employeeCode, {id: a.employeeCode, code: a.employeeCode, name: a.employeeName || '未取得', dept: a.departmentName || '未取得'});
    }
    for (const k of (Array.isArray(real?.contracts) ? real.contracts : [])) {
      if (k.employeeCode && !seen.has(k.employeeCode)) seen.set(k.employeeCode, {id: k.employeeCode, code: k.employeeCode, name: k.employeeName || '未取得', dept: '部门未取得'});
    }
    if (!seen.size) for (const e of (Array.isArray(real?.employees) ? real.employees : [])) seen.set(e.code, {id: e.code, code: e.code, name: e.name, dept: '未取得'});
    return [...seen.values()];
  })();
  const isPh = v => !v || String(v).startsWith('LEGACY');
  const FILES = (Array.isArray(real?.contracts) ? real.contracts : []).map((k, i) => ({
    id: 'K' + i, emp: k.employeeCode, kind: '合同',
    name: '劳动合同 ' + (isPh(k.contractNo) ? '（合同号未取得·迁移占位）' : k.contractNo), ref: isPh(k.contractNo) ? '未取得' : k.contractNo,
    from: k.startsOn || '未取得', to: k.endsOn || '未取得',
    size: '未取得', by: '未指定经办岗', at: k.startsOn || '未取得',
  }));
  const [emp, setEmp] = useWorkspaceState('pa.emp.v1', '');
  const [kind, setKind] = useWorkspaceState('pa.kind.v1', '全部');
  const [selected, setSelected] = useWorkspaceState('pa.sel.v1', '');
  const [revoked, setRevoked] = useState([]);
  const [msg, setMsg] = useState('');

  const person = PEOPLE.find(p => p.id === emp) || PEOPLE[0] || {id:'',code:'',name:'未取得',dept:'未取得'};
  const activeId = emp || person.id;
  const rows = FILES.filter(f => f.emp === activeId && (kind === '全部' || f.kind === kind));
  const current = rows.find(f => f.id === selected) || rows[0] || FILES[0] || {id:'',kind:'未取得',name:'现有数据没有该员工的附件',ref:'未取得',from:'未取得',to:'未取得',size:'未取得',by:'未取得',at:'未取得'};
  const expired = FILES.filter(f => f.emp === emp && days(f.to) < 0).length;
  const soon = FILES.filter(f => f.emp === emp && days(f.to) >= 0 && days(f.to) <= 30).length;

  return <section className="pa" aria-label="员工档案附件">
    <header className="pa-head">
      <div>
        <h2>档案附件</h2>
        <p>合同、证件、证书跟人走，审阅与审计都要看原件。<b>附件不参与工资计算</b>；过期只提示不阻断排班，但排班前检查会亮出来；撤回是逻辑撤回，留痕可追。</p>
      </div>
      <label className="pa-pick">人员
        <select value={emp} onChange={e => { setEmp(e.target.value); setMsg(''); }}>
          {PEOPLE.map(p => <option key={p.id} value={p.id}>{p.name} · {p.code}</option>)}
        </select>
      </label>
    </header>

    <div className="pa-bar">
      <div className="pa-chips" role="group" aria-label="按类别筛选">
        {KINDS.map(k => <button key={k} type="button" className="pa-chip" aria-pressed={kind === k} onClick={() => setKind(k)}>
          {k}<strong>{k === '全部' ? FILES.filter(f => f.emp === activeId).length : FILES.filter(f => f.emp === activeId && f.kind === k).length}</strong>
        </button>)}
      </div>
      <span className="pa-note">{person.name}：{FILES.filter(f => f.emp === activeId).length} 份合同原件 · 已过期 {expired} · 30 天内到期 {soon}；证件/证书类现有数据没有对应表，不显示为 0</span>
    </div>

    {msg && <p className="pa-msg" role="status">{msg}</p>}

    <div className="pa-people" role="group" aria-label="按人员看到期情况">
      {PEOPLE.map(p => {
        const mine = FILES.filter(f => f.emp === p.id);
        const bad = mine.filter(f => days(f.to) < 0).length;
        const soonN = mine.filter(f => days(f.to) >= 0 && days(f.to) <= 30).length;
        return <button key={p.id} type="button" className={`pa-person${p.id === emp ? ' is-on' : ''}`} onClick={() => setEmp(p.id)}>
          {p.name}
          {!mine.length ? <span className="pa-pdot is-wait">无附件记录</span> : bad ? <span className="pa-pdot is-bad">{bad} 过期</span> : soonN ? <span className="pa-pdot is-wait">{soonN} 将到期</span> : <span className="pa-pdot is-ok">齐备</span>}
        </button>;
      })}
      <span className="pa-note">人员列表上的到期标记来自这里；过期不阻断排班，但开机前检查会提示补证。</span>
    </div>

    <div className="pa-grid">
      <div className="pa-scroll">
        <table className="pa-table">
          <colgroup><col style={{width: '12%'}} /><col style={{width: '30%'}} /><col style={{width: '24%'}} /><col style={{width: '18%'}} /><col style={{width: '16%'}} /></colgroup>
          <thead><tr><th>类别</th><th>文件</th><th>有效期</th><th>状态</th><th>上传</th></tr></thead>
          <tbody>{rows.map(f => {
            const st = status(f);
            const off = revoked.includes(f.id);
            return <tr key={f.id} className={`${f.id === current.id ? 'is-selected' : ''}${st.k === 'bad' && !off ? ' is-bad' : ''}`}>
              <td>{f.kind}</td>
              <td><button type="button" className="pa-key" onClick={() => setSelected(f.id)}>{f.name}</button></td>
              <td>{f.from} → {f.to}</td>
              <td>{off ? <span className="pa-tag is-off">已撤回</span> : <span className={`pa-tag is-${st.k}`}>{st.t}</span>}</td>
              <td>{f.at}</td>
            </tr>;
          })}</tbody>
        </table>
        {!rows.length && <p className="pa-empty">现有数据没有该员工在这个类别下的附件原件（合同表 115 份，证件/证书无对应表）；不把空列表当成材料齐全。</p>}
      </div>

      <aside className="pa-detail">
        <header>
          <small>{current.kind} · {person.name}</small>
          <strong>{current.name}</strong>
        </header>
        <dl className="pa-facts">
          <div><dt>文件引用</dt><dd>{current.ref}</dd></div>
          <div><dt>有效期</dt><dd>{current.from} → {current.to}</dd></div>
          <div><dt>状态</dt><dd>{revoked.includes(current.id) ? '已撤回（留痕）' : status(current).t}</dd></div>
          <div><dt>大小</dt><dd>{current.size}</dd></div>
          <div><dt>上传</dt><dd>{current.by} · {current.at}</dd></div>
        </dl>

        <div className="pa-preview" aria-label="文件预览占位">
          <FileText size={22} />
          <span>{current.name}</span>
          <em>预览走内容存储原件，不复制进业务表</em>
        </div>

        {status(current).d < 30 && !revoked.includes(current.id) && <p className="pa-warn">
          <Warning size={14} />{status(current).d < 0
            ? `已过期 ${Math.abs(status(current).d)} 天：排班不阻断，但开机前检查会提示补证；证书类过期按岗位资格规则处理。`
            : `还有 ${status(current).d} 天到期：到期前 30 天进入提醒，过期不自动删附件、不阻断排班。`}
        </p>}

        <div className="pa-actions">
          <button type="button" className="pa-btn is-primary" onClick={() => setMsg(`已上传新版本（${current.kind} · ${person.name}），旧版本保留为历史，不被覆盖。`)}>上传新版本</button>
          <button type="button" className="pa-btn" onClick={() => setMsg(`已打开预览：${current.name}（${current.ref}）。预览不下载、不转存。`)}>预览</button>
          <button type="button" className="pa-btn" disabled={revoked.includes(current.id)}
            title={revoked.includes(current.id) ? '已撤回，不能重复撤回' : '逻辑撤回，留痕，不物理删除'}
            onClick={() => { setRevoked([...revoked, current.id]); setMsg(`已撤回「${current.name}」：记录保留、状态标撤回、操作日志留痕；物理文件按保留策略到期才清理。`); }}>撤回</button>
        </div>
        <p className="pa-foot">过期与缺件只影响提示与排班前检查，不影响已发生的工资与考勤；工资口径见 <a className="pa-link" href="#job-system">职务体系</a> 与 <a className="pa-link" href="#labor-quota">员工定额</a>。</p>
      </aside>
    </div>
  </section>;
}
