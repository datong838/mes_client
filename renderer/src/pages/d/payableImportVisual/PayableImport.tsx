// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useMemo, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import Pager from '../../../components/visualShared/Pager';
import '../../../components/visualShared/reportPage.css';
import '../jobSystemVisual/jobSystem.css';
import './payableImport.css';

// 应付明细导入：外部（财务系统/供应商账单）给过来的明细，先校验再入库。
// 三种错必须分开处理，混在一起就会「反正有错，全跳过」：
//   行级可改（金额≠数量×单价、数量为负、单价为 0）→ 标红，改完重校验；
//   整批拒（单号重复、跨已结账期间）→ 不是跳行能解决的，必须换文件或改口径；
//   源缺（供应商不存在、汇率缺失）→ 要先去主数据补，回来重导。
const ROWS = [
  {no: 2, sup: '宏泰铝业', code: 'CG-2026-1182', date: '11 月 3 日', qty: 32.500, price: 21800, cur: 'CNY', rate: 1, err: null},
  {no: 3, sup: '宏泰铝业', code: 'CG-2026-1183', date: '11 月 5 日', qty: 18.000, price: 21950, cur: 'CNY', rate: 1, err: '金额 ¥394,200 ≠ 数量 × 单价 ¥395,100'},
  {no: 4, sup: '永盛氧化', code: 'CG-2026-1183', date: '11 月 6 日', qty: 6.400, price: 8600, cur: 'CNY', rate: 1, err: '单号 CG-2026-1183 在本批重复（第 3 行）', hard: true},
  {no: 5, sup: '新亚金属', code: 'CG-2026-1184', date: '11 月 7 日', qty: 12.000, price: 21400, cur: 'CNY', rate: 1, err: '供应商「新亚金属」不在供应商档案', hard: true},
  {no: 6, sup: '华昌模具', code: 'CG-2026-1185', date: '11 月 8 日', qty: 4.000, price: 46000, cur: 'CNY', rate: 1, err: null},
  {no: 7, sup: '宏泰铝业', code: 'CG-2026-1186', date: '11 月 9 日', qty: 26.800, price: 21700, cur: 'USD', rate: 1, err: '币种 USD 与供应商档案（CNY）不一致'},
  {no: 8, sup: '永盛氧化', code: 'CG-2026-1187', date: '11 月 10 日', qty: -3.200, price: 8600, cur: 'CNY', rate: 1, err: '数量为负，退货请走退货单而不是负明细'},
  {no: 9, sup: '恒达包装', code: 'CG-2026-1188', date: '11 月 11 日', qty: 1200, price: 8.6, cur: 'CNY', rate: 1, err: null},
  {no: 10, sup: '宏泰铝业', code: 'CG-2026-1190', date: '9 月 28 日', qty: 15.000, price: 21300, cur: 'CNY', rate: 1, err: '9 月已结账，不能再进明细；走期初或调整单', hard: true},
  {no: 11, sup: '金桥物流', code: 'CG-2026-1191', date: '11 月 13 日', qty: 1, price: 4800, cur: 'CNY', rate: 1, err: null},
  {no: 12, sup: '宏泰铝业', code: 'CG-2026-1192', date: '11 月 14 日', qty: 22.400, price: 21850, cur: 'CNY', rate: 1, err: null},
  {no: 13, sup: '永盛氧化', code: 'CG-2026-1193', date: '11 月 15 日', qty: 8.200, price: 8600, cur: 'CNY', rate: 1, err: null},
  {no: 14, sup: '恒达包装', code: 'CG-2026-1194', date: '11 月 16 日', qty: 860, price: 0, cur: 'CNY', rate: 1, err: '单价为 0，未税赠送也须填 0.01 并备注'},
  {no: 15, sup: '宏泰铝业', code: 'CG-2026-1195', date: '11 月 18 日', qty: 30.000, price: 21900, cur: 'CNY', rate: 1, err: null},
];

const BATCHES = [
  {id: 'IMP-2026-11-03', at: '11 月 3 日 09:12', file: '应付明细-2026-10.xlsx', rows: 42, ok: 42, by: '结算会计 周琳', result: '已入库'},
  {id: 'IMP-2026-10-28', at: '10 月 28 日 16:40', file: '宏泰对账-10月.xlsx', rows: 18, ok: 16, by: '结算会计 周琳', result: '16 行入库 · 2 行退回'},
  {id: 'IMP-2026-10-20', at: '10 月 20 日 10:05', file: '辅料采购明细.xlsx', rows: 9, ok: 0, by: '采购 赵磊', result: '整批拒绝（单号重复）'},
];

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

  return <div className="rp">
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
        <span className={`rp-chip${loaded ? '' : ''}`} aria-pressed>① 选择文件<strong>1 个</strong></span>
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
