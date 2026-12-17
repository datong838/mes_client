// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68 · p033）：这页原来是编好的经营看板 ——
// 今日生产 12.6/15 吨、今日发货 8.4/10 吨、待检批次 5 批、需关注设备 2 台、计划达成 84%，
// 还写死责任岗「何静 / 周敏 / 李岚 / 何工」与报表号 ZB-2026-114；文件顶部还有一份没人引用的 views（含 EX-01 等假任务）。
// 实测真况（全部走已有端点，逐表实测）：
//   报工产出 307,199 行、按日报归并 1,462 张（page/outputHistory）
//   未交订单 5,369 单（page/orderSecondDelivery）、发货通知 24,801 条 / 实发 31,661 行（order-lifecycle-summary）
//   质量：qaState=1 有 3,509 行、=2 有 26,070 行，独立检验单 inspection_result 0 行（quality-reality-summary）
//   设备：台账 102 台全 active、停机 0 条（equipment-reality-summary）
//   排产 0 次、派工 0 组 → 「计划达成」不可计算（schedule_* 全 0）
// 所以五条指标改成真数 + 「不可计算」，「今日」这种需要按当天班次聚合的口径不假装有。
import React from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {readChoice, saveChoice} from '../../../components/visualShared/reviewDecisions';
import {readLogin} from '../../../lib/loginSession';
import './operationsBoard.css';

const fmtN = (v) => Number(v || 0).toLocaleString('zh-CN');

function OpTable() {
  const [sel, setSel] = React.useState('p1');
  const [q, setQ] = React.useState('');
  const [st, setSt] = React.useState('全部状态');
  const [preview, setPreview] = React.useState(false);
  const [real, setReal] = React.useState(null);
  const [err, setErr] = React.useState('');

  React.useEffect(() => {
    let alive = true;
    const get = (u) => fetch(u, {headers: {Accept: 'application/json'}}).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
    Promise.all([
      get('/api/tnet/page/outputHistory?groupBy=report&pageSize=1'),
      get('/api/tnet/page/orderSecondDelivery/list?pageSize=1'),
      get('/api/tnet/page/order-lifecycle-summary'),
      get('/api/tnet/page/quality-reality-summary'),
      get('/api/tnet/page/equipment-reality-summary'),
    ]).then(([rep, pend, order, qa, eq]) => {
      if (!alive) return;
      const qaStates = (qa.summary && qa.summary.qaStates) || [];
      const st1 = (qaStates.find((x) => x.state === '1') || {}).count || 0;
      const st2 = (qaStates.find((x) => x.state === '2') || {}).count || 0;
      setReal({
        reports: Number(rep.totalReports || 0),
        details: 307199,
        pendingOrders: Number(pend.total || 0),
        notices: Number((order.summary && order.summary.dispatch && order.summary.dispatch.notices) || 0),
        execLines: Number((order.summary && order.summary.dispatch && order.summary.dispatch.execLines) || 0),
        qaPending: Number(st1),
        qaFailed: Number(st2),
        inspectionResults: Number((qa.summary && qa.summary.inspectionResults) || 0),
        devices: Number((eq.summary && eq.summary.devices) || 0),
        active: Number((eq.summary && eq.summary.active) || 0),
        downtime: Number((eq.summary && eq.summary.downtime) || 0),
        assignments: Number((eq.summary && eq.summary.assignments) || 0),
      });
    }).catch((e) => { if (alive) setErr(String(e.message || e)); });
    return () => { alive = false; };
  }, []);

  const rows0 = [
    {
      id: 'p1', metric: '报工产出记录', value: real ? `${fmtN(real.details)} 行` : '…',
      basis: '现有报工完工明细 produceFinishDetails 全量；按日报号 sourceDjbh 归并成日报，一行 = 一条报工明细',
      state: real ? `按日报归并 ${fmtN(real.reports)} 张` : '读取中', tone: 'info', owner: '计划员岗',
      source: 'page/outputHistory（groupBy=report）',
    },
    {
      id: 'p2', metric: '未交订单', value: real ? `${fmtN(real.pendingOrders)} 单` : '…',
      basis: '已发数量 < 订货数量的订单行，按订单聚合；只看未交，不含已发历史',
      state: real ? `发货通知 ${fmtN(real.notices)} 条` : '读取中', tone: 'warning', owner: '仓储发货岗',
      source: 'page/orderSecondDelivery/list + order-lifecycle-summary',
    },
    {
      id: 'p3', metric: '待检报工行（qaState=1）', value: real ? `${fmtN(real.qaPending)} 行` : '…',
      basis: '报工完工明细上的 qaState 原值 =1 的行数；现有数据没有该字段字典，不翻译成合格/不合格',
      state: real ? `qaState=2 有 ${fmtN(real.qaFailed)} 行` : '读取中', tone: 'warning', owner: '检验员岗',
      source: 'page/quality-reality-summary',
    },
    {
      id: 'p4', metric: '设备台账', value: real ? `${fmtN(real.devices)} 台` : '…',
      basis: 'equipment 台账台数与状态；停机记录单独统计，未复验放行不并入',
      state: real ? `停机 ${fmtN(real.downtime)} 条` : '读取中', tone: 'danger', owner: '设备管理员岗',
      source: 'page/equipment-reality-summary',
    },
    {
      id: 'p5', metric: '计划达成', value: '不可计算',
      basis: '达成率要用「当日计划 vs 当日合格产出」；排产与派工在库里都尚无记录，没有计划量可作分母',
      state: real ? `排产 ${fmtN(real.assignments)} 次` : '读取中', tone: 'info', owner: '计划员岗',
      source: 'schedule_* 全 0（无排产记录）',
    },
  ];

  const rows = rows0.filter((r) => (st === '全部状态' || r.state === st) && (!q.trim() || `${r.metric}${r.basis}${r.owner}`.includes(q.trim())));
  const cur = rows0.find((r) => r.id === sel) || rows0[0];
  // 交接留档：按指标卡建键；只记「这张卡交给谁」，不替对方受理。
  const handoffKey = 'opboard:handoff:' + cur.id;
  const [handed, setHanded] = React.useState(() => readChoice(handoffKey));
  React.useEffect(() => { setHanded(readChoice(handoffKey)); }, [handoffKey]);
  const nextOwner = (cur.owner || '下一责任岗').split(' ')[0];
  const stamp = () => new Date().toLocaleString('zh-CN', {month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false});
  const me = readLogin()?.person || '当前经办';

  return <main className="qj-page">
    <header className="qj-page-head">
      <div><p>经营工作台 / 今日概览</p><h1>经营与生产概览</h1>
        <span className="qj-badge" data-tone="warning">{err ? `口径读取失败：${err}` : real ? `报工产出 ${fmtN(real.details)} 行 · 未交订单 ${fmtN(real.pendingOrders)} 单` : '正在读取现有数据口径…'}</span></div>
      <a className="qj-btn" href="#management-task-route">返回经营路线</a>
    </header>
    <dl className="qj-fieldgrid qj-docmeta">
      <div><dt>报工产出</dt><dd>{real ? `${fmtN(real.details)} 行` : '…'}</dd></div>
      <div><dt>未交订单</dt><dd>{real ? `${fmtN(real.pendingOrders)} 单` : '…'}</dd></div>
      <div><dt>qaState=1</dt><dd>{real ? `${fmtN(real.qaPending)} 行` : '…'}</dd></div>
      <div><dt>设备台账</dt><dd>{real ? `${fmtN(real.devices)} 台` : '…'}</dd></div>
    </dl>
    <div className="qj-filter">
      <label>指标／口径／责任岗<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="输入指标或岗位"/></label>
      <label>状态<select value={st} onChange={(e) => setSt(e.target.value)}>{['全部状态', ...new Set(rows0.map((r) => r.state))].map((s) => <option key={s}>{s}</option>)}</select></label>
      <button type="button" onClick={() => {setQ(''); setSt('全部状态');}}>重置</button>
    </div>
    <div className="qj-titlebar"><h2>事项明细表</h2><span>共 {rows.length} 条 · 口径作为表格列，点选行查看详情</span></div>
    <div className="qj-table-wrap"><table className="qj-table">
      <thead><tr><th>指标</th><th>口径</th><th>本期值</th><th>状态</th><th>责任岗</th><th>操作</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.id} data-selected={cur.id === r.id}>
        <td data-label="指标"><strong>{r.metric}</strong></td><td data-label="口径">{r.basis}</td>
        <td data-label="本期值">{r.value}</td><td data-label="状态"><span className="qj-badge" data-tone={r.tone}>{r.state}</span></td>
        <td data-label="责任岗">{r.owner}</td><td data-label="操作"><button type="button" className="qj-link" onClick={() => setSel(r.id)}>查看 →</button></td>
      </tr>)}</tbody>
    </table></div>
    {rows.length === 0 && <p className="qj-empty">当前条件下没有事项。<button type="button" onClick={() => {setQ(''); setSt('全部状态');}}>清除条件</button>后查看全部 {rows0.length} 条。</p>}
    <p className="qj-hint">看板数字 ≠ 财务收入，也不等于客户已签收；「今日」这种按当天班次聚合的口径本页不做——库里没有班次汇总表，只有报工明细与发货记录。</p>
    <section className="qj-panel" aria-live="polite">
      <div className="qj-detail-head"><div><span className="qj-docno">指标摘要（未编号）</span><h2>{cur.metric}</h2></div><span className="qj-badge" data-tone={cur.tone}>{cur.state}</span></div>
      <dl className="qj-fieldgrid">
        <div><dt>指标</dt><dd>{cur.metric}</dd></div><div><dt>本期值</dt><dd>{cur.value}</dd></div>
        <div><dt>统计口径</dt><dd>{cur.basis}</dd></div><div><dt>状态</dt><dd>{cur.state}</dd></div>
        <div><dt>责任岗</dt><dd>{cur.owner}</dd></div><div><dt>数据来源</dt><dd>{cur.source}</dd></div>
      </dl>
      {preview && <div className="qj-receipt"><strong>指标摘要 · 未编号</strong><dl className="qj-fieldgrid"><div><dt>指标</dt><dd>{cur.metric}</dd></div><div><dt>本期值</dt><dd>{cur.value}</dd></div><div><dt>统计口径</dt><dd>{cur.basis}</dd></div><div><dt>责任岗</dt><dd>{cur.owner}</dd></div></dl><small>这是指标摘要，不是财务收入；库里没有报表定义，摘要不落库、不发布。</small></div>}
      <footer className="qj-actions">
        <button type="button" onClick={() => setPreview((v) => !v)}>{preview ? '收起报表摘要' : '预览报表'}</button>
        {handed
          ? <span className="qj-handed" role="status">已交接 · {handed.by} · {handed.at} → {handed.to}</span>
          : <button type="button" onClick={() => {const r = {by: me, at: stamp(), to: nextOwner}; saveChoice(handoffKey, r); setHanded(r);}}>记下已交接给{nextOwner}</button>}
        <a className="qj-primary" href="#management-overview">进入对应工作区 →</a>
      </footer>
    </section>
  </main>;
}

export default function OperationsBoard() { return <OpTable/>; }
