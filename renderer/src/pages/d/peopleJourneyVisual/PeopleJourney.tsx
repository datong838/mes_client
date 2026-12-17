// @ts-nocheck — 视觉稿移植（九十五节）· 数据版接线（2026-12-09）
import React, {useCallback, useEffect, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import Pager from '../../../components/visualShared/Pager';
import '../orderJourneyVisual/orderJourney.css';
import './peopleJourney.css';
import '../peopleTaskRoute/peopleShell.css';
import '../qualityJourneyVisual/qualityJourney.css';

// 人员与薪资跟进（人员与任职 → 工资草算 → 工资结算）
// 数据来源：GET /api/tnet/page/peopleJourney → items[]
//   items[] = 员工：id / employeeName / department / role / salaryBand / currentSalary
//             / hireDate / contractEndDate / contractExpiring / inJob
// 待办口径（真实、可解释）：合同即将到期 → 待续签；部门含「离职」→ 已离职；其余在职。
// **工资草算/结算两环节老库没有工资单与支付记录**（payroll 相关表无数据），明细只列员工档案，
// 金额列显示该员工当前薪资（老库 employee.currentSalary，非本月应发），并注明。
// 设计版原来的 HR-2026-0118 / 陈晓 / ¥6,800 全为示意，已删除。
const API = '/api/tnet/page/peopleJourney';

const money = v => (v === null || v === undefined ? '—' : `¥ ${Number(v).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`);

export default function PeopleJourney({onOpen, onBack}) {
  const [selected, setSelected] = useWorkspaceState('people-journey-selected', 'people');
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({total: 0, expiring: 0, left: 0, inJob: 0, bands: 0, zeroPay: 0, contractFilled: 0});
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('全部状态');
  const [page, setPage] = useState(1);
  const PAGE = 20;

  // 关键字与状态下推到后端：员工档案 1,026 人，前端只能筛当页。
  const load = useCallback(() => {
    setLoading(true); setErr('');
    const qs = new URLSearchParams({page: String(page), pageSize: String(PAGE)});
    if (keyword.trim()) qs.set('keyword', keyword.trim());
    if (status !== '全部状态') qs.set('status', status);
    return fetch(`${API}?${qs}`)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(d => {
        setItems(d.items || []);
        setTotal(d.total || 0);
        setStats(d.stats || {total: 0, expiring: 0, left: 0, inJob: 0, bands: 0, zeroPay: 0, contractFilled: 0});
      })
      .catch(e => setErr(String(e.message || e)))
      .finally(() => setLoading(false));
  }, [page, keyword, status]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [keyword, status]);

  const todos = items.map(e => {
    const left = /离职/.test(String(e.department || ''));
    const state = left ? '已离职' : e.contractExpiring ? '待续签' : '在职';
    const id = e.id === 'people' ? '#people' : '#people';
    return {
      code: e.id,
      id: 'people',
      title: `${e.employeeName || '—'} · ${e.department || '—'} ${e.role || ''}`.trim(),
      amount: `职级 ${e.salaryBand || '—'} · 当前薪资 ${money(e.currentSalary)}`,
      period: e.contractEndDate ? `合同到期 ${String(e.contractEndDate).slice(0, 10)}` : '合同到期 —',
      owner: e.department || '—',
      status: state,
      salaryBand: e.salaryBand,
      href: id,
    };
  });

  const expiring = todos.filter(x => x.status === '待续签');
  const current = {id: selected};

  const steps = [
    {id: 'people', number: '01', name: '人员与任职', state: '待核对', owner: '人事专员', title: '查看员工和任职资料',
      detail: '选择员工后查看档案、部门和岗位资料；合同到期日在档案上，不另建待办表。',
      facts: [['在职人数', `${stats.inJob} 人（全库）`], ['待续签', `${stats.expiring} 人（全库，合同到期日仅 ${stats.contractFilled} 人已填）`], ['责任岗位', '人事专员']],
      href: '#people', action: '进入人员工作区'},
    {id: 'calculation', number: '02', name: '工资草算', state: '无工资单', owner: '薪资专员', title: '查看工资来源与草算',
      detail: '现有数据没有工资单与草算记录（payroll 表无数据），本页只给员工与职级档案；薪资计算请进工作区实时算。',
      facts: [['职级分布', `${stats.bands} 档（P25/P50/P75 分位；baseWages ${stats.zeroPay}/${stats.total} 人为 0，分位切不开）`], ['责任岗位', '薪资专员']],
      href: '#payroll-calculation', action: '进入薪资计算'},
    {id: 'settlement', number: '03', name: '工资结算', state: '无支付记录', owner: '薪资负责人', title: '查看工资结算资料',
      detail: '现有数据没有工资支付/核销记录，支付结果由财务岗单独核实；本页不展示他人薪资明细。',
      facts: [['支付记录', '现有数据没有'], ['责任岗位', '薪资负责人']],
      href: '#payroll-settlement', action: '进入工资结算'},
  ];
  const step = steps.find(s => s.id === selected) || steps[0];

  const exceptions = [
    {tone: 'warn', title: '草算、发布与支付分三段办理', text: '工资草算需独立复核后才能发布；发布工资资料不等于资金已支付，支付结果由财务岗位单独核实。'},
    {tone: 'stop', title: '已支付历史不被更正覆盖', text: '已支付的原始工资单与支付记录按原样保留；更正草稿只调整拟调整金额，差额单独核对、审批和支付。'},
    {tone: '', title: '本人、代办与审批分开', text: '本人查看自己的工资明细；受准代办只能看授权对象与时限内的摘要；审批由薪资负责人单独执行。'},
    {tone: 'ok', title: '他人工资金额在本页遮蔽', text: '他人应发、扣项与实发金额一律遮蔽，仅显示单据编号、期间与状态。'},
  ];

  const statusOptions = ['全部状态', '在职', '待续签', '已离职'];
  // 后端已按关键字/状态在全量上过滤并分页，这里不再二次过滤
  const shown = todos;
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const go = href => { onOpen?.(href.slice(1)); window.location.hash = href; };

  return <main className="oj people-journey qj-ui">
    <header className="oj-header">
      <div>
        <p>人事工作台 / 人员与薪资跟进</p>
        <h1>人员与薪资跟进</h1>
        <span className="qj-header-state">
          <i className="qj-dot" data-tone="warning" />
          {loading ? '正在读取人员档案…' : `员工档案 ${stats.total} 人 · 合同待续签 ${stats.expiring} 人（全库）`}
        </span>
      </div>
      <button type="button" onClick={() => onBack ? onBack() : (window.location.hash = '#workbench')}>返回我的工作</button>
    </header>

    <section className="oj-order" aria-label="人员薪资概况">
      <div><span>员工档案</span><strong>{loading ? '…' : `${stats.total} 人`}</strong><small>现有数据员工主档（全库）</small></div>
      <div><span>合同待续签</span><strong>{loading ? '…' : `${stats.expiring} 人`}</strong><small>90 天内到期（合同到期日仅 {stats.contractFilled} 人已填）</small></div>
      <div><span>工资单</span><strong>—</strong><small>现有数据没有工资单数据</small></div>
      <div><span>当前查看</span><strong>{step.name}</strong><small>{step.owner} · {step.state}</small></div>
    </section>

    <section className="oj-todo" aria-label="当前待办">
      <header><h2>当前待办</h2><span>{loading ? '…' : `共 ${stats.total} 人`} · 本页 {todos.length} 项 · 按合同到期与在职状态</span></header>
      <div className="pq-todo">{todos.slice(0, 6).map(item => <button type="button" key={item.code} className="pq-todo-item"
        aria-pressed={selected === 'people'} onClick={() => setSelected('people')}>
        <span className="pq-todo-line"><strong>{item.code}</strong><em>{item.status}</em></span>
        <span>{item.title}</span>
        <span className="pq-todo-meta">
          <span>职级/薪资 <b>{item.amount}</b></span>
          <span>到期 <b>{item.period}</b></span>
          <span>部门 <b>{item.owner}</b></span>
        </span>
      </button>)}</div>
    </section>

    <section className="oj-journey">
      <header><div><h2>人员与薪资环节</h2><p>选择环节查看该环节的工作内容。</p></div><span>人员 → 工资草算 → 工资结算</span></header>
      <nav aria-label="人员与薪资环节">{steps.map(s => <button type="button" key={s.id} aria-pressed={step.id === s.id} onClick={() => setSelected(s.id)}><b>{s.number}</b><span><strong>{s.name}</strong><small>{s.owner}</small></span><em>{s.state}</em></button>)}</nav>
    </section>

    <section id="peopleJourney-detail" className="oj-detail qj-detail" aria-live="polite">
      <header className="qj-detail-head">
        <div><span className="qj-docno">人员档案 · {step.name}</span><h2>{step.title}</h2></div>
        <span className="qj-badge" data-tone="warning">{step.state}</span>
      </header>
      <dl className="qj-head-meta">
        <div><dt>责任岗位</dt><dd>{step.owner}</dd></div>
        <div><dt>工资期间</dt><dd>—</dd></div>
        <div><dt>来源环节</dt><dd>{step.number} {step.name}</dd></div>
      </dl>
      <dl className="qj-fieldgrid">{step.facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>

      <div className="qj-table-head"><h3>办理明细</h3><span>本页 {todos.length} 条 · 共 {total} 条</span></div>
      <div className="qj-table-wrap">
        <table className="qj-table">
          <thead><tr><th>员工编号</th><th>对象</th><th>数量 / 金额</th><th>状态</th><th>责任岗</th><th>操作</th></tr></thead>
          <tbody>{todos.map(t => <tr key={t.code}>
            <td data-label="员工编号"><strong>{t.code}</strong></td>
            <td data-label="对象">{t.title}</td>
            <td data-label="数量 / 金额">{t.amount}</td>
            <td data-label="状态"><span className="qj-badge" data-tone={t.status === '已离职' ? 'danger' : t.status === '待续签' ? 'warning' : 'info'}>{t.status}</span></td>
            <td data-label="责任岗">{t.owner}</td>
            <td data-label="操作"><button type="button" className="qj-link" onClick={() => go('#people')}>打开 →</button></td>
          </tr>)}</tbody>
        </table>
      </div>
      {!loading && !todos.length && <p className="qj-empty">{err ? `读取失败：${err}` : '现有数据没有员工档案。'}</p>}

      <div className="qj-table-head"><h3>例外与结果</h3><span>共 {exceptions.length} 条</span></div>
      <div className="qj-table-wrap">
        <table className="qj-table">
          <thead><tr><th>事项</th><th>状态</th><th>办理结果</th></tr></thead>
          <tbody>{exceptions.map(e => <tr key={e.title}>
            <td data-label="事项"><strong>{e.title}</strong></td>
            <td data-label="状态"><span className="qj-badge" data-tone={e.tone === 'stop' || e.tone === 'warn' ? 'danger' : e.tone === 'ok' ? 'success' : 'info'}>{e.tone === 'stop' ? '阻断' : e.tone === 'warn' ? '待核' : e.tone === 'ok' ? '已处理' : '提示'}</span></td>
            <td data-label="办理结果">{e.text}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <p className="qj-hint">草算、发布与支付分三段办理；已支付历史不被更正覆盖，他人工资金额在本页遮蔽。</p>
      <footer className="qj-actions"><button type="button" className="qj-primary" onClick={() => go(step.href)}>{step.action} →</button></footer>
    </section>

    <section className="qj-related" aria-label="关联单据">
      <header className="qj-related-head">
        <div><h2>关联单据</h2><span>本页 {shown.length} 条 · 共 {total} 条</span></div>
        <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('mes-chat-open', {detail: 'people'}))}>打开人事薪资协作群</button>
      </header>
      <div className="qj-filter">
        <label>编号／对象<input value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="输入员工编号或部门" /></label>
        <label>状态<select value={status} onChange={e => setStatus(e.target.value)}>{statusOptions.map(t => <option key={t}>{t}</option>)}</select></label>
        <button type="button" onClick={() => { setKeyword(''); setStatus('全部状态'); }}>重置</button>
      </div>
      <div className="qj-table-wrap">
        <table className="qj-table">
          <thead><tr><th>员工编号</th><th>对象</th><th>数量 / 金额</th><th>状态</th><th>责任岗</th><th>期间</th><th>操作</th></tr></thead>
          <tbody>{shown.map(t => <tr key={`r-${t.code}`}>
            <td data-label="员工编号"><strong>{t.code}</strong></td>
            <td data-label="对象">{t.title}</td>
            <td data-label="数量 / 金额">{t.amount}</td>
            <td data-label="状态"><span className="qj-badge" data-tone={t.status === '已离职' ? 'danger' : t.status === '待续签' ? 'warning' : 'info'}>{t.status}</span></td>
            <td data-label="责任岗">{t.owner}</td>
            <td data-label="期间">{t.period}</td>
            <td data-label="操作"><button type="button" className="qj-link" onClick={() => go('#people')}>打开 →</button></td>
          </tr>)}</tbody>
        </table>
      </div>
      {!loading && shown.length === 0 && <p className="qj-empty">
        当前条件下没有关联单据。<button type="button" onClick={() => { setKeyword(''); setStatus('全部状态'); }}>清除条件</button>后查看全部 {stats.total} 条。
      </p>}
      <Pager page={page} pages={pages} onChange={setPage} total={total} size={PAGE} label="员工档案分页" />
    </section>
  </main>;
}
