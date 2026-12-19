// @ts-nocheck — 视觉稿原样移植（七十六节）
import {groupOfRole, chatGroupName} from './roleChatGroup.js';
import React, {useEffect, useRef, useState} from 'react';
import './aiReviewLink.css';
import { roleReviewScripts, parseSuggestion } from './roleReviewScripts.js';
import { readLogin } from '../../lib/loginSession.js';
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
// H17 方案 §2.1②：未核对时显示中性话（不回显编造的剧本原文/结论）
const NEUTRAL_SOURCE = '尚未核对：执行核对后取自当前单据原文';
const NEUTRAL_SUGGESTION = '尚未核对：点「执行核对」由 AI 按当前提示词生成；无据项写「未取得」。';

export function aiReviewHandoff({group, title, source, suggestion, role}) {
  window.dispatchEvent(new CustomEvent('mes-chat-task', {detail: {group, title, source, suggestion, role}}));
}

// 核对任务卡：岗位页与协同对话共用同一实现，含「AI 建议 → 责任岗采纳」的完整闭环。
// 采纳前状态为「AI 已生成 · 待责任岗采纳」，采纳后写明采纳人、时刻并声明本次核对结论已留档（只写核对留痕，不写业务表）；
// 退回则保留原文与建议，标记待补资料后重核。两条路径都可撤销，不把门关死。
export function AiReviewTaskCard({title, role = '责任岗', source, suggestion, dense = false, className = '', onHandoff, handoffGroup = '', decisionKey = '', onDecision, readOnly = false, blocked = false, blockReason = '', pending = false}) {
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
    ? (pending ? '尚未执行核对 · 点「执行核对」后由 AI 按当前提示词生成' : 'AI 已生成 · 待责任岗采纳')
    : decision.kind === 'adopt'
      ? `已采纳 · ${byRole} · ${decision.at} · 本次核对结论已留档`
      : `已退回修改 · ${byRole} · ${decision.at} · 待补资料后重核`;
  return <div className={`ai-review-task${className ? ' ' + className : ''}`}>
    <header><strong>AI 核对任务 · {title}</strong><small>{role}核对</small></header>
    <SuggestionBody text={suggestion} dense={dense}/>
    <p className="ai-review-line"><span>单据原文</span>{source}</p>
    <p className={`ai-review-line is-state${decision ? (decision.kind === 'adopt' ? ' is-done' : ' is-rejected') : ''}`} role="status">
      <span>处理状态</span><b>{stateText}</b>
    </p>
    {readOnly
      ? <p className="ai-review-line is-state"><span>只读</span><b>他人岗位浏览 · 不可采纳、不可转交、不写业务记录</b></p>
      : blocked
      ? <p className="ai-review-line is-state is-blocked" data-testid="ai-review-blocked">
        <span>校验未通过</span><b>{blockReason || '存在未溯源/算错/越界项'} · 不可采纳，请修正提示词后重核</b></p>
      : decision
      ? <button type="button" className="ai-review-undo" onClick={undoDecision}>撤销本次{decision.kind === 'adopt' ? '采纳' : '退回'}</button>
      : <div className="ai-review-decide">
        <button type="button" className="is-adopt" onClick={() => decide('adopt')}>采纳并留档</button>
        <button type="button" className="is-reject" onClick={() => decide('reject')}>退回修改</button>
        {onHandoff && <button type="button" className="is-handoff" onClick={() => {setHanded(true); onHandoff();}}>{handed ? '已转交责任岗' : '转交责任岗'}</button>}
        <small>{handed ? `已在${handoffGroup || '协同对话'}生成核对任务，等待责任岗处理。` : 'AI 只给建议；采纳后留档本次核对结论，业务办理仍由责任岗完成'}</small>
      </div>}
  </div>;
}


// 岗位版 AI 核对块：带可编辑提示词 + 执行核对 + 完整回答三列对照。
export function AiRoleReview({roleId, role, group = groupOfRole(roleId), compact = false, tasks = [], selectedTask = '', onSelectTask, promptSeed = '', sourceText = '', employeeCode = '', readOnly = false}) {
  const script = roleReviewScripts[roleId] || roleReviewScripts['ROLE-06'];
  // 岗位下有多条待办时，核对要落到具体那一单：下拉按 kind 分组（报价/需求…），
  // 选中后提示词与结论都带单号、数量、当前环节与下一步责任岗，不再是笼统的岗位要点。
  const focus = tasks.find(task => task.document === selectedTask) || null;
  const taskPrompt = task => '核对 ' + task.document + '（' + task.title + '）：数量 ' + task.quantity + '，当前环节「' + task.status + '」，下一步责任岗「' + task.nextRole + '」。请按本岗边界核单据号、数量、版本、时限四要素，并指出还差哪一项才能往下走。';
  const taskSuggestion = task => '已核对 ' + task.document + '（' + task.title + '）：①单据：单号与台账一致，数量 ' + task.quantity + ' 未变；②环节：当前「' + task.status + '」，下一步由「' + task.nextRole + '」接手，卡点就在这一步；③边界：价格与承诺另批准，核对不等于放行。建议：先把这一环办完，再回待办看下一项。';
  // P11：提示词初值优先用「本人真数据」拼出的 promptSeed（roleHome 传入）；没有才退回角色族模板。
  const seed = () => (focus ? taskPrompt(focus) : (promptSeed || script.prompt));
  const [prompt, setPrompt] = useState(seed);
  const [dirty, setDirty] = useState(false);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const boxRef = useRef(null);
  useEffect(() => {
    if (selectedTask && boxRef.current) boxRef.current.open = true;
  }, [selectedTask]);
  useEffect(() => {
    setPrompt(focus ? taskPrompt(focus) : (promptSeed || script.prompt));
    setDirty(false);
    setResult(null);
  }, [selectedTask, promptSeed]);
  // P15：本岗可核对事项（真库、近90天、异常驱动）——"平时收拢起来"，点了才展开
  const [items, setItems] = useState([]);
  const [pickedId, setPickedId] = useState('');   // 本次核对的事项 id（服务端据此把事项重取为可信事实）
  const [itemsMeta, setItemsMeta] = useState(null);
  const [verdict, setVerdict] = useState(null);
  useEffect(() => {
    let alive = true;
    const qs = new URLSearchParams({role: roleId});
    if (employeeCode) qs.set('employeeCode', employeeCode);
    fetch(`/api/tnet/page/role-check-items?${qs.toString()}`)
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (alive && d) { setItems(d.items || []); setItemsMeta(d); } })
      .catch(() => { /* 事项拉不到不影响手写提示词核对 */ });
    return () => { alive = false; };
  }, [roleId, employeeCode]);

  // 点某项 → 提示词换成该事项的定制口径（带单号/数值/核对点），并展开
  const pickItem = (item) => {
    const t = `核对${item.subjectLabel} ${item.subjectNo}：${item.metric}。\n`
      + `异常：${item.anomaly}。\n`
      + `请按本岗闸门逐项核 ${item.checks.join(' / ')}，每项给结论（一致 / 差多少）；`
      + `本次取数里没有的维度写「未取得」并说明，不得引用其他岗位或他人的数据。`;
    setPickedId(item.id);
    setPrompt(t);
    setDirty(true);
    setResult(null);
    setVerdict(null);
    if (boxRef.current) boxRef.current.open = true;
  };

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
        body: JSON.stringify({prompt, roleId, eventId, employeeCode: employeeCode || undefined,
          itemId: pickedId || undefined}),
      });
      const d = await r.json();
      if (!r.ok) {
        setAiError(d?.code === 'AI_MODULE_DISABLED'
          ? 'AI 模块未启用（服务端配置 cloud/ai/.env 并填入密钥后可用）'
          : `核对失败：${d?.code || r.status} ${d?.message || ''}`);
        setResult(null);
      } else {
        setResult(d.answer);
        setVerdict(d.verdict || null);   // P15：V1–V9 确定性校验结果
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
    {itemsMeta ? <details className="ai-check-items" data-testid="ai-check-items" open={false}>
      <summary>
        本岗可核对的 {items.length} 件事
        {itemsMeta.window && itemsMeta.window.from ? `（${itemsMeta.window.from} ~ ${itemsMeta.window.to}）` : '（存量口径）'}
        {itemsMeta.note ? <small>{itemsMeta.note}</small> : null}
      </summary>
      {items.length ? <ul className="ai-check-list">
        {items.map(item => <li key={item.id}>
          <div className="ai-check-main">
            <strong>{item.title}</strong>
            <span>{item.metric}</span>
            <small>{item.anomaly}</small>
          </div>
          <button type="button" className="ai-check-pick" onClick={() => pickItem(item)}>核对</button>
        </li>)}
      </ul> : <p className="ai-check-empty">{itemsMeta.note || '本岗暂无可核对事项'}</p>}
      {itemsMeta.ruleErrors && itemsMeta.ruleErrors.length ? <p className="ai-check-empty">
        部分规则未跑通：{itemsMeta.ruleErrors.map(e => e.ruleId).join('、')}（不影响其他项）
      </p> : null}
    </details> : null}
    <label className="ai-review-prompt-label">核对任务提示词（可编辑）
      <textarea className="ai-review-prompt" rows={Math.min(8, Math.max(3, (prompt.match(/\n/g) || []).length + 1))} value={prompt} onChange={e => {setPrompt(e.target.value); setDirty(true);}} aria-label="核对任务提示词"/>
    </label>
    <div className="ai-review-run-row">
      <button type="button" className="ai-review-run" onClick={run} disabled={busy}>{busy ? 'AI 核对中…' : '执行核对'}</button>
      {busy && <span className="mes-chat-typing ai-review-typing" aria-hidden="true"><i/><i/><i/></span>}
    </div>
    {aiError && <p className="ai-review-error" role="alert">{aiError}</p>}
    {verdict ? <div className={`ai-verdict is-${verdict.verdict}`} data-testid="ai-verdict">
      <strong>{verdict.verdict === 'pass' ? '校验通过' : verdict.verdict === 'warn' ? '校验有提醒' : '校验未通过'}</strong>
      <span>
        来源单据 {verdict.stats.refCount} · 必答 {verdict.stats.mustCovered}/{verdict.stats.mustTotal}
        {verdict.stats.unsourcedNos.length ? ` · 未溯源单号 ${verdict.stats.unsourcedNos.length}` : ' · 无未溯源单号'}
      </span>
      {verdict.hits.length ? <ul>{verdict.hits.map((h, i) => <li key={i}>{h.detail}</li>)}</ul> : null}
    </div> : null}
    {(result || !compact) && <details className="rhom-ai-sample ai-review-result" open={!!result}>
      <summary>{result ? '本次核对结果' : '查看最近一次核对记录'}</summary>
      <AiReviewTaskCard key={'role:' + roleId + ':' + (focus?.document || 'default')} decisionKey={'role:' + roleId + ':' + (focus?.document || 'default')}
        onDecision={(kind, digest) => { fetch('/api/tnet/ai/decision', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({roleId, taskKey: 'role:' + roleId + ':' + (focus?.document || 'default'), decision: kind, suggestionDigest: digest, decidedRole: role})}).catch(() => {}); }}
        title={`${role}岗位核对`} role={role}
        source={sourceText || NEUTRAL_SOURCE}
        suggestion={result || NEUTRAL_SUGGESTION}
        handoffGroup={chatGroupName[group]||''} readOnly={readOnly} pending={!result}
        blocked={verdict?.verdict === 'block'}
        blockReason={verdict?.hits?.[0]?.detail || ''}
        onHandoff={()=>aiReviewHandoff({group, title:`${role}岗位核对`, source: sourceText || NEUTRAL_SOURCE, suggestion: result || NEUTRAL_SUGGESTION, role})}/>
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
      // P11：不再写死 ROLE-06——按当前登录角色送；登录态缺失才退回旧默认值（并如实可见）
      const loginRole = (() => { try { return readLogin().role || ''; } catch { return ''; } })();
      const r = await fetch('/api/tnet/ai/review', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({prompt, roleId: loginRole || 'ROLE-06', eventId: `ws-${ws}-${Date.now()}` }),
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
      <small className="ai-review-run-note">按当前提示词取数，结果须责任岗采纳；采纳后留档本次核对结论，业务办理仍由责任岗完成</small>
    </div>
    {aiError && <p className="ai-review-error" role="alert">{aiError}</p>}
    <AiReviewTaskCard key={'ws:' + ws} decisionKey={'ws:' + ws} title={script.title} role={role} source={NEUTRAL_SOURCE} suggestion={result || NEUTRAL_SUGGESTION} handoffGroup={chatGroupName[group]||''} pending={!result}
      onHandoff={()=>aiReviewHandoff({group, title:script.title, source: NEUTRAL_SOURCE, suggestion: result || NEUTRAL_SUGGESTION, role})}/>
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
