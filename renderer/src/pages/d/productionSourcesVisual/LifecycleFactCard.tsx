// @ts-nocheck — 视觉稿移植（八十五节）
import React,{useState} from 'react';
import './executionLifecycle.css';

// 本次待登记事实：核对通过后，把对象、依据、有效窗和“登记后会变什么”一次讲清。
// 只做展示与核对结果呈现，不写业务记录。
const stamp = value => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('zh-CN', {timeZone: 'Asia/Shanghai', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false}).format(date);
};

const POLICY_KEY = {clear: 'clearRevisionId', phase: 'phaseRevisionId', finish: 'finishRevisionId', observe: 'observeRevisionId'};

export default function LifecycleFactCard({read, active, start, nextLabel, verified = false}) {
  const [scan,setScan]=useState(null);
  if (!read || read.status !== 'ready') {
    return <div className="lifecycle-plan is-blocked">
      <h3>本次待登记的现场事实</h3>
      <p className="sources-alert" role="status">{(read?.issues || ['原件未齐，暂不能核对。']).join(' ')}</p>
      <p className="lifecycle-plan-hint">按提示处理来源、权限、时点或证据后再核对；缺读不会被当作空集办理。</p>
    </div>;
  }
  const {event, policy, period, continued = [], cleared = [], acquired = [], targetHold} = read.source;
  const nameOf = id => {
    if (id === start.sourceBefore.employee.resourceId) return `${start.sourceBefore.employee.displayName} · 实际员工`;
    return start.sourceBefore.resources.find(r => r.id === id)?.name || id;
  };
  const scope = event.kind === 'phase' ? '本段执行与阶段' : targetHold ? nameOf(targetHold.resourceId) : event.resourceId ? nameOf(event.resourceId) : '本段执行';
  const effect = event.kind === 'clear'
    ? `本单活跃占用 ${active.length} 项 → ${Math.max(0, active.length - 1)} 项；${scope}变为「本单无活跃占用 · 整体认知未知」，不默认该资源空闲。下一个待办：${nextLabel || `本单剩余占用按顺序继续（还有 ${Math.max(0, active.length - 1)} 项）`}。`
    : event.kind === 'phase'
      ? `继续保留 ${continued.length} 项占用，真实清空 ${cleared.length} 项，重新取得 ${acquired.length} 项；不把旧占用与新占用叠加。`
      : event.kind === 'finish'
        ? `登记本段实际结束后进入「占用待清」；${active.length} 项占用不会自动清空，仍要逐项核清空证据。`
        : `只登记 ${scope} 的现场观察，不解除占用、不授开工资格。`;
  return <div className="lifecycle-plan is-ready">
    <h3>本次待登记的现场事实<span className={`lifecycle-plan-ok${verified ? '' : ' is-pending'}`}>{verified ? '已核对原件' : '待点上方核对'}</span></h3>
    <dl className="lifecycle-plan-facts">
      <div><dt>对象</dt><dd>{scope}</dd></div>
      <div><dt>动作</dt><dd>{event.label}</dd></div>
      <div><dt>实际发生</dt><dd>{stamp(event.occurredAt)}</dd></div>
      <div><dt>原证据</dt><dd>{event.evidence?.id || '—'}</dd></div>
      <div><dt>适用政策</dt><dd>{policy?.[POLICY_KEY[event.kind]] || '—'}</dd></div>
      <div><dt>来源有效至</dt><dd>{stamp(event.validUntil)}</dd></div>
      <div><dt>业务期间</dt><dd>{period?.version ? `2026-11 · 第 ${period.version} 版` : '—'}</dd></div>
      <div><dt>录入时刻</dt><dd>{stamp(event.recordedAt)}</dd></div>
    </dl>
    <p className="lifecycle-plan-effect"><strong>登记后会变什么</strong>{effect}</p>
    {event.kind==='clear'&&<div className="lifecycle-scan">
      <div className="lifecycle-scan-view" aria-hidden="true"><span className="lifecycle-scan-frame"><i/><i/><i/><i/></span><span className="lifecycle-scan-bars"/><small>{event.resourceId}</small></div>
      <div className="lifecycle-scan-body">
        <p className="lifecycle-scan-head">车间端核对设备对象<span>示意交互 · 未接真实扫码枪</span></p>
        <div className="lifecycle-scan-actions"><button type="button" className="button" onClick={()=>setScan({ok:true,code:event.resourceId})}>示意扫码读取本机</button><button type="button" className="button" onClick={()=>setScan({ok:false,code:'EQ-OTHER-02'})}>示意扫到别的设备</button></div>
        {scan&&<p className={scan.ok?'lifecycle-scan-ok':'lifecycle-scan-err'} role="status">{scan.ok?('已扫到 '+scan.code+' · 与本次清空对象一致'):('扫到 '+scan.code+'，不是本次对象；不能清空别的设备，请核对机台编号后重扫。')}</p>}
        <p className="lifecycle-scan-tip">扫码只用于现场确认对象，登记仍以原件与证据为准；办公室端不出现此入口。</p>
      </div>
    </div>}
    {read.source.employee?.state !== 'eligible' && <p className="lifecycle-plan-warn">原作业员工当前已离岗：本次只记录原实际结束或清空，不授予新生产资格，也不改原作业员工。</p>}
  </div>;
}
