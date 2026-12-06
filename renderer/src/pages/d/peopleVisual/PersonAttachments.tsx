// @ts-nocheck — 视觉稿移植（九十节）
import React, {useState} from 'react';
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
const PEOPLE = [
  {id: 'EMP-1', code: 'EMP-2026-018', name: '陈晓', dept: '生产一部 · 挤压'},
  {id: 'EMP-2', code: 'EMP-2026-024', name: '李明', dept: '生产一部 · 挤压'},
  {id: 'EMP-3', code: 'EMP-2026-031', name: '周敏', dept: '精整部 · 时效'},
];
const KINDS = ['全部', '合同', '证件', '证书', '其他'];
const FILES = [
  {id: 'F1', emp: 'EMP-1', kind: '合同', name: '劳动合同 2026（签署版）', ref: 'DOC-ROOT-2026-A', from: '2026-01-01', to: '2026-12-31', size: '1.8 MB', by: '人事 林薇', at: '1 月 3 日'},
  {id: 'F2', emp: 'EMP-1', kind: '合同', name: '岗位津贴补充协议', ref: 'DOC-ROOT-2026-A-2', from: '2026-07-01', to: '2026-12-31', size: '420 KB', by: '人事 林薇', at: '7 月 2 日'},
  {id: 'F3', emp: 'EMP-1', kind: '证件', name: '身份证（正反面）', ref: 'DOC-ID-EMP1', from: '2021-05-20', to: '2031-05-20', size: '2.1 MB', by: '人事 林薇', at: '1 月 3 日'},
  {id: 'F4', emp: 'EMP-1', kind: '证件', name: '从业人员健康证', ref: 'DOC-HC-EMP1', from: '2025-11-30', to: '2026-11-30', size: '860 KB', by: '人事 林薇', at: '2025 年 12 月 1 日'},
  {id: 'F5', emp: 'EMP-1', kind: '证书', name: '挤压设备操作证 L2', ref: 'CERT-EMP1-REV2', from: '2025-12-01', to: '2026-12-01', size: '1.2 MB', by: '人事 林薇', at: '2025 年 12 月 2 日'},
  {id: 'F6', emp: 'EMP-1', kind: '证书', name: '叉车作业证（复审前）', ref: 'CERT-FK-EMP1-V1', from: '2022-09-30', to: '2026-09-30', size: '740 KB', by: '人事 林薇', at: '2022 年 10 月 8 日'},
  {id: 'F7', emp: 'EMP-2', kind: '合同', name: '劳动合同 2026（签署版）', ref: 'DOC-ROOT-2026-B', from: '2026-01-15', to: '2026-12-31', size: '1.7 MB', by: '人事 林薇', at: '1 月 16 日'},
  {id: 'F8', emp: 'EMP-2', kind: '证件', name: '身份证（正反面）', ref: 'DOC-ID-EMP2', from: '2022-03-11', to: '2032-03-11', size: '1.9 MB', by: '人事 林薇', at: '1 月 16 日'},
  {id: 'F9', emp: 'EMP-3', kind: '证书', name: '时效炉操作证 L1', ref: 'CERT-EMP3-L1', from: '2026-02-01', to: '2027-02-01', size: '980 KB', by: '人事 林薇', at: '2 月 3 日'},
];

const TODAY = '2026-11-20';
const days = iso => Math.round((new Date(`${iso}T00:00:00`) - new Date(`${TODAY}T00:00:00`)) / 86400000);
const status = f => {
  const d = days(f.to);
  return d < 0 ? {t: '已过期', k: 'bad', d} : d <= 30 ? {t: `${d} 天后到期`, k: 'wait', d} : {t: '有效', k: 'ok', d};
};

export default function PersonAttachments() {
  const [emp, setEmp] = useWorkspaceState('pa.emp.v1', 'EMP-1');
  const [kind, setKind] = useWorkspaceState('pa.kind.v1', '全部');
  const [selected, setSelected] = useWorkspaceState('pa.sel.v1', 'F4');
  const [revoked, setRevoked] = useState([]);
  const [msg, setMsg] = useState('');

  const person = PEOPLE.find(p => p.id === emp) || PEOPLE[0];
  const rows = FILES.filter(f => f.emp === emp && (kind === '全部' || f.kind === kind));
  const current = rows.find(f => f.id === selected) || rows[0] || FILES[0];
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
          {k}<strong>{k === '全部' ? FILES.filter(f => f.emp === emp).length : FILES.filter(f => f.emp === emp && f.kind === k).length}</strong>
        </button>)}
      </div>
      <span className="pa-note">{person.name}：{FILES.filter(f => f.emp === emp).length} 份附件 · 已过期 {expired} · 30 天内到期 {soon}</span>
    </div>

    {msg && <p className="pa-msg" role="status">{msg}</p>}

    <div className="pa-people" role="group" aria-label="按人员看到期情况">
      {PEOPLE.map(p => {
        const mine = FILES.filter(f => f.emp === p.id);
        const bad = mine.filter(f => days(f.to) < 0).length;
        const soonN = mine.filter(f => days(f.to) >= 0 && days(f.to) <= 30).length;
        return <button key={p.id} type="button" className={`pa-person${p.id === emp ? ' is-on' : ''}`} onClick={() => setEmp(p.id)}>
          {p.name}
          {bad ? <span className="pa-pdot is-bad">{bad} 过期</span> : soonN ? <span className="pa-pdot is-wait">{soonN} 将到期</span> : <span className="pa-pdot is-ok">齐备</span>}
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
        {!rows.length && <p className="pa-empty">这个类别下还没有附件；上传后即可在人员页与排班前检查里看到。</p>}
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
