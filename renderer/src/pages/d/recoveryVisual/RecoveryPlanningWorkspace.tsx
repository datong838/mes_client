// @ts-nocheck — 视觉稿移植（九十四节）
import React, { useEffect, useState } from 'react';
import { useTaskJourney } from '../../../components/visualShared/TaskJourney';
import { taskHref } from '../../../components/visualShared/taskRoute';
import { initialRecoveryPlanning, recoveryPlanningCommand, planResources } from './recoveryPlanningModel';
import approval from './recoveryPlanningApproval.json';
import Hint from '../../../components/visualShared/ContextHint';

export default function RecoveryPlanningWorkspace() {
  const journey = useTaskJourney(), { handoff, planning: s, setPlanning } = journey;
  const [read, setRead] = useState(false), [ack, setAck] = useState(false), [busy, setBusy] = useState(false);
  useEffect(() => { if (handoff && !s) setPlanning(initialRecoveryPlanning(handoff)); }, [handoff, s, setPlanning]);
  if (!handoff) return <section className="task-journey"><header><small>生产计划 / 余量重新排程</small><h1>恢复生产安排</h1><p>查看待重新安排的数量和计划时段。</p></header><section className="surface task-source"><h2>排程参考对照</h2><p>当前可查资料，与当前任务独立；以下安排尚未下发。</p><div className="planning-table"><table><thead><tr><th>生产任务</th><th>计划数量</th><th>计划时段</th><th>状态</th></tr></thead><tbody><tr><td>恢复生产 · 第一批</td><td>3 支</td><td>08:00—08:30</td><td>待确认</td></tr><tr><td>恢复生产 · 第二批</td><td>2 支</td><td>08:30—09:00</td><td>待确认</td></tr></tbody></table></div><p>当前尚未取得本次恢复任务，需先返回上一步查看关闭与恢复资料。</p><a className="button" href={taskHref()}>返回恢复任务</a></section></section>;
  if (!s) return <p role="status">正在读取本次新意图…</p>;
  const update = patch => { setRead(false); setAck(false); setPlanning(v => ({ ...v, ...patch, error: '' })); };
  const edit = (key, value) => update({ form: { ...s.form, [key]: value } });
  async function run(command) {
    if (busy) return; setBusy(true);
    const captured = s;
    try {
      const next = await recoveryPlanningCommand(captured, command, approval);
      setPlanning(old => old === captured ? next : { ...old, error: '读取期间输入或当前源已变化，原结果保留，请重新核对。' });
      setRead(false); setAck(false);
    } finally { setBusy(false); }
  }
  const taskReturn = <a className="button secondary" href={taskHref()}>返回本任务全程</a>;
  if (!s.current.access) return <section className="surface task-journey"><h1>当前范围不可读取</h1><p>原提交和历史在本地台账保留；当前页面不显示原资源、员工、批准或结果明细。</p>{taskReturn}</section>;
  if (s.unknown) return <section className="surface task-journey"><h1>本次采纳结果待核</h1><p>只核对原提交，不换编号重发，也不以页面未收到回执推断没有采纳。</p><details><summary>原提交身份</summary><p>{s.unknown.command} / {s.unknown.idempotencyKey}</p></details><button className="button" disabled={busy} onClick={() => run('query')}>查询本次原回执</button>{taskReturn}</section>;
  return <section className="task-journey"><header><small>生产计划 / 同一恢复意图接力 · 业务资料办理</small><h1>把本次5支排成3支与2支</h1></header><div className="task-boundary"><strong>页面范围</strong><p>此处只消费上一岗实际新生的意图。冻结、仿真、独立审核和正式采纳分步办理，原reopen批准不代替新派工批准。</p></div>
    <div className="task-boundary"><strong>本例业务时钟：2026年10月26日11:20（北京时间）</strong><p>来源11:05、冻结11:10、指定独立审核11:15，计划窗口为次日08:00—10:00。本地业务时钟用于审阅，不等今天的真实现场状态。</p></div>
    <section className="surface task-source"><div className="planning-toolbar"><label>核对当前职责<select aria-label="本任务办理职责" value={s.role} disabled={busy} onChange={e => update({ role: e.target.value })}><option value="planner">苏芮 · 生产计划</option><option value="executor">方衡 · 排程执行岗</option><option value="reader">派工接力岗 · 只读安排</option></select></label>{taskReturn}</div><p>职责选择仅组织本地任务，不授真实权限；正式渠道准入须按准确合同另核。</p>
      <div className="planning-facts"><div><small>本意图总量</small><strong>{s.current.capacity.quantity}支</strong></div><div><small>本意图已采纳</small><strong>{s.current.capacity.used}支</strong></div><div><small>当前额度版</small><strong>第{s.current.capacity.expectedVersion}版</strong></div><div><small>旧作业仍待处理</small><strong>{s.handoff.oldBalance.remaining_qty}支</strong></div></div>
      <p>旧关闭20支不减，旧余量30支不加；普通工序来源另核：普通已做40、原作业未发生承诺30、指定继任承诺10、原关闭20，普通当前可再排0。此前恢复意图5／已用3另列，本次仅选新意图5。</p>
    </section>
    <section className="surface task-source"><h2>1 · 冻结本次真实输入</h2><p>先核新意图、原关闭全时间谱系、工序第17版和完整资源／材料／客户用途，再记录本次输入。冻结不增加已用量。</p><div className="planning-fields"><label>业务日期<input type="date" value={s.form.businessDate} disabled={busy || !!s.release} onChange={e => edit('businessDate', e.target.value)} /></label><label>本次原因<input value={s.form.reason} disabled={busy || !!s.release} onChange={e => edit('reason', e.target.value)} /></label></div>
      <details><summary onClick={() => setRead(false)}>核对本案指定来源与当前变化</summary><ul>{planResources.map(r => <li key={r.id}>{r.name}：独占资源，容量／日历／能力与当时完整预约、占用和观察分别记录。</li>)}</ul><p>本案材料余额100公斤，其他预留20公斤，当前可分配80公斤。本案既定工程用量为每支2公斤，仅限本指定例；两候选分别6和4公斤，不是领料或耗用。</p><p>原工序下此前与本次恢复意图、历史消费均在全时间谱系中，不按新窗口裁掉旧关闭。新安排只能由本次release实际writer产生。</p><p>当前源版本{s.current.sourceVersion}，集合版本{s.current.predicatesVersion}，资源版{s.current.resourceVersion}，客户用途{s.current.eligible ? '本案当前可用' : '当前不可用'}。</p><label><input type="checkbox" checked={read} onChange={e => { setRead(e.target.checked); setAck(false); }} />已核本次来源，仅本轮有效；不产生批准</label></details>
      {s.freeze ? <p className="task-step-state">本次输入已冻结 · {s.freeze.result.reopenIntentCount}份新意图，额度当时{s.freeze.inputReopen.used_qty}／{s.freeze.inputReopen.quantity}支。原件不可覆盖。</p> : <button className="button" disabled={busy || !read || s.role !== 'planner'} onClick={() => run('freeze')}>记录本次冻结输入</button>}
    </section>
    <section className="surface task-source"><h2>2 · 比较本次新候选</h2><p>使用同一快照与固定求解种子，保每个候选的恢复来源、资源片和材料量。可行不等正式承诺。</p>{!s.simulation ? <button className="button" disabled={busy || !s.freeze || s.role !== 'planner'} onClick={() => run('simulate')}>运行本次固定仿真</button> : <><div className="planning-table"><table><thead><tr><th>候选分量</th><th>主量</th><th>次日时段</th><th>材料需求</th><th>来源</th></tr></thead><tbody>{s.simulation.candidates.map((c, i) => <tr key={c.id}><td>候选{i + 1}</td><td>{c.planned_qty}支</td><td>{i ? '08:30—09:00' : '08:00—08:30'}</td><td>{c.material.quantity}公斤</td><td>同一本次新意图</td></tr>)}</tbody></table></div><p>每项都使用本案机台B、模具和林舟三个完整资源；两项时段不重叠，不借其它原型的现场原件。</p></> }</section>
    <section className="surface task-source"><h2>3 · 独立审核后，一次采纳3＋2</h2><p>已有陆正对本案固定新输入、候选修订和完整3＋2选择的本地审核原件。改日期、原因、来源、候选或依赖均须新准确审查，重新准备不生成审核。</p><Hint text="本原件仅在开发制作时指定保存；本页面及准备步骤不会创建或修改它。"><details><summary>核对固定独立审核范围</summary><p>{approval.reviewer} · 2026年10月26日11:15</p><pre>{JSON.stringify(approval, null, 2)}</pre></details></Hint>
      <label><input type="checkbox" checked={ack} disabled={!read || busy || !!s.release} onChange={e => setAck(e.target.checked)} />已核本次真实候选3＋2与独立批准，提交只产生正式计划承诺</label>
      <div className="planning-toolbar"><button className="button" disabled={busy || !s.simulation || s.role !== 'executor' || !ack || !!s.release} onClick={() => run('release')}>一次正式采纳3＋2</button><button className="button secondary" disabled={busy || !s.simulation || s.role !== 'executor' || !ack || !!s.release} onClick={() => run('releaseUnknown')}>核对采纳后回执中断</button></div>
      {s.release && <><p className="task-step-state">本次已采纳5支，额度版1→2；两条消费分别3与2，使用相同before1／after2。另派1支已无额度。</p><p>实际形成2项新安排、6片未来预约、2项材料预留，共10公斤。实物余额仍100公斤、既有其他预留20公斤不变，现场尚未开始。</p><details><summary>核对本次原R及真实本地writer明细</summary><p>原R只有稳定身份与计数；新安排和消费从同次writer展示另读，不向原R添加IDs。</p><pre>{JSON.stringify(s.release, null, 2)}</pre></details></>}
    </section>
    <section className="surface task-source"><h2>4 · 读取本次实际新安排</h2><p>派工接力岗当前受权读取本案真实新安排集合。查阅不是接收正式命令，也不是开工。</p>{s.release && !s.assignmentsRead && <button className="button" disabled={s.role !== 'reader' || busy} onClick={() => run('readAssignments')}>读取本次两项新安排</button>}{s.assignmentsRead && <><div className="planning-table"><table><thead><tr><th>本次实际新安排</th><th>主量</th><th>未来预约</th><th>现场</th></tr></thead><tbody>{s.release.assignments.map((a, i) => <tr key={a.id}><td>安排{i + 1}</td><td>{a.quantity}支</td><td>{a.resources.length}片已承诺</td><td>尚未开始</td></tr>)}</tbody></table></div><p>下一步须用这两项真实assignment及其资源桥接到现场，重核当时全部资源／资格／材料／政策后逐项开始；沿本任务进入本案现场接收，另核新的当前原件。</p><a className="button" href={taskHref('recovery-execution')}>交本案现场核对与实际开始</a></>}</section>
    <details className="task-source"><summary>审阅当前来源变化、到期与撤权分支</summary><p>以下是本地审阅故障注入，保留本案原冻结／原结果；不调用实际服务，不能靠恢复按钮授新权。</p><div className="planning-toolbar"><button className="button secondary" disabled={busy || !!s.release} onClick={() => update({ current: { ...s.current, resourceVersion: '2', predicatesVersion: '2' } })}>核对当前新增占用来源</button><button className="button secondary" disabled={busy || !!s.release} onClick={() => update({ clock: '2026-10-26T04:01:00Z' })}>核对冻结到期</button><button className="button secondary" disabled={busy} onClick={() => update({ current: { ...s.current, access: false } })}>核对当前用途撤权</button></div></details>
    {s.error && <p role="alert" className="task-boundary">{s.error}</p>}
    {busy && <p role="status">正在记录本地步骤，请稍候…</p>}
    <details className="task-source"><summary>核对本次准确输入／结果步骤记录</summary><pre>{JSON.stringify(s.history, null, 2)}</pre></details>
  </section>;
}
