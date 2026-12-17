// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68 · p048）：这页原来两个候选方案全是编的 ——
// 候选 A（挤压机 EX-01 / 2026-11-27 / 100 支）、候选 B（EX-02 / 2026-11-28 / 模具 MJ-2026-031），
// 生产单还写 SC-2026-101、需求 100 支。
// 实测真况（page/schedule-reality-summary）：
//   schedule_candidate_assignment 0 / _resource 0 / _material 0
//   schedule_assignment 0 / schedule_action_assignment 0 / schedule_change 0 / schedule_closure 0
//   设备台账 102 台（但没有任何生产单被排进过时段）
// → 一个候选方案都没有。所以「选候选 / 并排对比 / 草稿预览」三块结构保留，内容空态 + 真数。
import React, {useEffect, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './scheduleCandidateCompare.css';

const fmtN = (v) => Number(v || 0).toLocaleString('zh-CN');

export default function ScheduleCandidateCompare({onBack}) {
  const [selected, setSelected] = useWorkspaceState('schedule-candidate-selected', '');
  const [preview, setPreview] = useWorkspaceState('schedule-candidate-preview', false);
  const [real, setReal] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/schedule-reality-summary', {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => { if (alive) setReal(d.summary || null); })
      .catch((e) => { if (alive) setErr(String(e.message || e)); });
    return () => { alive = false; };
  }, []);

  // 没有候选方案表数据 → 列表为空（筛选/对比控件保留，将来接真数据直接可用）
  const candidates = [];
  const current = null;

  return <main className="schedule-candidate-compare-demo">
    <header className="scc-head"><div><p>生产计划 / 方案对比</p><h1>查看排程候选方案</h1><span>切换方案，核对设备、时间、数量和待核事项。</span></div><button type="button" onClick={() => (onBack ? onBack() : (window.location.hash = '#planning-journey'))}>返回计划跟进</button></header>

    <p className="scc-note">{err
      ? `排产口径读取失败（${err}），本页不摆任何编造的候选方案与设备占用。`
      : `现有数据口径：候选方案 ${real ? fmtN(real.candidates) : '…'} 个、候选资源 ${real ? fmtN(real.candidateResources) : '…'} 条、候选物料 ${real ? fmtN(real.candidateMaterials) : '…'} 条；正式派工 ${real ? fmtN(real.assignments) : '…'} 条、动作派工 ${real ? fmtN(real.actionAssignments) : '…'} 条 —— 一次排产都没跑过。查看不会生成生产单或下达派工。`}</p>

    <section className="scc-summary">
      <div><span>候选方案</span><strong>{real ? fmtN(real.candidates) : '…'} 个</strong><small>schedule_candidate_assignment 实测</small></div>
      <div><span>正式派工</span><strong>{real ? fmtN(real.assignments) : '…'} 条</strong><small>schedule_assignment 实测</small></div>
      <div><span>设备台账</span><strong>{real ? `${fmtN(real.devices)} 台` : '…'}</strong><small>有台账，但没有一台被排进时段</small></div>
    </section>

    <div className="scc-grid">
      <section className="scc-panel">
        <h2>选择候选</h2>
        <div className="scc-options" role="group" aria-label="选择排程候选">
          {candidates.map((item) => <button type="button" key={item.id} aria-pressed={selected === item.id} onClick={() => {setSelected(item.id); setPreview(false);}}>
            <span><strong>{item.name}</strong><small>{item.device} · {item.date}</small></span><em>待核对</em>
          </button>)}
          {candidates.length === 0 && <p className="scc-hint" role="status" style={{margin: 0}}>
            没有候选方案：排产相关七张表（候选派工/资源/物料、正式派工、动作派工、变更、关闭）全是 无记录。
            要出候选方案，先要跑一次排产仿真，把方案连同设备、模具、人员、物料一起落库。
          </p>}
        </div>
        <details className="scc-compare">
          <summary>并排查看候选</summary>
          <div>
            {candidates.map((item) => <article key={item.id}><strong>{item.name}</strong><p>{item.device} · {item.date}</p><p>安排 {item.quantity}</p><small>{item.risk}</small></article>)}
            {candidates.length === 0 && <article><strong>无候选可对比</strong><p>没有方案，就没有并排对比的对象。</p><small>并排对比只是看两个方案的差异，不产生派工。</small></article>}
          </div>
        </details>
        <div className="scc-risk"><strong>待核风险</strong><p>没有候选方案，就没有「设备保养预约冲突」「模具与班组是否可用」这类待核项可列；这些判断都要基于真实排产结果。</p></div>
        <button className="scc-primary" type="button" disabled onClick={() => setPreview(true)}>预览所选草稿</button>
      </section>

      <section className="scc-panel" aria-live="polite">
        <h2>方案草稿预览</h2>
        {preview && current
          ? <><dl>
            <div><dt>候选</dt><dd>{current.name}</dd></div>
            <div><dt>设备</dt><dd>{current.device}</dd></div>
            <div><dt>日期</dt><dd>{current.date}</dd></div>
            <div><dt>数量</dt><dd>{current.quantity}</dd></div>
            <div><dt>待核风险</dt><dd>{current.risk}</dd></div>
          </dl><p className="scc-hint">此为方案草稿，候选不等于已承诺；设备实际状态与排程发布需另行确认。</p></>
          : <><p className="scc-hint">没有候选方案可预览：先跑排产，才有方案草稿。</p>
            <dl>
              <div><dt>候选方案</dt><dd>{real ? `${fmtN(real.candidates)} 个` : '…'}</dd></div>
              <div><dt>候选资源 / 物料</dt><dd>{real ? `${fmtN(real.candidateResources)} / ${fmtN(real.candidateMaterials)} 条` : '…'}</dd></div>
              <div><dt>正式派工 / 变更 / 关闭</dt><dd>{real ? `${fmtN(real.assignments)} / ${fmtN(real.changes)} / ${fmtN(real.closures)} 条` : '…'}</dd></div>
              <div><dt>要出方案先缺什么</dt><dd>排产仿真结果、候选资源占用、候选物料齐套判定</dd></div>
            </dl></>}
        <a href="#resource-load-demo">查看设备日程 →</a>
        <small>仿真不等于释放排程，候选不等于已承诺；相关页面资料独立，请重新选择设备。</small>
      </section>
    </div>
  </main>;
}
