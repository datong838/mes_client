// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const CheckCircle=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M5.2 8.2l2 2 3.8-4"/></svg>;
const Info=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 7.5v3.6M8 5.2v.1"/></svg>;
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;;
import Pager from '../../../components/visualShared/Pager';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {useDurableState} from '../../../components/visualShared/durableState';
import './openingBalance.css';

// 期初页共用骨架：批次头 + 状态机 + 行表 + 校验 + 签认。
// 四类（库存/发货产量/应收/应付）只有列与校验规则不同，见 openingConfigs.js。
const STEPS = [
  {key: 'draft', label: '草稿', note: '可改行，未校验'},
  {key: 'validated', label: '已校验', note: '规则通过，可提交签认'},
  {key: 'approved', label: '已签认', note: '只读，等待过账或结账'},
  {key: 'locked', label: '已结账锁定', note: '期间结账后不可改'},
];
const PAGE = 10;

export function OpeningPage({config}) {
  const [rows] = useState(config.rows);
  const [step, setStep] = useWorkspaceState(`${config.key}.step.v1`, 'draft');
  const [issues, setIssues] = useState([]);
  const [checked, setChecked] = useState(false);
  const [onlyBad, setOnlyBad] = useWorkspaceState(`${config.key}.onlybad.v1`, false);
  const [keyword, setKeyword] = useWorkspaceState(`${config.key}.kw.v1`, '');
  const [actor, setActor] = useWorkspaceState(`${config.key}.actor.v1`, config.defaultActor);
  const [selectedId, setSelectedId] = useWorkspaceState(`${config.key}.sel.v1`, config.rows[0]?.id);
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState('');
  const [confirm, setConfirm] = useState(false);
  // 签认参数：录入≠批准是默认规矩；「允许同一人复核」是例外开关，默认关，
  // 开了也必须写原因、且只在金额阈值以内才放行——超过阈值照样要换人。
  const [allowSame, setAllowSame] = useDurableState('opening.allow-same.v1', false);
  const [threshold, setThreshold] = useDurableState('opening.same-threshold.v1', 200000);
  const [sameReason, setSameReason] = useState('');
  // 第 6 条「期初物料库存明细」并入本页做成页签：同一批账的另一个切面，不另开路由。
  const [view, setView] = useWorkspaceState(`${config.key}.view.v1`, 'summary');
  const isDetail = !!config.detail && view === 'detail';

  const blocks = issues.filter(i => i.level !== 'warn');
  const warns = issues.filter(i => i.level === 'warn');
  const badIds = new Set(issues.map(i => i.row));
  const filtered = rows.filter(r => {
    if (onlyBad && !badIds.has(r.id)) return false;
    const kw = keyword.trim().toLowerCase();
    if (kw && !JSON.stringify(r).toLowerCase().includes(kw)) return false;
    return true;
  });
  const pages = Math.max(1, Math.ceil((config.detail && view === 'detail' ? config.detail.rows.length : filtered.length) / PAGE));
  const pageNo = Math.min(page, pages);
  const visible = isDetail
    ? config.detail.rows.slice((pageNo - 1) * PAGE, pageNo * PAGE)
    : filtered.slice((pageNo - 1) * PAGE, pageNo * PAGE);
  const cols = isDetail ? config.detail.columns : config.columns;
  const current = isDetail
    ? (config.detail.rows.find(r => r.id === selectedId) || config.detail.rows[0])
    : (rows.find(r => r.id === selectedId) || rows[0]);
  const currentIssues = isDetail ? [] : issues.filter(i => i.row === current?.id);
  const totals = config.totals(rows);
  const batchAmount = rows.reduce((sum, r) => sum + Number(r.amount ?? r.total ?? r.book ?? 0), 0);
  const dataTotal = isDetail ? config.detail.rows.length : filtered.length;

  const runCheck = () => {
    const found = config.validate(rows);
    const blockCount = found.filter(i => i.level !== 'warn').length;
    setIssues(found);
    setChecked(true);
    if (blockCount) { setStep('draft'); setToast(`校验有 ${blockCount} 条阻断问题，先改行再提交`); }
    else { setStep('validated'); setToast(found.length ? `校验通过：${found.length} 条提示不阻断，可提交签认` : '校验通过：可以提交签认'); }
  };

  const submit = () => {
    if (step === 'draft') return setToast('先校验，再提交签认');
    if (step === 'validated') {
      if (actor === config.batch.approver) {
        if (!allowSame) return setToast(`录入人（${config.batch.owner}）不能同时批准，换一个人签认；确需同人复核请在上方参数里开启并写原因`);
        if (!sameReason.trim()) return setToast('已开启同一人复核：必须填写原因，否则不许签认');
        if (batchAmount > threshold) return setToast(`本批金额 ¥${Math.round(batchAmount).toLocaleString('zh-CN')} 超过阈值 ¥${threshold.toLocaleString('zh-CN')}，即使开启同人复核也须换人签认`);
        setStep('approved');
        setToast(`已签认（同一人复核例外）：${actor}；原因「${sameReason}」已记入操作日志，阈值 ¥${threshold.toLocaleString('zh-CN')}`);
        return;
      }
      setStep('approved');
      setToast(`已签认：${actor}；该批次转只读，撤销只能整批`);
    }
  };

  const undo = () => {
    setStep('draft'); setConfirm(false); setIssues([]); setChecked(false);
    setToast('整批已撤回草稿；不删历史，重新提交另计一次');
  };

  const exportCsv = () => {
    const head = config.columns.map(c => c.label);
    const body = filtered.map(r => config.columns.map(c => r[c.key]));
    const csv = [head, ...body].map(line => line.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([`\ufeff${csv}`], {type: 'text/csv;charset=utf-8'}));
    const a = document.createElement('a'); a.href = url; a.download = `${config.title}.csv`; a.click(); URL.revokeObjectURL(url);
    setToast(`已导出 ${filtered.length} 行（当前筛选口径）`);
  };

  return <div className="op">
    <header className="op-head">
      <div>
        <p className="eyebrow">{config.eyebrow}</p>
        <h1>{config.title}</h1>
        <p className="op-sub">{config.sub}</p>
      </div>
      <div className="op-sum" role="group" aria-label="本批概况">
        {totals.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}
      </div>
    </header>

    <nav className="op-nav" aria-label="期初四类">
      {[{r: 'opening-stocktake', n: '库存期初'}, {r: 'opening-shipment', n: '发货与产量'}, {r: 'opening-receivable', n: '应收期初'}, {r: 'opening-payable', n: '应付期初'}].map(item =>
        <a key={item.r} href={`#${item.r}`} aria-current={config.route === item.r ? 'page' : undefined}>{item.n}</a>)}
      <span>四类共用「批次 + 校验 + 签认」骨架；期初只建账，不进当期发生额。</span>
    </nav>

    {config.notice && <p className="op-muted" role="note" style={{margin: '0 0 10px', padding: '8px 12px', border: '1px solid #d9b44a', borderRadius: 8, background: '#fff8e1', fontSize: 13, lineHeight: 1.6}}>{config.notice}</p>}
    <section className="op-batch" aria-label="批次与状态">
      <div className="op-batch-id">
        <span className={`op-step is-${step}`}>{STEPS.find(s => s.key === step)?.label}</span>
        <strong>{config.batch.no}</strong>
        <small>{config.batch.period} · 录入 {config.batch.owner} · 批准 {config.batch.approver}</small>
      </div>
      <ol className="op-steps">
        {STEPS.map((s, i) => {
          const now = STEPS.findIndex(x => x.key === step);
          const tone = i < now ? 'done' : i === now ? 'now' : 'todo';
          return <li key={s.key} className={`is-${tone}`}><i>{i + 1}</i><span>{s.label}<small>{s.note}</small></span></li>;
        })}
      </ol>
      <label className="op-actor">当前身份
        <select value={actor} onChange={e => setActor(e.target.value)}>
          <option>{config.defaultActor}</option>
          {config.approvers.map(a => <option key={a}>{a}</option>)}
        </select>
        <small>{actor === config.batch.approver ? '与批准人同一人：提交会被拦' : '录入与批准分离'}</small>
      </label>
    </section>

    <div className="op-layout">
      <section className="op-list">
        {config.detail && <div className="op-views" role="group" aria-label="期初库存两种视图">
          <button type="button" className="op-chip" aria-pressed={!isDetail} onClick={() => { setView('summary'); setPage(1); }}>汇总（仓库 × 批次）<strong>{rows.length}</strong></button>
          <button type="button" className="op-chip" aria-pressed={isDetail} onClick={() => { setView('detail'); setPage(1); }}>{config.detail.label}<strong>{config.detail.rows.length}</strong></button>
          <span className="op-gap" />
          <span className="op-muted">{isDetail ? '明细是同一批账按规格拆开看，合计与汇总一致；只读，改数回汇总页。' : '汇总按仓库 × 批次建账；要看规格、色质与加工编号切到明细。'}</span>
        </div>}
        <div className="op-bar">
          <label className="op-search">查行
            <input value={keyword} onChange={e => { setKeyword(e.target.value); setPage(1); }} placeholder="批次 / 客户 / 物料" />
          </label>
          <button type="button" className="op-chip" aria-pressed={onlyBad} onClick={() => { setOnlyBad(!onlyBad); setPage(1); }}>只看异常<strong>{badIds.size}</strong></button>
          <span className="op-gap" />
          <button type="button" className="button op-btn" onClick={runCheck}>校验</button>
          <button type="button" className="button primary op-btn" disabled={step === 'approved'} onClick={submit}>提交签认</button>
          {step === 'approved' && <button type="button" className="button op-btn" onClick={() => setConfirm(true)}>整批撤回</button>}
          <button type="button" className="op-link" onClick={exportCsv}>导出 CSV</button>
        </div>

        {checked && <p className={`op-check ${blocks.length ? 'is-bad' : 'is-ok'}`}>
          {blocks.length
            ? <><Warning size={15} />{blocks.length} 条阻断：{blocks.slice(0, 2).map(i => `第 ${i.row} 行 ${i.msg}`).join('；')}{blocks.length > 2 ? '…' : ''}（另有 {warns.length} 条提示）</>
            : <><CheckCircle size={15} />校验通过：{rows.length} 行{warns.length ? `，${warns.length} 条提示不阻断（零估值需备注）` : ''}；提交后仍可整批撤回</>}
        </p>}

        <div className="op-scroll">
          <table className="op-table" style={{minWidth: cols.reduce((s, c) => s + c.w * 6, 0)}}>
            <colgroup>{cols.map(c => <col key={c.key} style={{width: `${c.w}%`}} />)}</colgroup>
            <thead><tr>{cols.map(c => <th key={c.key}>{c.label}</th>)}</tr></thead>
            <tbody>{visible.length===0?<tr><td colSpan={cols.length}>当前没有期初批次记录</td></tr>:null}{visible.map(r => <tr key={r.id} className={`${r.id === current?.id ? 'is-selected' : ''}${badIds.has(r.id) ? ' is-bad' : ''}`}>
              {cols.map((c, ci) => <td key={c.key} className={c.type === 'money' || c.type === 'qty' ? 'is-num' : ''}>
                {ci === 0
                  ? <button type="button" className="op-key" onClick={() => { setSelectedId(r.id); setConfirm(false); }}>{r[c.key]}</button>
                  : c.type === 'money' ? (r[c.key] == null ? '—' : `${r.currency && r.currency !== 'CNY' && c.key !== 'total' ? r.currency : '¥'} ${Number(r[c.key]).toLocaleString('zh-CN')}`) : (r[c.key] ?? '—')}
              </td>)}
            </tr>)}</tbody>
          </table>
          {!visible.length && <p className="empty-state">当前筛选没有行，<button type="button" className="link" onClick={() => { setKeyword(''); setOnlyBad(false); }}>清除筛选</button></p>}
        </div>
        <Pager page={pageNo} pages={pages} total={dataTotal} size={PAGE} unit={isDetail ? '行明细' : config.unit} label={`${config.title}分页`} onChange={setPage} />
        {isDetail && <p className="op-muted">{config.detail.note}</p>}
      </section>

      <aside className="op-detail" aria-label="行详情与校验">
        <header className="op-detail-head"><div><small>{config.batch.no} · 第 {current?.id} 行{isDetail ? ' · 明细视图' : ''}</small><strong>{current ? (isDetail ? config.detail.main(current) : config.main(current)) : '当前没有期初记录'}</strong></div></header>
        <dl className="op-facts">
          {cols.slice(1).map(c => <div key={c.key}><dt>{c.label}</dt><dd>{c.type === 'money' ? (current?.[c.key] == null ? '—' : `${current?.currency && current.currency !== 'CNY' && c.key !== 'total' ? current.currency : '¥'} ${Number(current[c.key]).toLocaleString('zh-CN')}`) : (current?.[c.key] ?? '—')}</dd></div>)}
        </dl>

        <div className="op-block">
          <p className="op-block-head"><strong>这一行的校验</strong><small>{currentIssues.length ? `${currentIssues.length} 条` : (checked ? '无问题' : '尚未校验')}</small></p>
          {currentIssues.length
            ? <ul className="op-issue-list">{currentIssues.map((i, k) => <li key={k} className={i.level === 'warn' ? 'is-warn' : ''}><Warning size={14} />{i.level === 'warn' ? '提示：' : ''}{i.msg}</li>)}</ul>
            : <p className="op-muted">{checked ? '本行通过全部规则。' : '点上方「校验」跑一遍规则；校验不通过不能提交签认。'}</p>}
        </div>

        <div className="op-block">
          <p className="op-block-head"><strong>签认</strong><small>录入 ≠ 批准</small></p>
          <ul className="op-sign">
            <li><span>录入</span><strong>{config.batch.owner}</strong></li>
            <li><span>批准</span><strong>{config.batch.approver}</strong></li>
            <li><span>当前身份</span><strong>{actor}</strong></li>
          </ul>
          <p className="op-muted">同一人不得既录又批；换身份后提交按钮才放行。签认只表示这批数被确认，不产生库存或往来分录。</p>
          <div className="op-params">
            <label className="op-check-line">
              <input type="checkbox" checked={allowSame} onChange={e => { setAllowSame(e.target.checked); if (!e.target.checked) setSameReason(''); }} />
              允许同一人复核（默认关闭）
            </label>
            <label className="op-threshold">金额阈值 ¥
              <input value={threshold} inputMode="numeric" onChange={e => setThreshold(Number(e.target.value.replace(/[^0-9]/g, '')) || 0)} />
            </label>
            {allowSame && <label className="op-reason">开启原因（必填）
              <input value={sameReason} onChange={e => setSameReason(e.target.value)} placeholder="如：财务仅一人在岗，夜间切换" />
            </label>}
            <p className="op-muted">本批金额 ¥{Math.round(batchAmount).toLocaleString('zh-CN')}{allowSame ? (batchAmount > threshold ? ' · 已超阈值，同人复核不适用' : ' · 在阈值内，可同人复核但要留原因') : ' · 同人复核未开启'}。</p>
          </div>
        </div>

        {step === 'approved' && confirm && <div className="op-confirm" role="alertdialog" aria-label="确认整批撤回">
          <p><strong>整批撤回 {config.batch.no}？</strong><small>撤回后回到草稿，可改行重提；历史与已用编号保留，不删除任何记录。</small></p>
          <div><button type="button" className="button op-btn" onClick={() => setConfirm(false)}>取消</button><button type="button" className="button primary op-btn" onClick={undo}>确认撤回</button></div>
        </div>}

        <details className="op-fold">
          <summary>数据从哪来</summary>
          <ul>
            <li><strong>行数据</strong><span>切换日实物/账簿导入；本页不抓业务单据，避免与当期发生额重复。</span></li>
            <li><strong>校验规则</strong><span>按 526 §4.4–4.8：批次唯一、库位存在、数量为正、汇率必填、日期早于启用日。</span></li>
            <li><strong>过账去向</strong><span>签认后由期初批次统一过账到库存余额/往来单，不在本页直接写。</span></li>
          </ul>
        </details>
        <details className="op-fold">
          <summary>这页不能干什么</summary>
          <ul>
            <li><strong>不生成业务单据</strong><span>不产生出库单、发票或结算单。</span></li>
            <li><strong>不改当期发生额</strong><span>只计入期初口径；启用日之后的发生走日常单据。</span></li>
            <li><strong>结账后不可改</strong><span>期间结账后本批只读；要改只能整批撤回并重提（需重新签认）。</span></li>
          </ul>
        </details>
      </aside>
    </div>

    {toast && <div className="op-toast" role="status">{toast}<button type="button" onClick={() => setToast('')}>知道了</button></div>}
  </div>;
}
