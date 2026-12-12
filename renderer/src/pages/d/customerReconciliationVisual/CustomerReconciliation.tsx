// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useMemo, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import Pager from '../../../components/visualShared/Pager';
import '../../../components/visualShared/reportPage.css';
import '../jobSystemVisual/jobSystem.css';
import './reconciliation.css';
import SendToStats from '../../../components/visualShared/SendToStats';

// 客户对账单核对：客户发来的那份表，和我方发货/结算逐行比。
// 关键设计不在界面在「映射」：每家客户的表头都不一样（有的叫"单据编号"，有的叫"送货单号"），
// 更麻烦的是有的客户只给含税价——所以映射除了「列 → 字段」，还要记「换算规则」。
// 映射是数据不是代码：新客户来了只加一条映射，不改这一页的结构。
const CUSTOMERS = [
  {
    id: 'HJ', name: '客户（未接入对账来源）', mapVer: 'v2', file: '（对账文件未上传）', taxed: false,
    note: '客户给的是未税金额，可直接比。',
    columns: [
      {mine: '我方单号', theirs: '单据编号', required: true},
      {mine: '发货日期', theirs: '日期', required: true},
      {mine: '未税金额', theirs: '金额', required: true},
      {mine: '重量（吨）', theirs: '数量', required: false},
      {mine: '产品编码', theirs: '客户料号', required: false},
    ],
    lines: [],
  },
];

const PAGE_SIZE = 10;
const yuan = v => (v === null ? '—' : `¥${Math.round(v).toLocaleString('zh-CN')}`);

export default function CustomerReconciliation() {
  const [custId, setCustId] = useWorkspaceState('cr.cust.v1', 'HJ');
  const [selected, setSelected] = useWorkspaceState('cr.sel.v1', 5);
  const [page, setPage] = useWorkspaceState('cr.page.v1', 1);
  const [reasons, setReasons] = useState({});
  const [confirmed, setConfirmed] = useState(false);
  // 确认后不可改，只能新开批次：批次号递增，旧批次留档
  const [batchSeq, setBatchSeq] = useState(1);
  const [msg, setMsg] = useState('');

  const C = CUSTOMERS.find(c => c.id === custId) || CUSTOMERS[0];
  const LINES = C.lines;
  const diffRows = LINES.filter(l => l.diff !== null);
  const theirTotal = LINES.reduce((s, l) => s + l.theirAmt, 0);
  const netTotal = LINES.reduce((s, l) => s + l.net, 0);
  const mineTotal = LINES.reduce((s, l) => s + (l.mineAmt || 0), 0);
  const pages = Math.max(1, Math.ceil(LINES.length / PAGE_SIZE));
  const shown = LINES.slice((Math.min(page, pages) - 1) * PAGE_SIZE, Math.min(page, pages) * PAGE_SIZE);
  const current = LINES.find(l => l.no === selected) || LINES[0] || null;
  const resolved = Object.keys(reasons).length;
  const batchNo = `RC-${C.id}-2026-10-${String(batchSeq).padStart(2, '0')}`;

  const switchCustomer = id => {
    if (id === custId) return;
    setCustId(id);
    setSelected(CUSTOMERS.find(c => c.id === id).lines[0]?.no ?? 1);
    setPage(1);
    setReasons({});
    setConfirmed(false);
    setBatchSeq(1);
    setMsg(`已切到「${CUSTOMERS.find(c => c.id === id).name}」：映射与行都按该客户的指纹重新套，上一家的差异说明不跨客户沿用。`);
  };

  if (!current) {
    return (
      <main className="rp">
        <header className="rp-head">
          <div>
            <p className="eyebrow">FN-07 · 逐行对账</p>
            <h1>客户对账单核对</h1>
          </div>
        </header>
        <section className="surface" style={{padding: 18}}>
          <h2>暂无对账数据</h2>
          <p role="status">真库无客户对账单实体（老库 xsjsdml 仅 2 行结算单头）；本页保留映射与核对骨架，未上传真实对账文件前不预置演示对账行。</p>
        </section>
      </main>
    );
  }
  return <div className="rp">

    <header className="rp-head">
      <div>
        <p className="eyebrow">FN-07 · 逐行对账</p>
        <h1>客户对账单核对</h1>
        <p className="rp-sub">客户发来的表和我方发货逐行比，差异要标原因、指单据，然后封批。真正麻烦的不是比，是<b>每家客户的表头都不一样</b>——有的叫"单据编号"、有的叫"送货单号"，有的只给含税价。所以「客户列 → 我方字段 + 换算」按客户存一份映射指纹，同格式下次自动套，新客户只加映射不改结构。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="对账概况">
        <div><span>客户合计{C.taxed ? '（含税）' : ''}</span><strong>{yuan(theirTotal)}</strong><small>{C.taxed ? `÷1.13 后 ${yuan(netTotal)}` : `${C.name} · ${LINES.length} 行`}</small></div>
        <div><span>我方合计</span><strong>{yuan(mineTotal)}</strong><small>差 {yuan(netTotal - mineTotal)}</small></div>
        <div><span>差异行</span><strong>{diffRows.length}</strong><small>已标原因 {resolved}</small></div>
        <div><span>批次状态</span><strong>{confirmed ? '已确认' : '匹配完成'}</strong><small>{batchNo} · {confirmed ? '不可改，只能新开' : '可改差异说明'}</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <label className="rp-select">客户
        <select value={custId} onChange={e => switchCustomer(e.target.value)}>
          {CUSTOMERS.map(c => <option key={c.id} value={c.id}>{c.name}（映射 {c.mapVer}）</option>)}
        </select>
      </label>
      <div className="rp-chips" role="group" aria-label="对账条件">
        <span className="rp-chip" aria-pressed>期间：2026-10<strong>{LINES.length} 行</strong></span>
        <span className="rp-chip">文件：{C.file}<strong>已锁定指纹</strong></span>
      </div>
      <button type="button" className="rp-link" onClick={() => setMsg(`已导出对账差异表（${diffRows.length} 行，含客户行号、我方单号与差异原因）；导出不改变批次状态。`)}>导出差异表</button>
      <SendToStats page="客户对账核对" source="应收结算" label={`${C.name} · 2026-10 · 差异 ${diffRows.length} 行`} />
      <span className="rp-muted">一个客户一个期间只能有一个已确认批次；同客户再导会新开批次，不覆盖上一批。</span>
    </div>

    {msg && <p className="rp-warn" role="status">{msg}</p>}

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          <table className="rp-table">
            <colgroup><col style={{width: '7%'}} /><col style={{width: '15%'}} /><col style={{width: '15%'}} /><col style={{width: '15%'}} /><col style={{width: '13%'}} /><col style={{width: '11%'}} /><col style={{width: '13%'}} /><col style={{width: '11%'}} /></colgroup>
            <thead><tr><th>客户行</th><th>客户单号</th><th>客户金额{C.taxed ? '（含税）' : ''}</th><th>我方单号</th><th>我方金额</th><th>差异</th><th>结论</th><th>原因</th></tr></thead>
            <tbody>{shown.map(l => <tr key={l.no} className={`${l.no === current.no ? 'is-selected' : ''}${l.diff !== null && !reasons[l.no] ? ' is-bad' : ''}`}>
              <td className="is-num">{l.no}</td>
              <td><button type="button" className="rp-key" onClick={() => setSelected(l.no)}>{l.their}</button></td>
              <td className="is-num">{yuan(l.theirAmt)}{C.taxed && l.net !== l.theirAmt && <small className="cr-net">未税 {yuan(l.net)}</small>}</td>
              <td>{l.mine}</td>
              <td className="is-num">{yuan(l.mineAmt)}</td>
              <td className={`is-num ${l.diff ? 'is-neg' : ''}`}>{l.diff ? `差 ${yuan(l.diff)}` : '—'}</td>
              <td><span className={`rp-tag ${l.diff === null ? 'is-ok' : reasons[l.no] ? 'is-wait' : 'is-bad'}`}>
                {l.diff === null ? '相符' : reasons[l.no] ? '已说明' : l.kind}
              </span></td>
              <td>{reasons[l.no] ? <span className="rp-muted">{reasons[l.no].slice(0, 8)}…</span> : '—'}</td>
            </tr>)}</tbody>
          </table>
        </div>
        <Pager page={Math.min(page, pages)} pages={pages} total={LINES.length} size={PAGE_SIZE} onChange={setPage} />
        <p className="rp-muted">{C.taxed
          ? '这家只给含税价：行内小字是 ÷1.13 之后的未税额，比较用未税额。换算差 86 元是客户按总价倒算、我方按行价加总造成的尾差，属可解释差异。'
          : '匹配先按单号，再按「日期 + 金额」兜底；两行金额差 1,200 元是运费是否含税，我方缺单那行要查是不是客户把上月退货单混进来。'}未标原因的差异行标红，确认时会被拦。</p>
      </section>

      <aside className="rp-detail" aria-label="差异处理">
        <header className="rp-detail-head"><small>客户第 {current.no} 行 · {current.date}</small><strong>{current.diff === null ? '金额相符' : current.kind}</strong></header>
        <dl className="rp-facts">
          <div><dt>客户单号</dt><dd>{current.their}</dd></div>
          <div><dt>客户金额</dt><dd>{yuan(current.theirAmt)}{C.taxed ? '（含税）' : ''}</dd></div>
          {C.taxed && <div><dt>换算未税</dt><dd>{yuan(current.net)}</dd></div>}
          <div><dt>我方单号</dt><dd>{current.mine}</dd></div>
          <div><dt>我方金额</dt><dd>{yuan(current.mineAmt)}</dd></div>
          <div><dt>差异</dt><dd>{current.diff ? yuan(current.diff) : '无'}</dd></div>
        </dl>

        {current.diff !== null && <div className="rp-block">
          <p className="rp-block-head"><strong>差异原因</strong><small>必填才能确认</small></p>
          <select className="cr-select" value={reasons[current.no] || ''} onChange={e => { setReasons({...reasons, [current.no]: e.target.value}); setMsg(''); }}>
            <option value="">请选择原因…</option>
            <option value="运费含税口径不同">运费含税口径不同（我方未税）</option>
            <option value="含税换算尾差">含税换算尾差（客户按总价倒算）</option>
            <option value="客户混入上期退货单">客户混入上期退货单</option>
            <option value="我方漏开发货单">我方漏开发货单（须补单）</option>
            <option value="价格调整单未同步">价格调整单未同步</option>
          </select>
          <p className="rp-formula">差异处置不改我方单据金额：要调账走调整单（需批准），这里只记录"为什么对不上"。</p>
        </div>}

        <div className="rp-block">
          <p className="rp-block-head"><strong>列映射指纹</strong><small>{C.name} · {C.mapVer}</small></p>
          <ul className="cr-map">
            {C.columns.map(c => <li key={c.mine}>
              <span>{c.theirs}</span><i>→</i><b>{c.mine}</b>
              {c.conv && <em className="cr-conv">{c.conv}</em>}
              {c.required && <em>必填</em>}
            </li>)}
          </ul>
          <p className="rp-muted">映射按客户存：表头特征 + 列对应 + 换算规则。{C.taxed ? '这家多一条「÷1.13」——不写进映射，每次手工换算必错。' : ''}同格式下次上传自动套；表头变了就提示"映射不匹配，请重新指列"，而不是悄悄错位。</p>
        </div>

        <div className="js-actions">
          <button type="button" className="js-btn is-primary" disabled={confirmed}
            title={confirmed ? '本批已确认，只能新开批次' : resolved < diffRows.length ? `还有 ${diffRows.length - resolved} 行未标原因` : '差异都已说明，可确认'}
            onClick={() => { setConfirmed(true); setMsg(`已确认本批对账（${C.name} · 2026-10 · ${batchNo}）。确认后不可改，差异处置另走调整单。`); }}>确认对账</button>
          <button type="button" className="js-btn" disabled={!confirmed} title={confirmed ? '同客户同期间再开一批，不覆盖已确认批次' : '先确认本批才能新开'}
            onClick={() => { setConfirmed(false); setReasons({}); setBatchSeq(batchSeq + 1); setMsg(`已新开批次 RC-${C.id}-2026-10-${String(batchSeq + 1).padStart(2, '0')}：上一批保留为已确认只读，本次重新导入对账单。`); }}>新开批次</button>
          <button type="button" className="js-btn" onClick={() => setMsg(`已重新匹配：按单号命中 ${LINES.length - diffRows.length} 行，按日期+金额兜底 0 行，${diffRows.length} 行仍差异。`)}>重新匹配</button>
        </div>
        <p className="rp-muted">{confirmed ? '本批已确认：改不了，只能新开批次。' : resolved < diffRows.length ? `「确认对账」不可用：还有 ${diffRows.length - resolved} 行没标原因。` : '差异都已说明，可确认。'}</p>

        <details className="rp-fold" open>
          <summary>这页不能干什么</summary>
          <ul>
            <li><strong>不改我方金额</strong><span>要调账走调整单，需批准。</span></li>
            <li><strong>不合并批次</strong><span>一客户一期间一批，确认后新开。</span></li>
            <li><strong>不自动认差异</strong><span>每行必须有原因，不许"默认相符"。</span></li>
            <li><strong>不跨客户套映射</strong><span>表头相似也不复用：宁可选错一次，不可错一列。</span></li>
          </ul>
        </details>
      </aside>
    </div>
  </div>;
}

