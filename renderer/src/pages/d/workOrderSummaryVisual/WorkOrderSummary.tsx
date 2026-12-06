// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useMemo, useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const CheckCircle=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M5.2 8.2l2 2 3.8-4"/></svg>;
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;;
import Pager from '../../../components/visualShared/Pager';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './workOrderSummary.css';

// 作业令汇总：老系统按批号汇总打流转卡；这里一屏看全厂作业令，点开看单张的工序流转。
const ROWS_RAW = [
  {mo: 'MO-2026-041', order: 'XS-2026-041', customer: '华辰建材', product: '6063 型材 6m', qty: 1200, unit: '支', due: '2026-11-24', shop: '挤压', done: 780, ops: [['挤压', 'EX-01', 1200, 780], ['氧化', 'OX-01', 1200, 0], ['包装', 'PK-01', 1200, 0]], state: '在制'},
  {mo: 'MO-2026-042', order: 'XS-2026-042', customer: '华辰建材', product: '6063 型材 6m', qty: 900, unit: '支', due: '2026-11-22', shop: '挤压', done: 900, ops: [['挤压', 'EX-02', 900, 900], ['氧化', 'OX-01', 900, 900], ['包装', 'PK-01', 900, 620]], state: '在制'},
  {mo: 'MO-2026-043', order: 'XS-2026-043', customer: '金鹏门窗', product: '6063 型材 6m', qty: 640, unit: '支', due: '2026-11-21', shop: '挤压', done: 640, ops: [['挤压', 'EX-03', 640, 640], ['氧化', 'OX-02', 640, 640], ['包装', 'PK-02', 640, 640]], state: '已完工'},
  {mo: 'MO-2026-044', order: 'XS-2026-044', customer: '金鹏门窗', product: '6063 型材 6m', qty: 1500, unit: '支', due: '2026-11-20', shop: '挤压', done: 920, ops: [['挤压', 'EX-01', 1500, 920], ['氧化', 'OX-01', 1500, 0], ['包装', 'PK-01', 1500, 0]], state: '逾期风险'},
  {mo: 'MO-2026-045', order: 'XS-2026-045', customer: '华辰建材', product: '6005 型材 6.5m', qty: 480, unit: '支', due: '2026-11-26', shop: '挤压', done: 480, ops: [['挤压', 'EX-02', 480, 480], ['氧化', 'OX-02', 480, 300], ['包装', 'PK-01', 480, 0]], state: '在制'},
  {mo: 'MO-2026-046', order: 'XS-2026-046', customer: '明远幕墙', product: '6005 型材 6.5m', qty: 300, unit: '支', due: '2026-11-28', shop: '挤压', done: 0, ops: [['挤压', 'EX-03', 300, 0], ['氧化', 'OX-01', 300, 0], ['包装', 'PK-02', 300, 0]], state: '已排产'},
  {mo: 'MO-2026-047', order: 'XS-2026-047', customer: '明远幕墙', product: '6061 型材 6m', qty: 260, unit: '支', due: '2026-11-25', shop: '挤压', done: 180, ops: [['挤压', 'EX-01', 260, 180], ['氧化', 'OX-01', 260, 0], ['包装', 'PK-01', 260, 0]], state: '在制'},
  {mo: 'MO-2026-048', order: 'XS-2026-048', customer: '恒达铝业', product: '6061 型材 6m', qty: 420, unit: '支', due: '2026-11-29', shop: '挤压', done: 0, ops: [['挤压', 'EX-02', 420, 0], ['氧化', 'OX-02', 420, 0], ['包装', 'PK-01', 420, 0]], state: '已排产'},
  {mo: 'MO-2026-049', order: 'XS-2026-049', customer: '明远幕墙', product: '6061 型材 6m', qty: 360, unit: '支', due: '2026-11-23', shop: '喷涂', done: 360, ops: [['挤压', 'EX-03', 360, 360], ['喷涂', 'PT-01', 360, 360], ['包装', 'PK-02', 360, 200]], state: '在制'},
  {mo: 'MO-2026-050', order: 'XS-2026-050', customer: '金鹏门窗', product: '6063 型材 6m', qty: 800, unit: '支', due: '2026-11-30', shop: '挤压', done: 0, ops: [['挤压', 'EX-01', 800, 0], ['氧化', 'OX-01', 800, 0], ['包装', 'PK-01', 800, 0]], state: '已排产'},
  {mo: 'MO-2026-051', order: 'XS-2026-051', customer: '恒达铝业', product: '6063 型材 6m', qty: 540, unit: '支', due: '2026-11-27', shop: '喷涂', done: 540, ops: [['挤压', 'EX-02', 540, 540], ['喷涂', 'PT-02', 540, 540], ['包装', 'PK-01', 540, 540]], state: '已完工'},
  {mo: 'MO-2026-052', order: 'XS-2026-052', customer: '恒达铝业', product: '6063 型材 6m', qty: 660, unit: '支', due: '2026-11-19', shop: '氧化', done: 400, ops: [['挤压', 'EX-03', 660, 660], ['氧化', 'OX-01', 660, 400], ['包装', 'PK-02', 660, 0]], state: '逾期风险'},
  {mo: 'MO-2026-053', order: 'XS-2026-053', customer: '金鹏门窗', product: '6061 型材 6m', qty: 300, unit: '支', due: '2026-12-02', shop: '挤压', done: 0, ops: [['挤压', 'EX-01', 300, 0], ['氧化', 'OX-02', 300, 0], ['包装', 'PK-01', 300, 0]], state: '已排产'},
  {mo: 'MO-2026-054', order: 'XS-2026-054', customer: '华辰建材', product: '6063 型材 6m', qty: 1000, unit: '支', due: '2026-12-03', shop: '挤压', done: 120, ops: [['挤压', 'EX-02', 1000, 120], ['氧化', 'OX-01', 1000, 0], ['包装', 'PK-02', 1000, 0]], state: '在制'},
  {mo: 'MO-2026-055', order: 'XS-2026-055', customer: '明远幕墙', product: '6005 型材 6.5m', qty: 240, unit: '支', due: '2026-12-05', shop: '挤压', done: 0, ops: [['挤压', 'EX-03', 240, 0], ['氧化', 'OX-02', 240, 0], ['包装', 'PK-01', 240, 0]], state: '已排产'},
  {mo: 'MO-2026-056', order: 'XS-2026-056', customer: '恒达铝业', product: '6061 型材 6m', qty: 720, unit: '支', due: '2026-12-01', shop: '挤压', done: 720, ops: [['挤压', 'EX-01', 720, 720], ['氧化', 'OX-01', 720, 720], ['包装', 'PK-01', 720, 480]], state: '在制'},
  {mo: 'MO-2026-057', order: 'XS-2026-057', customer: '金鹏门窗', product: '6063 型材 6m', qty: 380, unit: '支', due: '2026-12-06', shop: '喷涂', done: 0, ops: [['挤压', 'EX-02', 380, 0], ['喷涂', 'PT-01', 380, 0], ['包装', 'PK-02', 380, 0]], state: '已排产'},
  {mo: 'MO-2026-058', order: 'XS-2026-058', customer: '华辰建材', product: '6063 型材 6m', qty: 560, unit: '支', due: '2026-12-04', shop: '氧化', done: 560, ops: [['挤压', 'EX-03', 560, 560], ['氧化', 'OX-01', 560, 560], ['包装', 'PK-01', 560, 560]], state: '已完工'},
  {mo: 'MO-2026-059', order: 'XS-2026-059', customer: '明远幕墙', product: '6061 型材 6m', qty: 440, unit: '支', due: '2026-12-07', shop: '挤压', done: 0, ops: [['挤压', 'EX-01', 440, 0], ['氧化', 'OX-02', 440, 0], ['包装', 'PK-02', 440, 0]], state: '已排产'},
  {mo: 'MO-2026-060', order: 'XS-2026-060', customer: '恒达铝业', product: '6063 型材 6m', qty: 880, unit: '支', due: '2026-11-18', shop: '挤压', done: 880, ops: [['挤压', 'EX-02', 880, 880], ['氧化', 'OX-01', 880, 880], ['包装', 'PK-01', 880, 300]], state: '逾期风险'},
  {mo: 'MO-2026-061', order: 'XS-2026-061', customer: '金鹏门窗', product: '6063 型材 6m', qty: 320, unit: '支', due: '2026-12-08', shop: '挤压', done: 0, ops: [['挤压', 'EX-03', 320, 0], ['氧化', 'OX-01', 320, 0], ['包装', 'PK-01', 320, 0]], state: '已排产'},
  {mo: 'MO-2026-062', order: 'XS-2026-062', customer: '华辰建材', product: '6005 型材 6.5m', qty: 260, unit: '支', due: '2026-12-09', shop: '挤压', done: 0, ops: [['挤压', 'EX-01', 260, 0], ['氧化', 'OX-02', 260, 0], ['包装', 'PK-02', 260, 0]], state: '已排产'},
  {mo: 'MO-2026-063', order: 'XS-2026-063', customer: '明远幕墙', product: '6063 型材 6m', qty: 600, unit: '支', due: '2026-12-10', shop: '喷涂', done: 600, ops: [['挤压', 'EX-02', 600, 600], ['喷涂', 'PT-02', 600, 600], ['包装', 'PK-01', 600, 450]], state: '在制'},
  {mo: 'MO-2026-064', order: 'XS-2026-064', customer: '恒达铝业', product: '6061 型材 6m', qty: 360, unit: '支', due: '2026-12-11', shop: '挤压', done: 0, ops: [['挤压', 'EX-03', 360, 0], ['氧化', 'OX-01', 360, 0], ['包装', 'PK-01', 360, 0]], state: '已排产'},
  {mo: 'MO-2026-065', order: 'XS-2026-065', customer: '金鹏门窗', product: '6063 型材 6m', qty: 720, unit: '支', due: '2026-12-12', shop: '氧化', done: 720, ops: [['挤压', 'EX-01', 720, 720], ['氧化', 'OX-02', 720, 720], ['包装', 'PK-01', 720, 720]], state: '已完工'},
  {mo: 'MO-2026-066', order: 'XS-2026-066', customer: '华辰建材', product: '6063 型材 6m', qty: 480, unit: '支', due: '2026-12-13', shop: '挤压', done: 0, ops: [['挤压', 'EX-02', 480, 0], ['氧化', 'OX-01', 480, 0], ['包装', 'PK-02', 480, 0]], state: '已排产'},
];

// 欠料与质检是老系统这张表的两根柱子：欠料决定"今天能不能开"，质检决定"能不能交"。
// 只汇总这两件事，改它们分别去领料页与检验页——汇总页不下判断。
const LACK = {
  'MO-2026-044': '缺棒 1.8 吨（6063 φ120）',
  'MO-2026-052': '缺氧化挂具 2 挂',
  'MO-2026-054': '缺棒 2.4 吨（6063 φ120）',
  'MO-2026-060': '缺喷涂粉 40 kg',
};
const QC = {
  'MO-2026-042': '合格', 'MO-2026-043': '合格', 'MO-2026-045': '待检', 'MO-2026-049': '合格',
  'MO-2026-051': '合格', 'MO-2026-052': '待检', 'MO-2026-056': '待检', 'MO-2026-058': '不合格',
  'MO-2026-060': '待检', 'MO-2026-063': '合格', 'MO-2026-065': '合格',
};
const WO = ROWS_RAW.map(r => ({...r, lack: LACK[r.mo] || null, qc: QC[r.mo] || '未检'}));

const tone = s => (s === '已完工' ? 'ok' : s === '逾期风险' ? 'bad' : s === '在制' ? 'run' : 'wait');
const PAGE = 10;

export default function WorkOrderSummary() {
  const [state, setState] = useWorkspaceState('wo.state.v1', '全部');
  const [shop, setShop] = useWorkspaceState('wo.shop.v1', '全部');
  const [keyword, setKeyword] = useWorkspaceState('wo.kw.v1', '');
  const [selected, setSelected] = useWorkspaceState('wo.sel.v1', 'MO-2026-041');
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState('');

  const shops = [...new Set(WO.map(r => r.shop))];
  const filtered = useMemo(() => WO.filter(r => {
    if (state === '有欠料' ? !r.lack : state === '待检' ? r.qc !== '待检' : state !== '全部' && r.state !== state) return false;
    if (shop !== '全部' && r.shop !== shop) return false;
    const kw = keyword.trim().toLowerCase();
    if (kw && ![r.mo, r.order, r.customer, r.product].join(' ').toLowerCase().includes(kw)) return false;
    return true;
  }), [state, shop, keyword]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const pageNo = Math.min(page, pages);
  const visible = filtered.slice((pageNo - 1) * PAGE, pageNo * PAGE);
  const current = WO.find(r => r.mo === selected) || ROWS[0];
  const sum = {
    total: WO.length,
    run: WO.filter(r => r.state === '在制').length,
    done: WO.filter(r => r.state === '已完工').length,
    risk: WO.filter(r => r.state === '逾期风险').length,
    lack: WO.filter(r => r.lack).length,
    pending: WO.filter(r => r.qc === '待检').length,
    lack: WO.filter(r => r.lack).length,
    pending: WO.filter(r => r.qc === '待检').length,
  };

  const printCard = () => setToast(`已生成 ${current.mo} 流转卡（按批号汇总，含 ${current.ops.length} 道工序）；打印走受控输出`);

  return <div className="wo">
    <header className="wo-head">
      <div>
        <p className="eyebrow">PR-02 · 生产执行</p>
        <h1>作业令汇总</h1>
        <p className="wo-sub">一屏看全厂作业令：批号、订单、交期、车间、工序进度与完成量。老系统按批号汇总再用 QuickReport 打流转卡，这里把「看」和「打」分开：看在本页，打印走受控输出。</p>
      </div>
      <div className="wo-sum" role="group" aria-label="作业令概况">
        <div><span>作业令</span><strong>{sum.total}</strong><small>按批号，一单一令</small></div>
        <div><span>在制</span><strong>{sum.run}</strong><small>已开工未完工</small></div>
        <div><span>已完工</span><strong>{sum.done}</strong><small>可转入成品期初</small></div>
        <div><span>欠料 / 待检</span><strong>{sum.lack} / {sum.pending}</strong><small>欠料开不了，待检交不了</small></div>
      </div>
    </header>

    <div className="wo-layout">
      <section className="wo-list">
        <div className="wo-bar">
          <div className="wo-chips" role="group" aria-label="按状态筛选">
            {['全部', '已排产', '在制', '已完工', '逾期风险', '有欠料', '待检'].map(s => <button type="button" key={s} className="wo-chip" aria-pressed={state === s}
              onClick={() => { setState(s); setPage(1); }}>{s}<strong>{s === '全部' ? WO.length : s === '有欠料' ? WO.filter(r => r.lack).length : s === '待检' ? WO.filter(r => r.qc === '待检').length : WO.filter(r => r.state === s).length}</strong></button>)}
          </div>
          <label className="wo-select">车间
            <select value={shop} onChange={e => { setShop(e.target.value); setPage(1); }}>
              <option>全部</option>{shops.map(s => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label className="wo-search">查批号 / 订单 / 客户
            <input value={keyword} onChange={e => { setKeyword(e.target.value); setPage(1); }} placeholder="如 MO-2026-041、华辰" />
          </label>
        </div>

        <div className="wo-scroll">
          <table className="wo-table">
            <colgroup><col style={{width: '12%'}} /><col style={{width: '12%'}} /><col style={{width: '9%'}} /><col style={{width: '15%'}} /><col style={{width: '10%'}} /><col style={{width: '6%'}} /><col style={{width: '11%'}} /><col style={{width: '7%'}} /><col style={{width: '6%'}} /><col style={{width: '12%'}} /></colgroup>
            <thead><tr><th>作业令</th><th>订单</th><th>客户</th><th>产品</th><th>交期</th><th>车间</th><th>完成 / 计划</th><th>欠料</th><th>质检</th><th>状态</th></tr></thead>
            <tbody>{visible.map(r => <tr key={r.mo} className={r.mo === current.mo ? 'is-selected' : ''}>
              <td><button type="button" className="wo-key" onClick={() => setSelected(r.mo)}>{r.mo}</button></td>
              <td>{r.order}</td>
              <td>{r.customer}</td>
              <td>{r.product}</td>
              <td>{r.due}</td>
              <td>{r.shop}</td>
              <td className="is-num">{r.done} / {r.qty}</td>
              <td>{r.lack ? <span className="wo-lack" title={r.lack}>缺料</span> : <span className="wo-muted">齐</span>}</td>
              <td><span className={`wo-qc is-${r.qc === '合格' ? 'ok' : r.qc === '不合格' ? 'bad' : r.qc === '待检' ? 'wait' : 'none'}`}>{r.qc}</span></td>
              <td><span className={`wo-badge is-${tone(r.state)}`}>{r.state}</span></td>
            </tr>)}</tbody>
          </table>
          {!visible.length && <p className="empty-state">当前筛选没有作业令，<button type="button" className="link" onClick={() => { setState('全部'); setShop('全部'); setKeyword(''); }}>清除筛选</button></p>}
        </div>
        <Pager page={pageNo} pages={pages} total={filtered.length} size={PAGE} unit="张" label="作业令分页" onChange={setPage} />
        <p className="wo-count">共 {filtered.length} 张 · 本页 {visible.length} 张</p>
      </section>

      <aside className="wo-detail" aria-label="作业令详情">
        <header className="wo-detail-head">
          <div><small>{current.customer} · {current.product}</small><strong>{current.mo}</strong></div>
          <span className={`wo-badge is-${tone(current.state)}`}>{current.state}</span>
        </header>
        <dl className="wo-facts">
          <div><dt>订单</dt><dd>{current.order}</dd></div>
          <div><dt>数量</dt><dd>{current.qty} {current.unit}</dd></div>
          <div><dt>交期</dt><dd>{current.due}</dd></div>
          <div><dt>主车间</dt><dd>{current.shop}</dd></div>
          <div><dt>完成</dt><dd>{current.done} / {current.qty}（{Math.round(current.done / current.qty * 100)}%）</dd></div>
        </dl>

        <div className="wo-block">
          <p className="wo-block-head"><strong>工序流转</strong><small>按工序看设备与完成量</small></p>
          <ul className="wo-ops">{current.ops.map(([op, eq, plan, done]) => <li key={op}>
            <span className="wo-op-name">{op}<small>{eq}</small></span>
            <span className="wo-op-bar"><i style={{width: `${Math.round(done / plan * 100)}%`}} /></span>
            <em>{done} / {plan}</em>
          </li>)}</ul>
        </div>

        <div className="wo-block">
          <p className="wo-block-head"><strong>欠料与质检</strong><small>开得了 / 交得了</small></p>
          <ul className="wo-facts" style={{border: 0, padding: 0}}>
            <div><dt>欠料</dt><dd>{current.lack ? <span className="is-neg">{current.lack}</span> : '齐套'}</dd></div>
            <div><dt>质检状态</dt><dd>{current.qc}</dd></div>
            <div><dt>末道工序</dt><dd>{current.ops.at(-1)?.[0]} · 完成 {current.ops.at(-1)?.[3]} / {current.ops.at(-1)?.[2]}</dd></div>
            <div><dt>质检记录</dt><dd><a className="rp-link" href="#inspection">去检验任务看结果</a></dd></div>
            <div><dt>补料</dt><dd><a className="rp-link" href="#inventory">领料/补料</a></dd></div>
          </ul>
          {current.lack && <p className="wo-warn" style={{margin:'6px 0 0'}}><Warning size={15} />{current.lack}：欠料未清不开工；本条只提示，补料走领料页。</p>}
          {current.qc === '不合格' && <p className="wo-warn" style={{margin:'6px 0 0'}}><Warning size={15} />质检不合格：不得入成品库，处置走不合格品流程。</p>}
        </div>

        <div className="wo-actions">
          <button type="button" className="button wo-btn" onClick={printCard}>打印流转卡</button>
          <button type="button" className="button wo-btn" onClick={() => setToast(`已导出 ${filtered.length} 张作业令汇总（当前筛选口径）`)}>导出汇总</button>
        </div>
        <p className="wo-warn"><Warning size={15} />逾期风险按「交期早于 2026-11-20 且未完工」判定，不含已批准延期的单。</p>

        <details className="wo-fold">
          <summary>数据从哪来</summary>
          <ul>
            <li><strong>作业令</strong><span>由已确认订单分解产生，一单一令，批号即作业令号。</span></li>
            <li><strong>完成量</strong><span>来自报工的实际产出；未报工不按 0 计，显示为 0 / 计划 仅表示尚未开工。</span></li>
            <li><strong>打印</strong><span>流转卡走受控输出模板，本页只触发不定义格式。</span></li>
          </ul>
        </details>
        <details className="wo-fold">
          <summary>这页不能干什么</summary>
          <ul>
            <li><strong>不改排程</strong><span>调顺序、换设备去排程台 `#planning`。</span></li>
            <li><strong>不报工</strong><span>完成量只读，报工在生产报工页。</span></li>
            <li><strong>不改交期</strong><span>交期变更走订单交期变更草稿，不在这里改。</span></li>
          </ul>
        </details>
      </aside>
    </div>

    {toast && <div className="wo-toast" role="status"><CheckCircle size={16} />{toast}<button type="button" onClick={() => setToast('')}>知道了</button></div>}
  </div>;
}
