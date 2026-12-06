// @ts-nocheck — 视觉稿移植（八十九节）
import React, {useEffect, useState} from 'react';
import './reconciliation-end-purpose.css';
import {reconciliationDisplayPolicy} from './reconciliationDisplayPolicy.mjs';

const effects = {none:'已发生，实样保留',consumed:'已消耗',damaged:'已损坏',unknown:'物理效果待核',not_started:'确证未开始'};
const stages = {
  original:['核对原首报','事实报告岗补逐件原件'],
  evidence:['原件已登记','编制岗建立复核稿'],
  draft:['复核稿已建立','独立校验岗校验当前稿'],
  validated:['当前稿已校验','编制岗提交复核'],
  submitted:['已提交复核','独立批准岗核准当前稿'],
  approved:['独立复核已通过','编制岗登记本次批准范围'],
  bound:['本次批准范围已登记','记录岗核当前条件并记录'],
  pending:['原结果待核','按本次原请求号查询结果'],
  recorded:['本次原事实已记录','按原职责接续原值、结果采纳和放行'],
};

function Actions({view, canRead, busy, onReadOriginal, onQueryOriginal, onReturnDesktop}) {
  const first = view.history?.find(item => item.kind === 'outcome');
  const result = view.history?.findLast(item => item.kind === 'reconcile');
  return <div className="qreconcile-end-actions">
    {canRead && first && <button type="button" disabled={busy || !onReadOriginal} onClick={() => onReadOriginal(first.key)}>核原逐件首报</button>}
    {canRead && result && <button type="button" disabled={busy || !onReadOriginal} onClick={() => onReadOriginal(result.key)}>读已确认的归约记录</button>}
    {canRead && view.pending && <button type="button" disabled={busy || !onQueryOriginal} onClick={() => onQueryOriginal(view.pending.key)}>只查本次原结果</button>}
    <button type="button" disabled={busy || !onReturnDesktop} onClick={() => onReturnDesktop()}>返回专业桌面核当前条件</button>
  </div>;
}

function Piece({piece}) {
  if (!piece) return <p>当前用途未取得这件实样的观察资料。</p>;
  return <article className="qreconcile-end-piece">
    <h5>{piece.sampleCode}</h5>
    <dl>
      <dt>原物理事实</dt><dd>{effects[piece.physicalEffect] ?? '当前未提供'}</dd>
      <dt>检测身份</dt><dd>{({confirmed:'已确认',not_started:'确证未开始',unknown:'待独立补证'})[piece.operatorIdentityState] ?? '当前未提供'}</dd>
      <dt>本件已确认实际次数</dt><dd>{piece.completedPhysicalAttempts ?? '当前未提供'}</dd>
      <dt>保管</dt><dd>{({in_storage:'在库',in_operation:'操作现场',unknown:'待核'})[piece.custodyStatus] ?? '当前未提供'}</dd>
    </dl>
    <p>{piece.needsEvidence === true ? '这件仍需补独立原件。登记完成前保留原事实，不重复测量。' : piece.needsEvidence === false ? '保留这件已确认的原事实；补其他成员不改写本件。' : '本端尚未取得完整逐件状态。'}</p>
  </article>;
}

/** Presentation only. All callbacks use the existing private controller and
 * re-read its actual permissions. Props never confer owner or write authority.
 * This candidate does not turn a read-only LOCAL profile into mobile issuance.
 */
export default function ReconciliationEndPurpose({view, busy = false, onReadOriginal, onQueryOriginal, onReturnDesktop}) {
  const [selectedPiece, setSelectedPiece] = useState(null);
  // These flags are current reader observations, never client credentials.
  // Absent flags deny presentation. Summary/locator purposes need separate
  // explicit observations; denial of full fields does not grant metadata.
  const display = reconciliationDisplayPolicy(view);
  const canRead = display.full;
  const canReadSummary = display.summary;
  const canReadLocator = display.locator;
  const pieces = canRead ? view.pieces ?? [] : [];
  useEffect(() => {
    if (!canRead || !pieces.some(piece => piece.attemptPieceId === selectedPiece)) {
      setSelectedPiece(canRead ? pieces[0]?.attemptPieceId ?? null : null);
    }
  }, [canRead, pieces, selectedPiece]);
  if (!['web','touch','mobile','management','deviceSync'].includes(view.end)) return null;

  const current = stages[view.stage] ?? ['核当前任务','先完成原尝试与原首报'];
  const sharedActions = {view, canRead, busy:busy || view.busy === true, onReadOriginal, onQueryOriginal, onReturnDesktop};
  const pending = canReadLocator && view.pending ? <aside className="qreconcile-end-pending">
    <h5>本次原结果待核</h5>
    <p>仍以已确认原头为准。暂未查到不表示失败，不另开一次测量。</p>
    <details><summary>保留的原操作定位</summary><code>{view.pending.key}</code></details>
  </aside> : null;

  if (view.end === 'management' || view.end === 'deviceSync') {
    const summary = canReadSummary ? view.summary : null;
    const available = summary && summary.collectionStatus && summary.collectionStatus !== 'unavailable';
    return <section className="qreconcile-end" aria-label={view.end === 'management' ? '归约管理摘要' : '归约设备观察'}>
      <h4>{view.end === 'management' ? '原事实确认 · 管理观察' : '原执行 · 设备与同步观察'}</h4>
      <p>{view.end === 'management' ? '此处只呈现当前获准的任务摘要，不用实样尝试次数推算库存或放行量。' : '沿原操作观察回执；这个入口不会发起新的测量或设备指令。'}</p>
      {available ? <dl className="qreconcile-end-summary">
        <dt>原结果</dt><dd>{summary.pending === true ? '待核' : summary.pending === false ? '当前无待核原结果' : '当前用途未提供'}</dd>
        <dt>已确认原记录</dt><dd>{summary.originalCount ?? '当前用途未提供'}</dd>
      </dl> : <p>当前用途未取得可展示的摘要。完整原件和逐件资料保持遮蔽。</p>}
      {pending}
      <Actions {...sharedActions} canRead={false}/>
    </section>;
  }

  return <section className={`qreconcile-end qreconcile-end-${view.end}`} aria-label="原事实确认端内任务">
    <header><h4>{({web:'复核接力',mobile:'检验观察核对',touch:'工位逐件核对'})[view.end] ?? '原事实核对'}</h4>
      <p>本端当前提供核对与原结果查询。登记和复核办理尚未在本地策略中开放，原任务保留。</p></header>
    {canRead && <dl className="qreconcile-end-summary"><dt>当前位置</dt><dd>{current[0]}</dd><dt>下一责任</dt><dd>{current[1]}</dd></dl>}
    {pending}
    {!canRead ? <p>当前读取资格不足，逐件资料与原件入口已遮蔽。</p> : view.end === 'touch' ? <>
      <nav className="qreconcile-end-piece-nav" aria-label="选择当前核对的实样">
        {pieces.map(piece => <button type="button" key={piece.attemptPieceId} aria-pressed={selectedPiece === piece.attemptPieceId} onClick={() => setSelectedPiece(piece.attemptPieceId)}>{piece.sampleCode ?? '当前未提供实样标识'}{piece.needsEvidence ? ' · 待补证' : ''}</button>)}
      </nav>
      <Piece piece={pieces.find(piece => piece.attemptPieceId === selectedPiece)}/>
      <p>切换实样只改变当前核对位置，不登记新事实，也不增加实际次数。</p>
    </> : view.end === 'mobile' ? <div className="qreconcile-end-cards">
      {pieces.map(piece => <Piece key={piece.attemptPieceId} piece={piece}/>)}
    </div> : <>
      <ol className="qreconcile-end-route"><li>核同一原尝试和全部成员</li><li>逐件独立原件与完整报告</li><li>编制、独立校验与批准</li><li>记录岗核当前条件</li><li>回读原结果并接续后继职责</li></ol>
      <p>当前位置和下一责任来自当前任务步骤；路线中的后续步骤没有因此完成。</p>
      <div className="qreconcile-end-cards">{pieces.filter(piece => piece.needsEvidence).map(piece => <Piece key={piece.attemptPieceId} piece={piece}/>)}</div>
    </>}
    <Actions {...sharedActions}/>
    <p>切换读取用途后，重新办理仍需核当前条件。旧稿和历史记录不自动成为新的办理资格。</p>
  </section>;
}
