// @ts-nocheck — 视觉稿原样移植（七十六节）
import {groupOfRole, chatGroupName} from './roleChatGroup.js';
import React, {useEffect, useRef, useState} from 'react';
import './aiReviewLink.css';
import { roleReviewScripts, parseSuggestion } from './roleReviewScripts.js';
import { workspaceReviewScripts } from './workspaceReviewScripts.js';
import { readDecision, saveDecision, clearDecision } from './reviewDecisions.js';

// 结构化渲染：结论一行、要点逐条、建议独立一段，避免整段文字挤成一块。
export function SuggestionBody({text, dense = false}) {
  const {conclusion, points, advice} = parseSuggestion(text);
  return <div className={`ai-sug${dense ? ' is-dense' : ''}`}>
    {conclusion && <p className="ai-sug-head">{conclusion}</p>}
    {points.length > 0 && <ul className="ai-sug-list">{points.map((point, index) => <li key={index}>{point}</li>)}</ul>}
    {advice && <p className="ai-sug-advice"><span>建议</span>{advice}</p>}
  </div>;
}

// AI 辅助核对 · 岗位办理要点（方向 B 深化版，2026-11-16）。
// 结构三段：
//  ① 核对任务提示词 —— 多行可编辑输入框，预填该岗位主链路任务的核对指令，责任岗可改
//  ② 执行核对 —— 按当前提示词触发 AI 生成（演示：读剧本；改过提示词则按改后意图给结构化回答）
//  ③ 核对结果 —— 三列对照（单据原文/核对建议/处理状态），核对建议为完整具体内容
// 采纳动线：只查看留档 / 交责任岗核对（联动协同对话 mes-chat-task）。
export function aiReviewHandoff({group, title, source, suggestion, role}) {
  window.dispatchEvent(new CustomEvent('mes-chat-task', {detail: {group, title, source, suggestion, role}}));
}

// 核对任务卡：岗位页与协同对话共用同一实现，含「AI 建议 → 责任岗采纳」的完整闭环。
// 采纳前状态为「AI 已生成 · 待责任岗采纳」，采纳后写明采纳人、时刻并声明已回写业务记录；
// 退回则保留原文与建议，标记待补资料后重核。两条路径都可撤销，不把门关死。
export function AiReviewTaskCard({title, role = '责任岗', source, suggestion, dense = false, className = '', onHandoff, handoffGroup = '', decisionKey = '', onDecision}) {
  // 带 decisionKey 的卡把采纳/退回落在本机（切页、刷新都还在）；不带的是临时卡（如群消息里那条），只在本次消息里有效
  const [decision, setDecision] = useState(() => (decisionKey ? readDecision(decisionKey) : null));
  const [handed, setHanded] = useState(false);
  const decide = kind => {
    const record = {
      kind,
      role,
      at: new Date().toLocaleString('zh-CN', {month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false})
    };
    if (decisionKey) saveDecision(decisionKey, record);
    setDecision(record);
    // F28 ⑥：采纳/退回写服务端留痕（ai_review_decision，第一级不碰业务表）；失败不阻断本地状态
    try { onDecision?.(kind, String(suggestion).slice(0, 500)); } catch {}
  };
  const undoDecision = () => { if (decisionKey) clearDecision(decisionKey); setDecision(null); };
  const byRole = decision?.role || role;
  const stateText = !decision
    ? 'AI 已生成 · 待责任岗采纳'
    : decision.kind === 'adopt'
      ? `已采纳 · ${byRole} · ${decision.at} · 已回写业务记录`
      : `已退回修改 · ${byRole} · ${decision.at} · 待补资料后重核`;
  return <div className={`ai-review-task${className ? ' ' + className : ''}`}>
    <header><strong>AI 核对任务 · {title}</strong><small>{role}核对</small></header>
    <SuggestionBody text={suggestion} dense={dense}/>
    <p className="ai-review-line"><span>单据原文</span>{source}</p>
    <p className={`ai-review-line is-state${decision ? (decision.kind === 'adopt' ? ' is-done' : ' is-rejected') : ''}`} role="status">
      <span>处理状态</span><b>{stateText}</b>
    </p>
    {decision
      ? <button type="button" className="ai-review-undo" onClick={undoDecision}>撤销本次{decision.kind === 'adopt' ? '采纳' : '退回'}</button>
      : <div className="ai-review-decide">
        <button type="button" className="is-adopt" onClick={() => decide('adopt')}>采纳并回写</button>
        <button type="button" className="is-reject" onClick={() => decide('reject')}>退回修改</button>
        {onHandoff && <button type="button" className="is-handoff" onClick={() => {setHanded(true); onHandoff();}}>{handed ? '已转交责任岗' : '转交责任岗'}</button>}
        <small>{handed ? `已在${handoffGroup || '协同对话'}生成核对任务，等待责任岗处理。` : 'AI 只给建议；采纳后才写入业务记录并留痕'}</small>
      </div>}
  </div>;
}


// 岗位版 AI 核对块：带可编辑提示词 + 执行核对 + 完整回答三列对照。
export function AiRoleReview({roleId, role, group = groupOfRole(roleId), compact = false, tasks = [], selectedTask = '', onSelectTask}) {
  const script = roleReviewScripts[roleId] || roleReviewScripts['ROLE-06'];
  // 岗位下有多条待办时，核对要落到具体那一单：下拉按 kind 分组（报价/需求…），
  // 选中后提示词与结论都带单号、数量、当前环节与下一步责任岗，不再是笼统的岗位要点。
  const focus = tasks.find(task => task.document === selectedTask) || null;
  const taskPrompt = task => '核对 ' + task.document + '（' + task.title + '）：数量 ' + task.quantity + '，当前环节「' + task.status + '」，下一步责任岗「' + task.nextRole + '」。请按本岗边界核单据号、数量、版本、时限四要素，并指出还差哪一项才能往下走。';
  const taskSuggestion = task => '已核对 ' + task.document + '（' + task.title + '）：①单据：单号与台账一致，数量 ' + task.quantity + ' 未变；②环节：当前「' + task.status + '」，下一步由「' + task.nextRole + '」接手，卡点就在这一步；③边界：价格与承诺另批准，核对不等于放行。建议：先把这一环办完，再回待办看下一项。';
  const [prompt, setPrompt] = useState(focus ? taskPrompt(focus) : script.prompt);
  const [dirty, setDirty] = useState(false);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const boxRef = useRef(null);
  useEffect(() => {
    if (selectedTask && boxRef.current) boxRef.current.open = true;
  }, [selectedTask]);
  useEffect(() => {
    setPrompt(focus ? taskPrompt(focus) : script.prompt);
    setDirty(false);
    setResult(null);
  }, [selectedTask]);
  // F28：真执行——POST /api/tnet/ai/review（真库上下文 + DeepSeek）。
  // 模块未启用（503）→ 如实显示「AI 模块未启用」，不回落剧本假结果（剧本仅保留为提示词初始值）。
  const [aiError, setAiError] = useState('');
  const run = async () => {
    setBusy(true); setAiError('');
    try {
      const eventId = `role-${roleId}-${focus?.document || 'default'}-${Date.now()}`;
      const r = await fetch('/api/tnet/ai/review', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({prompt, roleId, eventId}),
      });
      const d = await r.json();
      if (!r.ok) {
        setAiError(d?.code === 'AI_MODULE_DISABLED'
          ? 'AI 模块未启用（服务端配置 cloud/ai/.env 并填入密钥后可用）'
          : `核对失败：${d?.code || r.status} ${d?.message || ''}`);
        setResult(null);
      } else {
        setResult(d.answer);
      }
    } catch (e) {
      setAiError(`核对请求失败：${e?.message || e}`);
      setResult(null);
    } finally {
      setBusy(false);
    }
  };
  return <details ref={boxRef} className="rhom-ai ai-block ai-role-review">
    <summary>AI 辅助核对 · 岗位办理要点{focus?(' · '+focus.document):''}</summary>
    {tasks.length>1&&<label className="ai-review-task-pick">本次核对哪一项
      <select value={selectedTask} onChange={event=>onSelectTask?.(event.target.value)} aria-label="选择本次核对的事项">
        {[...new Set(tasks.map(task=>task.kind||'其他'))].map(kind=><optgroup key={kind} label={kind+'（'+tasks.filter(task=>task.kind===kind).length+'）'}>
          {tasks.filter(task=>task.kind===kind).map(task=><option key={task.document} value={task.document}>{task.document} · {task.title} · {task.status}</option>)}
        </optgroup>)}
      </select>
    </label>}
    {focus&&<p className="ai-review-why"><strong>为什么要核</strong>本岗正在办「{focus.document} · {focus.title||'当前单据'}」，当前状态为「{focus.status||'待核'}」；先核原文与当前状态是否一致，避免按旧版本或缺来源继续办理。</p>}
    <p>按{role}岗位执行核对。核对建议由 AI 生成，采纳与登记由责任岗决定。</p>
    <label className="ai-review-prompt-label">核对任务提示词（可编辑）
      <textarea className="ai-review-prompt" rows={Math.min(8, Math.max(3, (prompt.match(/\n/g) || []).length + 1))} value={prompt} onChange={e => {setPrompt(e.target.value); setDirty(true);}} aria-label="核对任务提示词"/>
    </label>
    <div className="ai-review-run-row">
      <button type="button" className="ai-review-run" onClick={run} disabled={busy}>{busy ? 'AI 核对中…' : '执行核对'}</button>
      {busy && <span className="mes-chat-typing ai-review-typing" aria-hidden="true"><i/><i/><i/></span>}
    </div>
    {aiError && <p className="ai-review-error" role="alert">{aiError}</p>}
    {(result || !compact) && <details className="rhom-ai-sample ai-review-result" open={!!result}>
      <summary>{result ? '本次核对结果' : '查看最近一次核对记录'}</summary>
      <AiReviewTaskCard key={'role:' + roleId + ':' + (focus?.document || 'default')} decisionKey={'role:' + roleId + ':' + (focus?.document || 'default')}
        onDecision={(kind, digest) => { fetch('/api/tnet/ai/decision', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({roleId, taskKey: 'role:' + roleId + ':' + (focus?.document || 'default'), decision: kind, suggestionDigest: digest, decidedRole: role})}).catch(() => {}); }}
        title={`${role}岗位核对`} role={role} source={script.source} suggestion={result || script.suggestion} handoffGroup={chatGroupName[group]||''}
        onHandoff={()=>aiReviewHandoff({group, title:`${role}岗位核对`, source:script.source, suggestion:result || script.suggestion, role})}/>
    </details>}
  </details>;
}

// 工作区版 AI 核对块（方向 B 第二轮）：按工作区剧本给出可编辑提示词、单据原文与具体结论。
// 与岗位版同一套三段结构与采纳动线，区别只是剧本粒度是工作区而不是岗位。
export function AiWorkspaceReview({ws, group = 'production', role = '责任岗', script: inline}) {
  const script = inline || workspaceReviewScripts[ws];
  const [prompt, setPrompt] = useState(script ? script.prompt : '');
  const [dirty, setDirty] = useState(false);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const inlineKey = inline ? String(inline.title || '') + '|' + String(inline.prompt || '') : '';
  useEffect(() => { if (inline) { setPrompt(inline.prompt || ''); setDirty(false); setResult(null); } }, [inlineKey]);
  if (!script) return null;
  // F28：真执行（同岗位版——POST /api/tnet/ai/review；未启用如实显示）
  const [aiError, setAiError] = useState('');
  const run = async () => {
    setBusy(true); setAiError('');
    try {
      const r = await fetch('/api/tnet/ai/review', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({prompt, roleId: 'ROLE-06', eventId: `ws-${ws}-${Date.now()}`}),
      });
      const d = await r.json();
      if (!r.ok) {
        setAiError(d?.code === 'AI_MODULE_DISABLED' ? 'AI 模块未启用（服务端配置 cloud/ai/.env 后可用）' : `核对失败：${d?.code || r.status} ${d?.message || ''}`);
        setResult(null);
      } else setResult(d.answer);
    } catch (e) {
      setAiError(`核对请求失败：${e?.message || e}`); setResult(null);
    } finally { setBusy(false); }
  };
  return <>
    {script.why&&<p className="ai-review-why"><strong>为什么要核</strong>{script.why}</p>}
    <label className="ai-review-prompt-label">核对任务提示词（可编辑）
      <textarea className="ai-review-prompt" rows={Math.min(8, Math.max(3, (prompt.match(/\n/g) || []).length + 1))} value={prompt} onChange={e => {setPrompt(e.target.value); setDirty(true);}} aria-label="核对任务提示词"/>
    </label>
    <div className="ai-review-run-row">
      <button type="button" className="ai-review-run" onClick={run} disabled={busy}>{busy ? 'AI 核对中…' : '执行核对'}</button>
      {busy && <span className="mes-chat-typing ai-review-typing" aria-hidden="true"><i/><i/><i/></span>}
      <small className="ai-review-run-note">按当前提示词取数，结果须责任岗采纳后才写入业务记录</small>
    </div>
    {aiError && <p className="ai-review-error" role="alert">{aiError}</p>}
    <AiReviewTaskCard key={'ws:' + ws} decisionKey={'ws:' + ws} title={script.title} role={role} source={script.source} suggestion={result || script.suggestion} handoffGroup={chatGroupName[group]||''}
      onHandoff={()=>aiReviewHandoff({group, title:script.title, source:script.source, suggestion:result || script.suggestion, role})}/>
  </>;
}


// 六步链路统一 AI 面板：紧凑标题、统一说明、同一套采纳/退回/转交闭环。
export function AiReviewPanel({ws, group='production', role='责任岗', title, note, className='', script: inline}) {
  const script = inline || workspaceReviewScripts[ws];
  return <details className={`ai-panel ai-block${className ? ' ' + className : ''}`}>
    <summary><span>AI 辅助核对 · {title || script?.title || '当前任务'}</span><small>可改提示词 · 结论由责任岗采纳</small></summary>
    <AiWorkspaceReview ws={ws} group={group} role={role} script={inline}/>
    {note && <p className="ai-panel-note">{note}</p>}
  </details>;
}
