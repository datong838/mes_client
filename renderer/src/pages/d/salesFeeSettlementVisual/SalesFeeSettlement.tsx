// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useMemo, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import Pager from '../../../components/visualShared/Pager';
import '../../../components/visualShared/reportPage.css';
import '../jobSystemVisual/jobSystem.css';
import SendToStats from '../../../components/visualShared/SendToStats';

// 业务费用结算：按业务员算提成，是发钱依据，也进毛利。
// 关键口径两处，页面上必须写明白：
//   基数——新客户首年按「发货额」（要冲量），老客户按「回款额」（防压货拿提成）；
//   利息——超账期未回款部分按 0.05%/天 从提成里冲减，天数按账期到期日到统计日算。
// 只出「应结」，不代发工资：工资在工资页，两边不合并。
const PEOPLE = [
  {id: 'SP-01', name: '张伟', region: '华东', level: '资深', old: true, shipped: 3286000, paid: 3012000, overdue: 86000, overdueDays: 34, rate: 0.010, settled: 27000, state: 'calculated'},
  {id: 'SP-02', name: '李娜', region: '华南', level: '普通', old: false, shipped: 2486000, paid: 1980000, overdue: 0, overdueDays: 0, rate: 0.008, settled: 18000, state: 'calculated'},
  {id: 'SP-03', name: '王强', region: '大客户', level: '经理', old: true, shipped: 2860000, paid: 1842000, overdue: 120000, overdueDays: 62, rate: 0.012, settled: 18384, state: 'approved'},
  {id: 'SP-04', name: '陈静', region: '西南', level: '普通', old: true, shipped: 1180000, paid: 964000, overdue: 0, overdueDays: 0, rate: 0.009, settled: 8676, state: 'settled'},
  {id: 'SP-05', name: '刘洋', region: '华中', level: '普通', old: false, shipped: 620000, paid: 386000, overdue: 0, overdueDays: 0, rate: 0.008, settled: 0, state: 'draft'},
];

const STATE = {draft: ['草稿', 'is-wait'], calculated: ['已计算', 'is-run'], approved: ['已批准', 'is-run'], settled: ['已结算', 'is-ok']};
const PAGE_SIZE = 10;
const yuan = v => `¥${Math.round(v).toLocaleString('zh-CN')}`;
const wan = v => `${(v / 10000).toFixed(2)} 万`;

// 基数与利息：政策定的两条规则，页面只执行不解释权。
const calc = p => {
  const base = p.old ? p.paid : p.shipped;
  const gross = base * p.rate;
  const interest = p.overdue * 0.0005 * p.overdueDays;
  const net = gross - interest;
  return {base, gross, interest, net, gap: net - p.settled};
};

export default function SalesFeeSettlement() {
  const [scope, setScope] = useWorkspaceState('sfs.scope.v1', 'all');
  const [period, setPeriod] = useWorkspaceState('sfs.period.v1', '2026-11');
  const [selected, setSelected] = useWorkspaceState('sfs.sel.v1', 'SP-01');
  const [page, setPage] = useWorkspaceState('sfs.page.v1', 1);
  const [states, setStates] = useState({});
  const [msg, setMsg] = useState('');

  const all = useMemo(() => PEOPLE.map(p => ({...p, state: states[p.id] || p.state, ...calc(p)})), [states]);
  const rows = scope === 'mine' ? all.filter(p => p.id === 'SP-01') : all;
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const shown = rows.slice((Math.min(page, pages) - 1) * PAGE_SIZE, Math.min(page, pages) * PAGE_SIZE);
  const current = all.find(p => p.id === selected) || all[0];

  const totalNet = all.reduce((s, p) => s + p.net, 0);
  const totalGap = all.reduce((s, p) => s + p.gap, 0);
  const pending = all.filter(p => p.state === 'calculated').length;

  const settle = p => {
    if (p.state !== 'approved') { setMsg(`${p.name} 当前是「${STATE[p.state][0]}」，只有已批准才能结算；先走批准。`); return; }
    setStates({...states, [p.id]: 'settled'});
    setMsg(`${p.name} 已结算 ${yuan(p.net)}（${period}），差额 ${yuan(p.gap)} 结清。结算单已生成，导出给财务即可。`);
  };

  return <div className="rp">
    <header className="rp-head">
      <div>
        <p className="eyebrow">FN-05 · 业务费</p>
        <h1>业务费用结算</h1>
        <p className="rp-sub">按业务员算这一期该拿多少。<b>基数分两种</b>：新客户首年按发货额（要冲量），老客户按回款额（防压货拿提成）；<b>超账期要计息</b>，从提成里冲减。这里只出「应结」，不代发工资。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="结算概况">
        <div><span>应结合计</span><strong>{yuan(totalNet)}</strong><small>{period} · {all.length} 人</small></div>
        <div><span>未结差额</span><strong>{yuan(totalGap)}</strong><small>应结 − 已结</small></div>
        <div><span>待批准</span><strong>{pending} 人</strong><small>批准后才能结算</small></div>
        <div><span>政策版本</span><strong>V4</strong><small>2026-07-01 生效</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <div className="rp-chips" role="group" aria-label="范围">
        <button type="button" className="rp-chip" aria-pressed={scope === 'all'} onClick={() => { setScope('all'); setPage(1); }}>所有业务员<strong>{all.length}</strong></button>
        <button type="button" className="rp-chip" aria-pressed={scope === 'mine'} onClick={() => { setScope('mine'); setPage(1); }}>只看我（张伟）<strong>1</strong></button>
      </div>
      <label className="rp-select">期间
        <select value={period} onChange={e => { setPeriod(e.target.value); setPage(1); }}>
          <option>2026-11</option><option>2026-10</option><option>2026-09</option>
        </select>
      </label>
      <SendToStats page="业务费用结算" source="应收结算" label={period + " · " + (scope === "mine" ? "只看我" : "所有业务员")} />
      <span className="rp-muted">费率来自《业务费政策 V4》，不同级别不同费率；页面只回显，不允许逐人改。</span>
    </div>

    {msg && <p className="rp-warn" role="status">{msg}</p>}

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          <table className="rp-table">
            <colgroup><col style={{width: '14%'}} /><col style={{width: '12%'}} /><col style={{width: '13%'}} /><col style={{width: '8%'}} /><col style={{width: '13%'}} /><col style={{width: '11%'}} /><col style={{width: '12%'}} /><col style={{width: '9%'}} /><col style={{width: '8%'}} /></colgroup>
            <thead><tr><th>业务员</th><th>计费基数</th><th>基数金额</th><th>费率</th><th>应结</th><th>已结</th><th>差额</th><th>利息冲减</th><th>状态</th></tr></thead>
            <tbody>{shown.map(p => <tr key={p.id} className={p.id === current.id ? 'is-selected' : ''}>
              <td><button type="button" className="rp-key" onClick={() => setSelected(p.id)}>{p.name}</button><span className="rp-muted"> {p.level}</span></td>
              <td>{p.old ? '回款额' : '发货额'}<span className="rp-muted"> {p.old ? '老客户' : '新客户'}</span></td>
              <td className="is-num">{wan(p.base)}</td>
              <td className="is-num">{(p.rate * 100).toFixed(1)}%</td>
              <td className="is-num">{yuan(p.net)}</td>
              <td className="is-num">{yuan(p.settled)}</td>
              <td className={`is-num ${p.gap > 0 ? 'is-pos' : ''}`}>{yuan(p.gap)}</td>
              <td className={`is-num ${p.interest ? 'is-neg' : ''}`}>{p.interest ? `−${yuan(p.interest)}` : '—'}</td>
              <td><span className={`rp-tag ${STATE[p.state][1]}`}>{STATE[p.state][0]}</span></td>
            </tr>)}</tbody>
          </table>
        </div>
        <Pager page={Math.min(page, pages)} pages={pages} total={rows.length} size={PAGE_SIZE} onChange={setPage} />
        <p className="rp-muted">应结 = 基数 × 费率 − 超期利息；差额 = 应结 − 已结。已结是财务实付，不是上次计算结果——两者不一致才是要追的。</p>
      </section>

      <aside className="rp-detail" aria-label="业务员结算明细">
        <header className="rp-detail-head"><small>{period} · {current.region}</small><strong>{current.name} · {yuan(current.net)}</strong></header>
        <dl className="rp-facts">
          <div><dt>计费基数</dt><dd>{current.old ? '回款额' : '发货额'}（{current.old ? '老客户' : '新客户首年'}）</dd></div>
          <div><dt>基数金额</dt><dd>{yuan(current.base)}</dd></div>
          <div><dt>费率</dt><dd>{(current.rate * 100).toFixed(1)}%（V4 · {current.level}）</dd></div>
          <div><dt>应结（税前）</dt><dd>{yuan(current.gross)}</dd></div>
          <div><dt>利息冲减</dt><dd>{current.interest ? `−${yuan(current.interest)}` : '无超期'}</dd></div>
          <div><dt>已结</dt><dd>{yuan(current.settled)}</dd></div>
          <div><dt>差额</dt><dd>{yuan(current.gap)}</dd></div>
        </dl>

        {current.interest > 0 && <div className="rp-block">
          <p className="rp-block-head"><strong>利息怎么来的</strong><small>公示口径</small></p>
          <p className="rp-formula">超期未回款 <b>{yuan(current.overdue)}</b> × 0.05%/天 × <b>{current.overdueDays}</b> 天（账期到期日至 {period} 末）。利息只冲减，不额外罚——罚息在合同条款，不在这里。</p>
        </div>}

        <div className="rp-block">
          <p className="rp-block-head"><strong>基数由哪些单构成</strong><small>可下钻</small></p>
          <ul className="rp-facts" style={{border: 0, padding: 0}}>
            <div><dt>发货单</dt><dd>{current.old ? '12 张' : '8 张'} · 见发货页</dd></div>
            <div><dt>回款单</dt><dd>{current.old ? '9 笔' : '3 笔'} · 见收款页</dd></div>
            <div><dt>退货冲减</dt><dd>{current.old ? '−¥18,600' : '—'}</dd></div>
            <div><dt>基数净额</dt><dd>{yuan(current.base)}</dd></div>
          </ul>
        </div>

        <div className="js-actions">
          <button type="button" className="js-btn is-primary" onClick={() => settle(current)} disabled={current.state === 'settled'}>结算</button>
          <button type="button" className="js-btn" onClick={() => setMsg(`${current.name} 的结算单已导出（${period} 业务费用结算单，含基数构成与利息明细）。`)}>导出结算单</button>
          <button type="button" className="js-btn" disabled={current.state !== 'calculated'} title={current.state === 'calculated' ? '提交后进入待批准' : '只有已计算可提交批准'} onClick={() => { setStates({...states, [current.id]: 'approved'}); setMsg(`${current.name} 已提交批准，批准后才可结算。`); }}>提交批准</button>
        </div>
        <p className="rp-muted">结算后只读，更正走贷项单；金额不改订单、不改客户应收——这里算的是业务员应得，不是客户欠款。</p>

        <details className="rp-fold" open>
          <summary>与工资的关系</summary>
          <ul>
            <li><strong>分开算</strong><span>这里只出应结，工资页按「业务费」项引用，不重复计。</span></li>
            <li><strong>不扣社保个税</strong><span>税前应结，代扣在工资页。</span></li>
            <li><strong>费率可追版本</strong><span>2026-07 前按 V3，历史期不重算。</span></li>
          </ul>
        </details>
      </aside>
    </div>
  </div>;
}
