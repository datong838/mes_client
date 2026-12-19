// @ts-nocheck — 视觉稿移植（九十八节）
// 旅程页的页内 AI 核对（G1）：回答「这条链卡在哪、下一步找谁、还差什么」。
// 与工作台的 AiRoleReview 同一套语言：给建议 → 本岗采纳 → 回写；不替代办理、不授予执行权。
// 采纳结果落在核对台账（shared/journeyLedger.js），所以切页、刷新都还在，且能查到这一条、能撤销。
import React, {useEffect, useState} from 'react';
import {readLogin, staffLabel} from '../../lib/loginSession';
import {adoptReview, findReview, ledgerTime, readLedger, revokeReview, subscribeLedger} from './journeyLedger.ts';
import './journeyReview.css';

// 结论完全由页面配置推出，是纯函数：刷新后还原「已采纳」时重算一次，不必把四段文字存进台账。
function buildResult({chain, stuck, next, role}, edited) {
  // 有些链的下一环还是同一岗位（如人事办完仍由人事草算），不能写成「不替代他自己的判定」
  const sameRole = role && next.owner.includes(role);
  return {
    scope: `${chain}共 4 个环节，本次核对只看「${stuck.name}」这一段，取数与上面的流程条同源。`,
    stuck: `当前卡在「${stuck.state}」：${stuck.name}由「${stuck.owner}」办理，还没转入「${next.name}」。具体卡点是${stuck.blocker || '放行依据还没出'}。`,
    gap: `要往下走还差：${stuck.missing || '上一环的放行结论与本次核对记录'}。补齐后由「${next.owner}」接单，这一步不需要你代办。`,
    edge: `核对不等于放行；${sameRole ? '这份建议只说明还差什么，不代表该项已办完、也不代表单据已变更。' : `这份建议不替代${next.owner}的判定，也不代表单据已变更。`}`,
    edited: !!edited,
  };
}

function defaultPrompt({chain, stuck, next, scope}) {
  return `核对${chain}：${stuck.name}当前「${stuck.state}」${scope ? '（' + scope + '）' : ''}，下一步由「${next.name}·${next.owner}」接手。请按本岗边界核单据号、数量、时限、依据四要素，并指出还差哪一项才能往下走。`;
}

export default function JourneyReview({chain, stuck, next, role = '责任岗', scope = '', route = ''}) {
  const saved = route ? findReview(route) : null;
  const [prompt, setPrompt] = useState(() => saved?.prompt || defaultPrompt({chain, stuck, next, scope}));
  const [dirty, setDirty] = useState(() => !!saved?.edited);
  const [result, setResult] = useState(() => (saved ? buildResult({chain, stuck, next, role}, saved.edited) : null));
  const [busy, setBusy] = useState(false);
  const [adopted, setAdopted] = useState(() => (saved ? {id: saved.id, at: saved.at, by: saved.by, fresh: false, repeat: false} : null));
  const [ledger, setLedger] = useState(() => readLedger());

  useEffect(() => subscribeLedger(() => setLedger(readLedger())), []);

  const run = () => {
    setBusy(true);
    setTimeout(() => {
      setResult(buildResult({chain, stuck, next, role}, dirty));
      setBusy(false);
    }, 900);
  };

  const adopt = () => {
    if (!route) { setAdopted({id: '', at: new Date().toISOString(), by: '', fresh: true, repeat: false}); return; }
    const login = readLogin();
    const record = adoptReview({
      route, chain, step: stuck.name, state: stuck.state, scope, owner: stuck.owner,
      nextName: next.name, nextOwner: next.owner, by: login?.person ? staffLabel(login.person) : '', prompt, edited: dirty,
    });
    setAdopted({id: record.id, at: record.at, by: record.by, fresh: true, repeat: record.repeat});
  };

  const undo = () => {
    if (adopted?.id) revokeReview(adopted.id);
    setAdopted(null);
    setResult(null);
  };

  // 撤销台账里别的页的那一条（本页那条走上面的 undo，按钮文案不同）
  const revokeOther = id => { revokeReview(id); if (adopted?.id === id) { setAdopted(null); setResult(null); } };

  return <details className="jr-block" aria-label={`${chain}的 AI 核对`}>
    <summary>AI 核对 · 这条链卡在哪（{stuck.name} · {stuck.state}）{ledger.length ? <em className="jr-badge">台账 {ledger.length} 条</em> : null}</summary>
    <p className="jr-intro">核对建议由 AI 生成，采纳与办理由责任岗决定。核对不替代下一环的判定。本页只核流程条上这一张单，你名下的其他待办在「我的工作」里各自核对。</p>
    <label className="jr-prompt">核对指令
      <textarea value={prompt} rows={3} onChange={event => { setPrompt(event.target.value); setDirty(true); }} aria-label="核对指令，可修改"/>
    </label>
    {!result
      ? <button type="button" className="jr-run" disabled={busy} onClick={run}>{busy ? '核对着…' : '执行核对'}</button>
      : <>
        <div className="jr-result" aria-live="polite">
          <div><h4>范围</h4><p>{result.scope}</p></div>
          <div><h4>卡在哪</h4><p>{result.stuck}</p></div>
          <div><h4>还差什么</h4><p>{result.gap}</p></div>
          <div className="is-edge"><h4>边界</h4><p>{result.edge}</p></div>
          <p className="jr-source">{result.edited ? '按你改过的指令核对' : '按默认指令核对'} · 取数与页面流程条同源</p>
        </div>
        {!adopted
          ? <div className="jr-actions">
            <button type="button" className="jr-adopt" onClick={adopt}>采纳这条核对记录</button>
            <button type="button" className="jr-again" onClick={run}>按修改后的指令重核</button>
          </div>
          : <p className="jr-adopted" role="status">
            {!adopted.fresh ? '本页已采纳（台账留档）' : adopted.repeat ? '已更新本条核对记录' : '已采纳为本次核对记录'}
            {adopted.at ? `（${ledgerTime(adopted.at)}${adopted.by ? ' · ' + adopted.by : ''}）` : ''}
            <span className="jr-adopted-note">只记在核对台账，不改单据、不下指令。</span>
            <button type="button" className="jr-rerun" onClick={() => { setAdopted(null); run(); }}>按当前指令重新核对</button>
            <button type="button" className="jr-undo" onClick={undo}>撤销</button>
          </p>}
      </>}

    <details className="jr-ledger" aria-label="AI 核对台账">
      <summary>核对台账 · 本次留档 {ledger.length} 条{ledger.length ? '' : '（采纳后在这里可查、可撤销）'}</summary>
      <p className="jr-ledger-note">台账记的是「谁在什么时候核对了哪条链的哪一段、采纳了什么建议」。它不产生放行、不改单据；撤销只删这条留档。</p>
      {ledger.length
        ? <ul>
          {ledger.map(item => <li key={item.id} className={item.route === route ? 'is-current' : undefined}>
            <span className="jr-ledger-when">{ledgerTime(item.at)}</span>
            <span className="jr-ledger-what">
              <strong>{item.chain} · {item.step}</strong>
              <small>{item.state}{item.scope ? ` · ${item.scope}` : ''}{item.by ? ` · 采纳人 ${item.by}` : ''}{item.edited ? ' · 按改过的指令' : ''}</small>
            </span>
            {item.route === route
              ? <span className="jr-ledger-here">本页</span>
              : <a href={`#${item.route}`}>去这一页</a>}
            <button type="button" onClick={() => revokeOther(item.id)}>撤销</button>
          </li>)}
        </ul>
        : <p className="jr-ledger-empty">还没有采纳过核对记录。上面的建议采纳后会出现在这里，切到别的旅程页也看得到。</p>}
    </details>
  </details>;
}
