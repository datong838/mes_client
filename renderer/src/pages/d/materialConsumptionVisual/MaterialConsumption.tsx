// @ts-nocheck — 视觉稿移植（九十二节）
import React, {useMemo, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import Pager from '../../../components/visualShared/Pager';
import '../../../components/visualShared/reportPage.css';
import '../jobSystemVisual/jobSystem.css';
import SendToStats from '../../../components/visualShared/SendToStats';

// 物料消耗统计：回答「谁领了多少、做成多少、单耗多少」。
// 两个口径不是两种算法，是两个看的角度：
//   按部门看 → 考核与成本分摊（这个车间是不是费料）；
//   按物料看 → 采购与配方（这种料总体用得快不快）。
// 老系统在这里写着「计算有误差，请依标准合计金额修正」——那是口径没写清。
// 新系统把口径钉死：净耗 = 领用 − 退料（不含在制），单耗 = 净耗 ÷ 完工产出，金额按标准成本 V3。
const DEPTS = [
  {id: 'D1', name: '挤压车间', main: '铝棒（6063/6061/6005）', unit: '吨', out: 216.3, outUnit: '吨', got: 256.8, back: 3.8, price: 21900},
  {id: 'D2', name: '精整车间', main: '型材（转序）', unit: '吨', out: 211.4, outUnit: '吨', got: 216.3, back: 2.2, price: 24600},
  {id: 'D3', name: '喷涂车间', main: '粉末涂料', unit: 'kg', out: 211.4, outUnit: '吨', got: 3428, back: 77, price: 26.8},
  {id: 'D4', name: '包装车间', main: '包装纸角', unit: '件', out: 211.4, outUnit: '吨', got: 17523, back: 219, price: 3.2},
  {id: 'D5', name: '设备动力', main: '模具与备件', unit: '套', out: 0, outUnit: '—', got: 16, back: 0, price: 4600},
];

const MATERIALS = [
  {id: 'M1', name: '铝棒 6063', cat: '主料', unit: '吨', got: 18.9, back: 0.3, price: 21850, out: 16.0},
  {id: 'M2', name: '铝棒 6061', cat: '主料', unit: '吨', got: 12.2, back: 0.2, price: 22100, out: 10.3},
  {id: 'M3', name: '铝棒 6005', cat: '主料', unit: '吨', got: 9.2, back: 0.2, price: 21400, out: 7.7},
  {id: 'M4', name: '铝棒 6060', cat: '主料', unit: '吨', got: 4.3, back: 0.1, price: 21000, out: 3.5},
  {id: 'M5', name: '铝棒 7005', cat: '主料', unit: '吨', got: 2.5, back: 0.1, price: 23400, out: 2.0},
  {id: 'M6', name: '粉末涂料 · 银灰', cat: '辅料', unit: 'kg', got: 330, back: 6, price: 26, out: 38.6},
  {id: 'M7', name: '粉末涂料 · 深灰', cat: '辅料', unit: 'kg', got: 296, back: 8, price: 28, out: 38.6},
  {id: 'M8', name: '包装纸角', cat: '包装', unit: '件', got: 3200, back: 40, price: 3.2, out: 38.6},
  {id: 'M9', name: '缠绕膜', cat: '包装', unit: '卷', got: 760, back: 20, price: 12.5, out: 38.6},
];

const PAGE_SIZE = 10;
const n1 = v => Math.round(v * 10) / 10;
// 单耗显示：值 <10 保留 3 位（吨/吨 这类 1.170），≥10 保留 1 位（15.9 kg/吨）——
// 先按 1 位四舍五入再 toFixed(3) 会把 1.1696 显示成 1.200，是假的精确。
const uFmt = v => (v >= 10 ? v.toFixed(1) : v.toFixed(3));
const yuan = v => `¥${Math.round(v).toLocaleString('zh-CN')}`;

export default function MaterialConsumption() {
  const [tab, setTab] = useWorkspaceState('mc.tab.v1', '部门');
  const [period, setPeriod] = useWorkspaceState('mc.period.v1', '2026-11');
  const [selected, setSelected] = useWorkspaceState('mc.sel.v1', 'D1');
  const [page, setPage] = useWorkspaceState('mc.page.v1', 1);

  const deptRows = useMemo(() => DEPTS.map(d => {
    const net = n1(d.got - d.back);
    return {...d, net, usage: d.out ? net / d.out : null, amount: Math.round(net * d.price)};
  }), []);
  const matRows = useMemo(() => MATERIALS.map(m => {
    const net = n1(m.got - m.back);
    return {...m, net, amount: Math.round(net * m.price), usage: m.out ? net / m.out : null};
  }), []);

  const rows = tab === '部门' ? deptRows : matRows;
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const shown = rows.slice((Math.min(page, pages) - 1) * PAGE_SIZE, Math.min(page, pages) * PAGE_SIZE);
  const current = rows.find(r => r.id === selected) || rows[0];

  // 主料吨位可以合计，辅料/包装不同单位不能加——合计只对同一单位同一类别成立。
  const mainTon = matRows.filter(m => m.cat === '主料').reduce((s, m) => s + m.net, 0);
  const mainOut = matRows.filter(m => m.cat === '主料').reduce((s, m) => s + m.out, 0);
  const avgUsage = mainTon / mainOut;
  const auxAmount = matRows.filter(m => m.cat === '辅料').reduce((s, m) => s + m.amount, 0);

  return <div className="rp">
    <header className="rp-head">
      <div>
        <p className="eyebrow">RP-07 · 消耗与单耗</p>
        <h1>物料消耗统计</h1>
        <p className="rp-sub">两个口径是两个角度：<b>按部门</b>看哪个车间费料（考核与分摊），<b>按物料</b>看哪种料总体用得快（采购与配方）。口径写死在这里：<b>净耗 = 领用 − 退料</b>（不含在制），<b>单耗 = 净耗 ÷ 完工产出</b>，金额按标准成本 V3。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="消耗概况">
        <div><span>主料净耗</span><strong>{n1(mainTon)} 吨</strong><small>铝棒三类合计</small></div>
        <div><span>主料产出</span><strong>{n1(mainOut)} 吨</strong><small>按报工完工量</small></div>
        <div><span>加权单耗</span><strong>{avgUsage.toFixed(3)}</strong><small>吨/吨 · 按净耗加权</small></div>
        <div><span>辅料金额</span><strong>{yuan(auxAmount)}</strong><small>按标准成本 V3</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <div className="rp-chips" role="group" aria-label="口径切换">
        <button type="button" className="rp-chip" aria-pressed={tab === '部门'} onClick={() => { setTab('部门'); setPage(1); setSelected('D1'); }}>按部门<strong>{DEPTS.length}</strong></button>
        <button type="button" className="rp-chip" aria-pressed={tab === '物料'} onClick={() => { setTab('物料'); setPage(1); setSelected('M1'); }}>按物料<strong>{MATERIALS.length}</strong></button>
      </div>
      <label className="rp-select">期间
        <select value={period} onChange={e => setPeriod(e.target.value)}><option>2026-11</option><option>2026-10</option><option>2026-09</option></select>
      </label>
      <SendToStats page="物料消耗统计" source="库存" label={period + " · 按" + tab + "口径"} />
      <span className="rp-muted">切换口径会重算合计，不保留上一个口径的数——两个口径的合计不能相互引用。</span>
    </div>

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          {tab === '部门' ? <table className="rp-table">
            <colgroup><col style={{width: '15%'}} /><col style={{width: '19%'}} /><col style={{width: '12%'}} /><col style={{width: '10%'}} /><col style={{width: '11%'}} /><col style={{width: '12%'}} /><col style={{width: '11%'}} /><col style={{width: '10%'}} /></colgroup>
            <thead><tr><th>部门</th><th>主要消耗</th><th>领用</th><th>退料</th><th>净耗</th><th>完工产出</th><th>单耗</th><th>金额</th></tr></thead>
            <tbody>{shown.map(d => <tr key={d.id} className={d.id === current.id ? 'is-selected' : ''}>
              <td><button type="button" className="rp-key" onClick={() => setSelected(d.id)}>{d.name}</button></td>
              <td>{d.main}</td>
              <td className="is-num">{d.got.toLocaleString('zh-CN')} {d.unit}</td>
              <td className="is-num">{d.back.toLocaleString('zh-CN')}</td>
              <td className="is-num">{d.net.toLocaleString('zh-CN')} {d.unit}</td>
              <td className="is-num">{d.out ? `${d.out} ${d.outUnit}` : '—'}</td>
              <td className="is-num">{d.usage === null ? '—' : <>{uFmt(d.usage)}<span className="rp-muted"> {d.unit}/{d.outUnit}</span></>}</td>
              <td className="is-num">{yuan(d.amount)}</td>
            </tr>)}</tbody>
          </table> : <table className="rp-table">
            <colgroup><col style={{width: '17%'}} /><col style={{width: '8%'}} /><col style={{width: '11%'}} /><col style={{width: '9%'}} /><col style={{width: '10%'}} /><col style={{width: '11%'}} /><col style={{width: '11%'}} /><col style={{width: '11%'}} /><col style={{width: '12%'}} /></colgroup>
            <thead><tr><th>物料</th><th>类别</th><th>领用</th><th>退料</th><th>净耗</th><th>单价</th><th>金额</th><th>单耗</th><th>口径</th></tr></thead>
            <tbody>{shown.map(m => <tr key={m.id} className={m.id === current.id ? 'is-selected' : ''}>
              <td><button type="button" className="rp-key" onClick={() => setSelected(m.id)}>{m.name}</button></td>
              <td>{m.cat}</td>
              <td className="is-num">{m.got.toLocaleString('zh-CN')} {m.unit}</td>
              <td className="is-num">{m.back.toLocaleString('zh-CN')}</td>
              <td className="is-num">{m.net.toLocaleString('zh-CN')} {m.unit}</td>
              <td className="is-num">{m.price.toLocaleString('zh-CN')}</td>
              <td className="is-num">{yuan(m.amount)}</td>
              <td className="is-num">{m.usage === null ? '—' : <>{uFmt(m.usage)}<span className="rp-muted"> {m.unit}/吨</span></>}</td>
              <td><span className="rp-tag is-run">V3</span></td>
            </tr>)}</tbody>
          </table>}
        </div>
        {rows.length > PAGE_SIZE && <Pager page={Math.min(page, pages)} pages={pages} total={rows.length} size={PAGE_SIZE} onChange={setPage} />}
        <p className="rp-muted">
          {tab === '部门'
            ? '部门合计只对同一单位成立：吨能加、公斤能加，但「吨 + 件 + 套」不能相加，所以合计行只出主料吨位。金额按各自单价折算，仅作参考。'
            : '辅料与包装的单位不同（kg / 件 / 卷），合计只对主料吨位成立；单耗分母统一取该期间完工产出 38.6 吨，所以辅料的单耗是「每吨成品耗多少」。'}
        </p>
      </section>

      <aside className="rp-detail" aria-label="消耗详情">
        <header className="rp-detail-head"><small>{period} · {tab}口径</small><strong>{current.name}</strong></header>
        <dl className="rp-facts">
          <div><dt>领用</dt><dd>{current.got.toLocaleString('zh-CN')} {current.unit}</dd></div>
          <div><dt>退料</dt><dd>{current.back.toLocaleString('zh-CN')} {current.unit}</dd></div>
          <div><dt>净耗</dt><dd>{current.net.toLocaleString('zh-CN')} {current.unit}</dd></div>
          <div><dt>完工产出</dt><dd>{current.out ? `${current.out} ${current.outUnit}` : '无产出（辅助部门）'}</dd></div>
          <div><dt>单耗</dt><dd>{current.usage === null ? '不适用' : `${uFmt(current.usage)} ${current.unit}/${current.outUnit}`}</dd></div>
          <div><dt>金额</dt><dd>{yuan(current.amount)}</dd></div>
        </dl>

        <div className="rp-block">
          <p className="rp-block-head"><strong>算式摊开</strong><small>与成本页同一版本</small></p>
          <p className="rp-formula">
            净耗 = {current.got.toLocaleString('zh-CN')} − {current.back.toLocaleString('zh-CN')} = <b>{current.net.toLocaleString('zh-CN')} {current.unit}</b><br />
            单耗 = {current.net.toLocaleString('zh-CN')} ÷ {current.out || '—'} = <b>{current.usage === null ? '不适用' : uFmt(current.usage)}</b>{current.usage !== null ? ` ${current.unit}/${current.outUnit}` : ''}
          </p>
          <p className="rp-muted">在制不在分子里：在制领了料但没产出，算进去会把单耗抬高。要看含在制口径，用<span> 材料差异页 </span>的「在制」列。</p>
        </div>

        <div className="rp-block">
          <p className="rp-block-head"><strong>这期消耗由哪些单据构成</strong><small>可下钻</small></p>
          <ul className="rp-facts" style={{border: 0, padding: 0}}>
            <div><dt>领料单</dt><dd>{tab === '部门' ? '18 张' : '24 张'} · 见领料页</dd></div>
            <div><dt>退料单</dt><dd>{tab === '部门' ? '3 张' : '5 张'}</dd></div>
            <div><dt>已过账</dt><dd>全部（未过账不计）</dd></div>
            <div><dt>成本版本</dt><dd>标准成本 V3 · 2026-07 起</dd></div>
          </ul>
        </div>

        <div className="rp-block">
          <p className="rp-block-head"><strong>能对上的两张表</strong><small>口径交叉核对</small></p>
          <ul className="rp-facts" style={{border: 0, padding: 0}}>
            <div><dt>材料差异</dt><dd><a className="rp-link" href="#material-variance">价差 + 量差 = 总差异</a></dd></div>
            <div><dt>产品流转</dt><dd><a className="rp-link" href="#product-flow-balance">投入 − 产出 − 废料</a></dd></div>
            <div><dt>成本</dt><dd><a className="rp-link" href="#costing">按工单核算·同版本</a></dd></div>
          </ul>
          <p className="rp-muted">三页若对不上，先查期间是否一致，再查是否含在制——顺序反了会白找一天。</p>
          <p className="rp-muted">与成本页的关系要说清：成本页按<b>工单 / 材料原子</b>核算（100 kg 级的用途链），这里按<b>月</b>合计；两边用同一标准成本 V3 版本，但月度总额要等成本发布后再对一次，不能拿本页数直接当成本页的分母。</p>
          <p className="rp-formula" style={{marginTop: 4}}>本页主料净耗 <b>253 吨</b>（6063 101.9 + 6061 65.7 + 6005 49.3 + 6060 23.0 + 7005 13.1）；其中 6063、6061 与材料差异页的「实际用量」逐一对齐，产出 216.3 吨、成品率 85.5% 与流转平衡表、材质统计同一组数。</p>
        </div>

        <details className="rp-fold" open>
          <summary>这页不能干什么</summary>
          <ul>
            <li><strong>不改单据</strong><span>消耗来自已过账领退料，改数去领料页。</span></li>
            <li><strong>不做分摊</strong><span>部门间分摊在成本页，这里只出本部门直接消耗。</span></li>
            <li><strong>不修数</strong><span>老系统允许"按标准合计修正"，新系统不允许手改报表。</span></li>
          </ul>
        </details>
      </aside>
    </div>
  </div>;
}
