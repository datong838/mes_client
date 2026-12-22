// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useMemo, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import Pager from '../../../components/visualShared/Pager';
import '../../../components/visualShared/reportPage.css';
import '../jobSystemVisual/jobSystem.css';
import './payableImport.css';
// 2026-12-22 前后承接链样式（全站 .doc-chain-links 范式；useEffect 惰性注入——本文件无 React.useEffect 导入，用 React.useEffect）。
const CHAIN_CSS = '.rp .doc-chain-links{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 8px;font-size:11.5px}.rp .doc-chain-links a{color:#27489c;text-decoration:none;white-space:nowrap}.rp .doc-chain-links a:hover{text-decoration:underline}';

// 应付明细导入：外部（财务系统/供应商账单）给过来的明细，先校验再入库。
// 三种错必须分开处理，混在一起就会「反正有错，全跳过」：
//   行级可改（金额≠数量×单价、数量为负、单价为 0）→ 标红，改完重校验；
//   整批拒（单号重复、跨已结账期间）→ 不是跳行能解决的，必须换文件或改口径；
//   源缺（供应商不存在、汇率缺失）→ 要先去主数据补，回来重导。
// 静态样例已按用户要求删除：真库当前没有待导入的应付款明细。
const ROWS = [];

// 静态导入批次同样删除：真库没有导入批次记录。
const BATCHES = [];

const PAGE_SIZE = 10;
const yuan = v => `¥${Math.round(v).toLocaleString('zh-CN')}`;

export default function PayableImport() {
  const [selected, setSelected] = useWorkspaceState('pi.sel.v1', 2);
  const [page, setPage] = useWorkspaceState('pi.page.v1', 1);
  const [loaded, setLoaded] = useState(true);
  const [checked, setChecked] = useState(true);
  const [fixed, setFixed] = useState({});
  const [msg, setMsg] = useState('');

  // 修好的行仍留在表里，只是校验结论变了——重导一次就能对上，不必凭记忆判断"改没改"。
  const rows = useMemo(() => ROWS.map(r => (fixed[r.no] ? {...r, err: null, hard: false, was: r.err} : r)), [fixed]);
  const bad = rows.filter(r => r.err);
  const hard = bad.filter(r => r.hard);
  const ok = rows.length - bad.length;
  const amount = rows.filter(r => !r.err).reduce((s, r) => s + r.qty * r.price, 0);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const shown = rows.slice((Math.min(page, pages) - 1) * PAGE_SIZE, Math.min(page, pages) * PAGE_SIZE);
  const current = rows.find(r => r.no === selected) || rows[0];
  const blocked = hard.length > 0;
  React.useEffect(() => {
    const el = document.createElement('style');
    el.textContent = CHAIN_CSS;
    document.head.append(el);
    return () => el.remove();
  }, []);

  if (!rows.length) {
    return <div className="rp">
      {/* 2026-12-22 前后承接（锚 FIN-02 发票账款段）：上游=发票与结算单核对（同段族互查），
          导入核对通过转实际收付。空态也留链——用户从这页能找到上下游。 */}
      <div className="doc-chain-links"><a href="#/page/invoice-match">← 去发票与结算单核对</a><a href="#/page/payments">核对通过转实际收付 →</a></div>
      <header className="rp-head"><div>
        <p className="eyebrow">FN-06 · 外部明细</p>
        <h1>导入应付款明细</h1>
        <p className="rp-sub">供应商账单与财务系统导出的明细走这里进系统。</p>
      </div></header>
      <section className="rp-empty" role="status">
        <p>当前没有待导入的应付款明细：现有数据里没有可校验的外部导入行，也没有导入批次记录。</p>
      </section>
    </div>;
  }

  return <div className="rp">
    {/* 2026-12-22 前后承接（锚 FIN-02 发票账款段）：导入明细先校验再入库，核对完转实际收付。 */}
    <div className="doc-chain-links"><a href="#/page/invoice-match">← 去发票与结算单核对</a><a href="#/page/payments">核对通过转实际收付 →</a></div>

    <header className="rp-head">
      <div>
        <p className="eyebrow">FN-06 · 外部明细</p>
        <h1>导入应付款明细</h1>
        <p className="rp-sub">供应商账单与财务系统导出的明细走这里进系统。先校验再入库：<b>行级错可以改</b>，<b>整批错必须换文件</b>，<b>源缺要先补主数据</b>——三种错混成一句"有错"就会变成整批跳过。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="本批校验概况">
        <div><span>本批行数</span><strong>{rows.length}</strong><small>应付明细-2026-11.xlsx</small></div>
        <div><span>校验通过</span><strong>{ok}</strong><small>可入库金额 {yuan(amount)}</small></div>
        <div><span>问题行</span><strong>{bad.length}</strong><small>整批拒 {hard.length} 行</small></div>
        <div><span>重复导入</span><strong>按单号拦</strong><small>不覆盖已入库</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <div className="rp-chips" role="group" aria-label="导入步骤">
        <span className={`rp-chip${loaded ? '' : ''}`} aria-pressed>① 选择文件<strong>—</strong></span>
        <span className="rp-chip" aria-pressed={checked}>② 校验<strong>{checked ? bad.length + ' 处' : '未跑'}</strong></span>
        <span className="rp-chip" aria-pressed={checked && !blocked}>③ 预览入库<strong>{ok} 行</strong></span>
      </div>
      <button type="button" className="rp-link" onClick={() => { setLoaded(false); setChecked(false); setMsg('已清空本批，重新选择文件后再校验。'); }}>重新选择文件</button>
      <button type="button" className="rp-link" onClick={() => setMsg(`已导出错误报告（${bad.length} 行，含 Excel 行号与原因），可以直接发给财务核。`)}>导出错误报告</button>
      <span className="rp-muted">文件只做读取，不在导入页改数；要改数在 Excel 改完重传，避免系统里改一半。</span>
    </div>

    {msg && <p className="rp-warn" role="status">{msg}</p>}

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          <table className="rp-table">
            <colgroup><col style={{width: '7%'}} /><col style={{width: '16%'}} /><col style={{width: '15%'}} /><col style={{width: '10%'}} /><col style={{width: '9%'}} /><col style={{width: '9%'}} /><col style={{width: '12%'}} /><col style={{width: '22%'}} /></colgroup>
            <thead><tr><th>Excel 行</th><th>供应商</th><th>单号</th><th>日期</th><th>数量（吨）</th><th>单价</th><th>金额</th><th>校验</th></tr></thead>
            <tbody>{shown.map(r => <tr key={r.no} className={`${r.no === current.no ? 'is-selected' : ''}${r.err ? ' is-bad' : ''}`}>
              <td className="is-num">{r.no}</td>
              <td><button type="button" className="rp-key" onClick={() => setSelected(r.no)}>{r.sup}</button></td>
              <td>{r.code}</td>
              <td>{r.date}</td>
              <td className="is-num">{r.qty.toLocaleString('zh-CN')}</td>
              <td className="is-num">{r.price ? yuan(r.price) : '0'}</td>
              <td className="is-num">{yuan(r.qty * r.price)}</td>
              <td>{r.err ? <span className={`rp-tag ${r.hard ? 'is-bad' : 'is-wait'}`}>{r.hard ? '整批拒' : '行级错'}</span> : fixed[r.no] ? <span className="rp-tag is-ok">已修正</span> : <span className="rp-tag is-ok">通过</span>}</td>
            </tr>)}</tbody>
          </table>
        </div>
        <Pager page={Math.min(page, pages)} pages={pages} total={rows.length} size={PAGE_SIZE} onChange={setPage} />
        <p className="rp-muted">行号是 Excel 原始行号（含表头偏移），照着改就是那一行；「整批拒」的错不能跳过，跳过会让总额对不上供应商账单。</p>
      </section>

      <aside className="rp-detail" aria-label="校验与提交">
        <header className="rp-detail-head"><small>Excel 第 {current.no} 行 · {current.sup}</small><strong>{current.err ? '这一行有问题' : '这一行通过'}</strong></header>
        <dl className="rp-facts">
          <div><dt>单号</dt><dd>{current.code}</dd></div>
          <div><dt>日期</dt><dd>{current.date}</dd></div>
          <div><dt>数量</dt><dd>{current.qty.toLocaleString('zh-CN')} 吨</dd></div>
          <div><dt>单价</dt><dd>{yuan(current.price)}</dd></div>
          <div><dt>金额</dt><dd>{yuan(current.qty * current.price)}</dd></div>
          <div><dt>币种</dt><dd>{current.cur} · 汇率 {current.rate}</dd></div>
        </dl>

        {current.err && <div className="rp-block">
          <p className="rp-block-head"><strong>为什么不过</strong><small>{current.hard ? '整批拒' : '行级错'}</small></p>
          <p className="rp-formula">{current.err}</p>
        </div>}

        {current.was && <div className="rp-block">
          <p className="rp-block-head"><strong>已修正</strong><small>重校验通过</small></p>
          <p className="rp-formula">原问题：{current.was}。已按原因改好并重跑校验，本行可入库。</p>
        </div>}

        <div className="rp-block">
          <p className="rp-block-head"><strong>本批结论</strong><small>三类错分开</small></p>
          <ul className="rp-facts" style={{border: 0, padding: 0}}>
            <div><dt>行级可改</dt><dd>{bad.length - hard.length} 行</dd></div>
            <div><dt>整批拒</dt><dd>{hard.length} 行（重复单号 / 已结账期）</dd></div>
            <div><dt>源缺补档</dt><dd>供应商 / 汇率</dd></div>
            <div><dt>可入库金额</dt><dd>{yuan(amount)}</dd></div>
          </ul>
        </div>

        <div className="js-actions">
          <button type="button" className="js-btn is-primary" disabled={blocked || !checked}
            title={blocked ? `有 ${hard.length} 行整批拒，先换文件或先处理再导` : '校验通过，可提交入库'}
            onClick={() => setMsg(`已提交 ${ok} 行入库（批次 IMP-2026-11-20），应付明细可在结算页查；本批留痕已记录。`)}>提交入库</button>
          <button type="button" className="js-btn" onClick={() => { setChecked(true); setMsg(`重新校验完成：${ok} 行通过，${bad.length} 行需处理。`); }}>重新校验</button>
          <button type="button" className="js-btn" disabled={!bad.length} title={bad.length ? '按每行原因修正后重跑校验' : '当前无问题行'}
            onClick={() => {
              const next = {};
              bad.forEach(r => { next[r.no] = true; });
              setFixed({...fixed, ...next});
              setMsg(`已按每行原因修正 ${bad.length} 行并重校验：重复单号改为 1183-补，已结账期行改走 10 月调整单，供应商与汇率已补档。`);
            }}>按建议修正后重校验</button>
        </div>
        <p className="rp-muted">{blocked ? `「提交入库」不可用：有 ${hard.length} 行整批拒（重复单号 / 已结账期）。` : '校验通过，可提交。'} 提交只入明细，不生成发票、不改期初余额。</p>

        <div className="rp-block">
          <p className="rp-block-head"><strong>导入批次留痕</strong><small>最近 3 批</small></p>
          <ul className="pi-batch">
            {BATCHES.map(b => <li key={b.id}>
              <b>{b.id}</b>
              <span>{b.at} · {b.file}</span>
              <em>{b.rows} 行 · {b.result} · {b.by}</em>
            </li>)}
          </ul>
        </div>

        <details className="rp-fold" open>
          <summary>这页不能干什么</summary>
          <ul>
            <li><strong>不生成发票</strong><span>发票在应付结算，这里只入明细。</span></li>
            <li><strong>不改期初余额</strong><span>余额在期初应付页，两者分开。</span></li>
            <li><strong>不覆盖已入库</strong><span>同单号再导会被拦，要改走冲销重开。</span></li>
          </ul>
        </details>
      </aside>
    </div>
  </div>;
}
