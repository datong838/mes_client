// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useMemo, useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;;
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import {useDocFrozen} from '../../../components/visualShared/documentFreeze';
import Pager from '../../../components/visualShared/Pager';
import '../../../components/visualShared/reportPage.css';
import LocationPicker from '../../../components/visualShared/LocationPicker';
import FreezeNotice from '../../../components/visualShared/FreezeNotice';
import '../jobSystemVisual/jobSystem.css';
import './auxMaterial.css';

// 辅料领用与辅料采购入库：老系统把这两件事分在两个窗体（TfrmAuxPick / TfrmAuxRecv），
// 因为它们卡的东西不同：领用卡「车间有没有料开工」，入库卡「账面有没有这笔货」。
// 这里放一页两页签，共用「物料+批次+数量」的口径，但各自的规则和冻结类型分开：
//   领用 → AUX_PICK 冻结；入库 → AUX_IN 冻结。
// 数必须和消耗页对得上：本月净耗 = 领用 − 退料，正好等于消耗页的辅料净耗。
const PICK = [
  {id: 'LL-F-2026-041', shop: '喷涂车间', item: '粉末涂料 · 银灰', unit: 'kg', qty: 200, price: 26, batch: 'PL-2026-018', by: '喷涂 赵磊', date: '11-12', state: '已领用'},
  {id: 'LL-F-2026-044', shop: '喷涂车间', item: '粉末涂料 · 银灰', unit: 'kg', qty: 124, price: 26, batch: 'PL-2026-021', by: '喷涂 赵磊', date: '11-18', state: '已领用'},
  {id: 'LL-F-2026-045', shop: '喷涂车间', item: '粉末涂料 · 银灰', unit: 'kg', qty: 6, price: 26, batch: 'PL-2026-021', by: '喷涂 赵磊', date: '11-19', state: '已领用'},
  {id: 'LL-F-2026-047', shop: '喷涂车间', item: '粉末涂料 · 深灰', unit: 'kg', qty: 296, price: 28, batch: 'PL-2026-024', by: '喷涂 赵磊', date: '11-16', state: '已领用'},
  {id: 'LL-F-2026-050', shop: '包装车间', item: '包装纸角', unit: '件', qty: 1600, price: 3.2, batch: 'BZ-2026-031', by: '包装 孙倩', date: '11-10', state: '已领用'},
  {id: 'LL-F-2026-053', shop: '包装车间', item: '包装纸角', unit: '件', qty: 1600, price: 3.2, batch: 'BZ-2026-034', by: '包装 孙倩', date: '11-19', state: '已领用'},
  {id: 'LL-F-2026-056', shop: '包装车间', item: '缠绕膜', unit: '卷', qty: 400, price: 12.5, batch: 'BZ-2026-037', by: '包装 孙倩', date: '11-11', state: '已领用'},
  {id: 'LL-F-2026-059', shop: '包装车间', item: '缠绕膜', unit: '卷', qty: 360, price: 12.5, batch: 'BZ-2026-040', by: '包装 孙倩', date: '11-20', state: '待提交'},
];
const BACK = [
  {id: 'TL-F-2026-008', shop: '喷涂车间', item: '粉末涂料 · 银灰', unit: 'kg', qty: 6, price: 26, batch: 'PL-2026-021', by: '喷涂 赵磊', date: '11-19', state: '已退料'},
  {id: 'TL-F-2026-009', shop: '喷涂车间', item: '粉末涂料 · 深灰', unit: 'kg', qty: 8, price: 28, batch: 'PL-2026-024', by: '喷涂 赵磊', date: '11-17', state: '已退料'},
  {id: 'TL-F-2026-011', shop: '包装车间', item: '包装纸角', unit: '件', qty: 40, price: 3.2, batch: 'BZ-2026-031', by: '包装 孙倩', date: '11-18', state: '已退料'},
  {id: 'TL-F-2026-013', shop: '包装车间', item: '缠绕膜', unit: '卷', qty: 20, price: 12.5, batch: 'BZ-2026-037', by: '包装 孙倩', date: '11-19', state: '已退料'},
];
const RECV = [
  {id: 'RK-F-2026-031', sup: '亚泰化工', item: '粉末涂料 · 银灰', unit: 'kg', qty: 300, price: 26, batch: 'PL-2026-018', date: '11-05', po: 'CG-2026-1150', state: '已入库'},
  {id: 'RK-F-2026-034', sup: '亚泰化工', item: '粉末涂料 · 深灰', unit: 'kg', qty: 240, price: 28, batch: 'PL-2026-024', date: '11-07', po: 'CG-2026-1152', state: '已入库'},
  {id: 'RK-F-2026-037', sup: '恒信包装', item: '包装纸角', unit: '件', qty: 3600, price: 3.2, batch: 'BZ-2026-031', date: '11-06', po: 'CG-2026-1154', state: '已入库'},
  {id: 'RK-F-2026-040', sup: '恒信包装', item: '缠绕膜', unit: '卷', qty: 800, price: 12.5, batch: 'BZ-2026-037', date: '11-09', po: 'CG-2026-1156', state: '已入库'},
  {id: 'RK-F-2026-043', sup: '亚泰化工', item: '粉末涂料 · 银灰', unit: 'kg', qty: 60, price: 26, batch: 'PL-2026-021', date: '11-15', po: 'CG-2026-1158', state: '已入库'},
  {id: 'RK-F-2026-046', sup: '亚泰化工', item: '粉末涂料 · 黑', unit: 'kg', qty: 120, price: 29, batch: 'PL-2026-027', date: '11-21', po: 'CG-2026-1160', state: '待到货'},
];
const PAGE = 10;
const money = v => `¥${Math.round(v).toLocaleString('zh-CN')}`;

export default function AuxMaterial() {
  const [tab, setTab] = useWorkspaceState('aux.tab.v1', '领用');
  const [selected, setSelected] = useWorkspaceState('aux.sel.v1', 'LL-F-2026-059');
  const [page, setPage] = useWorkspaceState('aux.page.v1', 1);
  const [msg, setMsg] = useState('');
  const [loc, setLoc] = useState('R-FL-01');
  const freezePick = useDocFrozen('AUX_PICK');
  const freezeIn = useDocFrozen('AUX_IN');

  const rows = tab === '领用' ? PICK : RECV;
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const shown = rows.slice((Math.min(page, pages) - 1) * PAGE, Math.min(page, pages) * PAGE);
  const current = rows.find(r => r.id === selected) || rows[0];
  const frozen = tab === '领用' ? freezePick.frozen : freezeIn.frozen;

  // 本月净耗 = 领用 − 退料，按物料分组；必须与消耗页的辅料净耗同数。
  const net = useMemo(() => {
    const map = new Map();
    PICK.forEach(r => map.set(r.item, (map.get(r.item) || 0) + r.qty));
    BACK.forEach(r => map.set(r.item, (map.get(r.item) || 0) - r.qty));
    return [...map.entries()].map(([item, qty]) => ({item, qty, unit: PICK.find(p => p.item === item)?.unit}));
  }, []);
  const recvAmount = RECV.filter(r => r.state === '已入库').reduce((s, r) => s + r.qty * r.price, 0);
  const pendingIn = RECV.filter(r => r.state === '待到货').length;
  const pickPending = PICK.filter(r => r.state === '待提交').length;

  return <div className="rp aux">
    <header className="rp-head">
      <div>
        <p className="eyebrow">WH-06 · 辅料两类</p>
        <h1>辅料领用与入库</h1>
        <p className="rp-sub">辅料不是主料：领用卡「车间今天能不能开工」，入库卡「账面有没有这笔货」。两件事分开办、分开冻——<b>只冻领用不冻入库</b>，月结前照样能收货。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="辅料概况">
        <div><span>本月领用</span><strong>{PICK.length} 单</strong><small>跨单位不相加，净耗见右栏</small></div>
        <div><span>本月退料</span><strong>{BACK.length} 单</strong><small>退料单独开单，不写负数行</small></div>
        <div><span>采购入库</span><strong>{money(recvAmount)}</strong><small>已入库 {RECV.length - pendingIn} 单</small></div>
        <div><span>待办</span><strong>{pickPending} / {pendingIn}</strong><small>待提交领用 / 待到货</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <div className="rp-chips" role="group" aria-label="页签">
        <button type="button" className="rp-chip" aria-pressed={tab === '领用'} onClick={() => { setTab('领用'); setPage(1); setSelected('LL-F-2026-059'); }}>辅料领用<strong>{PICK.length}</strong></button>
        <button type="button" className="rp-chip" aria-pressed={tab === '入库'} onClick={() => { setTab('入库'); setPage(1); setSelected('RK-F-2026-046'); }}>采购入库<strong>{RECV.length}</strong></button>
      </div>
      <span className={`rp-tag ${frozen ? 'is-wait' : 'is-ok'}`}>{frozen ? `${tab === '领用' ? '辅料领用' : '辅料采购入库'}已冻结` : '未冻结，可办理'}</span>
      <span className="rp-muted">领用与退料分开开单；入库必须挂在采购单上，无采购单不得入库。</span>
    </div>

    {frozen && <FreezeNotice code={tab === '领用' ? 'AUX_PICK' : 'AUX_IN'} name={tab === '领用' ? '辅料领用' : '辅料采购入库'} />}
    {msg && <p className="rp-warn" role="status">{msg}</p>}

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          {tab === '领用' ? <table className="rp-table">
            <colgroup><col style={{width: '17%'}} /><col style={{width: '12%'}} /><col style={{width: '20%'}} /><col style={{width: '15%'}} /><col style={{width: '10%'}} /><col style={{width: '8%'}} /><col style={{width: '9%'}} /><col style={{width: '9%'}} /></colgroup>
            <thead><tr><th>领料单</th><th>车间</th><th>物料</th><th>批次</th><th>数量</th><th>金额</th><th>日期</th><th>状态</th></tr></thead>
            <tbody>{shown.map(r => <tr key={r.id} className={r.id === current.id ? 'is-selected' : ''}>
              <td><button type="button" className="rp-key" onClick={() => setSelected(r.id)}>{r.id}</button></td>
              <td>{r.shop}</td>
              <td>{r.item}</td>
              <td>{r.batch}</td>
              <td className="is-num">{r.qty.toLocaleString('zh-CN')} {r.unit}</td>
              <td className="is-num">{money(r.qty * r.price)}</td>
              <td>{r.date}</td>
              <td>{r.state === '待提交' ? <span className="rp-tag is-wait">待提交</span> : <span className="rp-tag is-ok">已领用</span>}</td>
            </tr>)}</tbody>
          </table> : <table className="rp-table">
            <colgroup><col style={{width: '17%'}} /><col style={{width: '13%'}} /><col style={{width: '19%'}} /><col style={{width: '14%'}} /><col style={{width: '10%'}} /><col style={{width: '11%'}} /><col style={{width: '8%'}} /><col style={{width: '8%'}} /></colgroup>
            <thead><tr><th>收货单</th><th>供应商</th><th>物料</th><th>批次</th><th>数量</th><th>金额</th><th>日期</th><th>状态</th></tr></thead>
            <tbody>{shown.map(r => <tr key={r.id} className={r.id === current.id ? 'is-selected' : ''}>
              <td><button type="button" className="rp-key" onClick={() => setSelected(r.id)}>{r.id}</button></td>
              <td>{r.sup}</td>
              <td>{r.item}</td>
              <td>{r.batch}</td>
              <td className="is-num">{r.qty.toLocaleString('zh-CN')} {r.unit}</td>
              <td className="is-num">{money(r.qty * r.price)}</td>
              <td>{r.date}</td>
              <td>{r.state === '待到货' ? <span className="rp-tag is-wait">待到货</span> : <span className="rp-tag is-ok">已入库</span>}</td>
            </tr>)}</tbody>
          </table>}
        </div>
        <Pager page={Math.min(page, pages)} pages={pages} total={rows.length} size={PAGE} onChange={setPage} />
        <p className="rp-muted">数量按各自单位（kg / 件 / 卷）分列，合计不能跨单位相加；金额 = 数量 × 单价，退料金额冲减同月净耗。</p>
      </section>

      <aside className="rp-detail" aria-label="单据详情">
        <header className="rp-detail-head"><small>{tab === '领用' ? current.shop || '领用' : current.sup || '入库'}</small><strong>{current.id}</strong></header>
        <dl className="rp-facts">
          <div><dt>物料</dt><dd>{current.item}</dd></div>
          <div><dt>批次</dt><dd>{current.batch}</dd></div>
          <div><dt>数量</dt><dd>{current.qty.toLocaleString('zh-CN')} {current.unit}</dd></div>
          <div><dt>单价 / 金额</dt><dd>{money(current.price)} / {money(current.qty * current.price)}</dd></div>
          <div><dt>{tab === '领用' ? '领用人' : '采购单'}</dt><dd>{tab === '领用' ? current.by : current.po}</dd></div>
          <div><dt>日期</dt><dd>{current.date}</dd></div>
          <div><dt>状态</dt><dd>{current.state}</dd></div>
        </dl>

        {tab === '领用' ? <div className="rp-block">
          <p className="rp-block-head"><strong>本月净耗（与消耗页对）</strong><small>领用 − 退料</small></p>
          <ul className="rp-facts" style={{border: 0, padding: 0}}>
            {net.map(n => <div key={n.item}><dt>{n.item}</dt><dd>{n.qty.toLocaleString('zh-CN')} {n.unit}</dd></div>)}
          </ul>
          <p className="rp-formula">银灰 324 kg、深灰 288 kg、纸角 3,160 件、缠绕膜 740 卷 —— 与 <a className="rp-link" href="#material-consumption">物料消耗</a> 的辅料净耗逐项相同。</p>
        </div> : <div className="rp-block">
          <p className="rp-block-head"><strong>三单匹配</strong><small>无采购单不入库</small></p>
          <p className="rp-formula">采购单 {current.po} → 本次收货 {current.id} → 发票待到票；金额 {money(current.qty * current.price)} 与采购单价一致才放行。</p>
        </div>}

        <div className="rp-block">
          <p className="rp-block-head"><strong>{tab === '领用' ? '发料库位' : '入库库位'}</strong><small>来自库位主数据</small></p>
          <LocationPicker value={loc} onChange={setLoc} zone="R-FL" label="库位" disabled={frozen} />
          <p className="rp-muted">{tab === '领用' ? '领用从辅料区发出；实际发出库位由仓管在库存作业确认。' : '入库落到辅料区某个具体库位；不确定就先选暂存位，不做"只记到仓库级"。'}</p>
        </div>

        <div className="js-actions">
          <button type="button" className="js-btn is-primary" disabled={frozen}
            title={frozen ? `${tab === '领用' ? '辅料领用' : '辅料采购入库'}已冻结，结账后自动失效` : (tab === '领用' ? '提交后扣减辅料可用量' : '确认后入账并生成批次')}
            onClick={() => setMsg(tab === '领用' ? `已提交 ${current.id}（${current.qty} ${current.unit}）：扣减辅料可用量，计入本月净耗。` : `已确认入库 ${current.id}：生成批次 ${current.batch}，进入辅料库存与应付暂估。`)}>{tab === '领用' ? '提交领用' : '确认入库'}</button>
          <button type="button" className="js-btn" disabled={frozen} title={frozen ? '已冻结' : '退料单独开单，不写负数行'}
            onClick={() => setMsg(`已开退料单（${current.item}）：冲减本月净耗，原领用单不动。`)}>开退料单</button>
        </div>
        <p className="rp-muted">{frozen ? '两类单据分别受各自冻结控制：只冻领用时，采购入库照常。' : '未冻结，可办理；改动会进操作日志。'}</p>

        <details className="rp-fold" open>
          <summary>这页不能干什么</summary>
          <ul>
            <li><strong>不超领</strong><span>领用量不能超过辅料可用量，超额要主管批。</span></li>
            <li><strong>不写负数</strong><span>退料走退料单，不在领用里写负行。</span></li>
            <li><strong>不替代主料</strong><span>铝棒领用与消耗在库存作业，不在本页。</span></li>
          </ul>
        </details>
      </aside>
    </div>
  </div>;
}
