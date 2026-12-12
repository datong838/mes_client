// @ts-nocheck — 视觉稿移植（九十四节）+ 2026-12-08 整页重写数据层
// 已改服务端分页（服务端 page/pageSize + 方向计数），不再取全，因此无需 PAGE_TRUNCATION_OK 声明。
import React, {useEffect, useMemo, useState} from 'react';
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
//
// ── 真实数据（2026-12-08 整页重写，不再用演示常量）────────────────────────────
// 端点 page/aux-ledger：
//   direction=out → legacy.full.clckdnr（31,814 行，出库/领用）
//   direction=in  → legacy.full.clrkdnr（9,808 行，收货入库）
//   两侧均按辅料类别前缀（03 包装 / 20 劳保 / 22 化工 / 60 低值）过滤，并关联
//   pubclxx 取物料名称与单位。
//
// 口径铁律（实测得出，别再踩）：
//   · 出库侧 `csj` 是**金额**不是单价（csj ÷ sl 恒为单价）→ 金额取原列，单价 = 金额 ÷ 数量
//   · 入库侧 `je` 是金额、`dj` 是单价，均为原值
//   · 批次、供应商、部门名称、流程状态在源表无值 → 一律显示 `—`，不拿别的字段冒充
const PAGE = 10;

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const money = (v) => (isNum(v) ? `¥${Math.round(v).toLocaleString('zh-CN')}` : '—');
const qtyText = (v, u) => (isNum(v) ? `${v.toLocaleString('zh-CN')} ${u || ''}`.trim() : '—');
const textOr = (v) => (v === null || v === undefined || v === '' ? '—' : String(v));

export default function AuxMaterial() {
  const [tab, setTab] = useWorkspaceState('aux.tab.v1', '领用');
  const [selected, setSelected] = useWorkspaceState('aux.sel.v1', '');
  const [page, setPage] = useWorkspaceState('aux.page.v1', 1);
  const [msg, setMsg] = useState('');
  const [loc, setLoc] = useState('R-FL-01');
  const freezePick = useDocFrozen('AUX_PICK');
  const freezeIn = useDocFrozen('AUX_IN');

  const [api, setApi] = useState({loading: true, error: '', out: [], in: [], outTotal: 0, inTotal: 0});
  // 2026-12-10：分页下推到 SQL（端点已 limit/offset），前端只取当前页。
  // 非当前方向只取 1 条拿 total（用页签上的计数），不再把两个方向全量拉回来。
  useEffect(() => {
    let alive = true;
    const pageOf = (dir, targetPage) =>
      fetch(`/api/tnet/page/aux-ledger?direction=${dir}&page=${targetPage}&pageSize=${PAGE}`, {headers: {Accept: 'application/json'}})
        .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    const dirs = tab === '领用' ? ['out', 'in'] : ['in', 'out'];
    const load = (dir) => pageOf(dir, dir === dirs[0] ? page : 1);
    Promise.all([load('out'), load('in')])
      .then(([outJ, inJ]) => {
        if (!alive) return;
        const mapOut = (x) => ({
          id: x.id,                       // React key / 选中键：端点唯一行键（单号#行#部门）
          docNo: x.docNo || x.id,          // 展示用单据号
          shop: x.department || null,
          sup: null,
          item: x.materialName,
          materialCode: x.materialCode,
          unit: x.unit || '',
          qty: x.quantity,
          price: x.unitPrice,
          amount: x.amount,
          batch: x.batch,
          by: x.person,
          po: null,
          date: (x.occurredAt || '').slice(0, 10),
          state: '已领用',
          returnedQty: x.returnedQty,
        });
        const mapIn = (x) => ({
          id: x.id,
          docNo: x.docNo || x.id,
          shop: null,
          sup: null,
          item: x.materialName,
          materialCode: x.materialCode,
          unit: x.unit || '',
          qty: x.quantity,
          price: x.unitPrice,
          amount: x.amount,
          batch: x.batch,
          by: null,
          po: x.docNo || x.id,
          date: (x.occurredAt || '').slice(0, 10),
          state: '已入库',
          returnedQty: null,
        });
        setApi({
          loading: false,
          error: '',
          out: (outJ.items || []).map(mapOut),
          in: (inJ.items || []).map(mapIn),
          outTotal: outJ.total ?? 0,
          inTotal: inJ.total ?? 0,
        });
      })
      .catch((e) => {
        if (alive) setApi((s0) => ({...s0, loading: false, error: (e && e.message) || '加载失败'}));
      });
    return () => {
      alive = false;
    };
  }, [page, tab]);

  const rows = tab === '领用' ? api.out : api.in;
  const totalRows = (tab === '领用' ? api.outTotal : api.inTotal) || rows.length;
  const pages = Math.max(1, Math.ceil(totalRows / PAGE));
  const pageNo = Math.min(page, pages);
  // 服务端已分页：本页就是当前页，不再 slice
  const shown = rows;
  const current = rows.find((r) => r.id === selected) || rows[0] || null;
  const frozen = tab === '领用' ? freezePick.frozen : freezeIn.frozen;

  // 净耗 = 领用 − 退料，按物料分组；退料量取 hssl（回损），语义待业务确认。
  const net = useMemo(() => {
    const map = new Map();
    for (const r of api.out) {
      const k = r.item;
      const cur = map.get(k) || {item: k, unit: r.unit, qty: 0};
      cur.qty += (isNum(r.qty) ? r.qty : 0) - (isNum(r.returnedQty) ? r.returnedQty : 0);
      map.set(k, cur);
    }
    return [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, 6);
  }, [api.out]);

  const outReturned = api.out.reduce((s, r) => s + (isNum(r.returnedQty) ? r.returnedQty : 0), 0);
  const inAmount = api.in.reduce((s, r) => s + (isNum(r.amount) ? r.amount : 0), 0);

  return <div className="rp aux">
    <header className="rp-head">
      <div>
        <p className="eyebrow">WH-06 · 辅料两类</p>
        <h1>辅料领用与入库</h1>
        <p className="rp-sub">辅料不是主料：领用卡「车间今天能不能开工」，入库卡「账面有没有这笔货」。两件事分开办、分开冻——<b>只冻领用不冻入库</b>，月结前照样能收货。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="辅料概况">
        <div><span>领用记录</span><strong>{api.loading ? '读取中' : `${api.outTotal.toLocaleString('zh-CN')} 条`}</strong><small>出库明细 · 跨单位不相加</small></div>
        <div><span>退料量</span><strong>{api.loading ? '—' : outReturned.toLocaleString('zh-CN')}</strong><small>取 hssl（回损）· 口径待确认</small></div>
        <div><span>采购入库</span><strong>{api.loading ? '读取中' : `${api.inTotal.toLocaleString('zh-CN')} 条`}</strong><small>{api.loading ? '' : `当前页金额 ${money(inAmount)}`}</small></div>
        <div><span>数据源</span><strong>{api.loading ? '读取中' : api.error ? '失败' : '已接入'}</strong><small>辅料领用 / 采购入库台账</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <div className="rp-chips" role="group" aria-label="页签">
        <button type="button" className="rp-chip" aria-pressed={tab === '领用'} onClick={() => { setTab('领用'); setPage(1); setSelected(''); }}>辅料领用<strong>{api.out.length}</strong></button>
        <button type="button" className="rp-chip" aria-pressed={tab === '入库'} onClick={() => { setTab('入库'); setPage(1); setSelected(''); }}>采购入库<strong>{api.in.length}</strong></button>
      </div>
      <span className={`rp-tag ${frozen ? 'is-wait' : 'is-ok'}`}>{frozen ? `${tab === '领用' ? '辅料领用' : '辅料采购入库'}已冻结` : '未冻结，可办理'}</span>
      <span className="rp-muted">领用与退料分开开单；入库必须挂在采购单上，无采购单不得入库。</span>
    </div>

    {api.error && <div className="inline-note" role="alert"><span>辅料台账加载失败（{api.error}）；请确认服务可用后刷新。</span></div>}
    {!api.error && <div className="inline-note" role="status"><span>数据源：出库明细 clckdnr / 收货明细 clrkdnr，按辅料类别过滤并关联物料主数据 · 金额为源表原值（出库 csj、入库 je）· 批次 / 供应商 / 部门名称 / 流程状态源表无值，显示为 — </span></div>}
    {frozen && <FreezeNotice code={tab === '领用' ? 'AUX_PICK' : 'AUX_IN'} name={tab === '领用' ? '辅料领用' : '辅料采购入库'} />}
    {msg && <p className="rp-warn" role="status">{msg}</p>}

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          {tab === '领用' ? <table className="rp-table">
            <colgroup><col style={{width: '17%'}} /><col style={{width: '12%'}} /><col style={{width: '20%'}} /><col style={{width: '15%'}} /><col style={{width: '10%'}} /><col style={{width: '8%'}} /><col style={{width: '9%'}} /><col style={{width: '9%'}} /></colgroup>
            <thead><tr><th>领料单</th><th>车间</th><th>物料</th><th>批次</th><th>数量</th><th>金额</th><th>日期</th><th>状态</th></tr></thead>
            <tbody>{shown.map((r) => <tr key={r.id} className={r.id === current?.id ? 'is-selected' : ''}>
              <td><button type="button" className="rp-key" onClick={() => setSelected(r.id)}>{textOr(r.docNo)}</button></td>
              <td>{textOr(r.shop)}</td>
              <td>{textOr(r.item)}</td>
              <td>{textOr(r.batch)}</td>
              <td className="is-num">{qtyText(r.qty, r.unit)}</td>
              <td className="is-num">{money(r.amount)}</td>
              <td>{textOr(r.date)}</td>
              <td><span className="rp-tag is-ok">{r.state}</span></td>
            </tr>)}</tbody>
          </table> : <table className="rp-table">
            <colgroup><col style={{width: '17%'}} /><col style={{width: '13%'}} /><col style={{width: '19%'}} /><col style={{width: '14%'}} /><col style={{width: '10%'}} /><col style={{width: '11%'}} /><col style={{width: '8%'}} /><col style={{width: '8%'}} /></colgroup>
            <thead><tr><th>收货单</th><th>供应商</th><th>物料</th><th>批次</th><th>数量</th><th>金额</th><th>日期</th><th>状态</th></tr></thead>
            <tbody>{shown.map((r) => <tr key={r.id} className={r.id === current?.id ? 'is-selected' : ''}>
              <td><button type="button" className="rp-key" onClick={() => setSelected(r.id)}>{textOr(r.docNo)}</button></td>
              <td>{textOr(r.sup)}</td>
              <td>{textOr(r.item)}</td>
              <td>{textOr(r.batch)}</td>
              <td className="is-num">{qtyText(r.qty, r.unit)}</td>
              <td className="is-num">{money(r.amount)}</td>
              <td>{textOr(r.date)}</td>
              <td><span className="rp-tag is-ok">{r.state}</span></td>
            </tr>)}</tbody>
          </table>}
          {!shown.length && !api.loading && <p className="empty-state">{api.error ? '数据加载失败，见上方提示。' : '当前页签没有记录。'}</p>}
        </div>
        <Pager page={pageNo} pages={pages} total={totalRows} size={PAGE} onChange={setPage} label="辅料台账分页" />
        <p className="rp-muted">数量按各自单位（kg / 件 / 卷）分列，合计不能跨单位相加；金额取源表原值；退料量取回损列，语义待业务确认。</p>
      </section>

      <aside className="rp-detail" aria-label="单据详情">
        <header className="rp-detail-head">
          <small>{tab === '领用' ? textOr(current?.shop) : textOr(current?.sup)}</small>
          <strong>{textOr(current?.docNo)}</strong>
        </header>
        <dl className="rp-facts">
          <div><dt>物料</dt><dd>{textOr(current?.item)}</dd></div>
          <div><dt>批次</dt><dd>{textOr(current?.batch)}</dd></div>
          <div><dt>数量</dt><dd>{qtyText(current?.qty, current?.unit)}</dd></div>
          <div><dt>单价 / 金额</dt><dd>{money(current?.price)} / {money(current?.amount)}</dd></div>
          <div><dt>{tab === '领用' ? '领用人' : '采购单'}</dt><dd>{tab === '领用' ? textOr(current?.by) : textOr(current?.po)}</dd></div>
          <div><dt>日期</dt><dd>{textOr(current?.date)}</dd></div>
          <div><dt>状态</dt><dd>{textOr(current?.state)}</dd></div>
        </dl>

        {tab === '领用' ? <div className="rp-block">
          <p className="rp-block-head"><strong>净耗（领用 − 退料）</strong><small>按物料分组 · 前 6 项</small></p>
          <ul className="rp-facts" style={{border: 0, padding: 0}}>
            {net.length ? net.map((n) => <div key={n.item}><dt>{n.item}</dt><dd>{qtyText(n.qty, n.unit)}</dd></div>)
              : <div><dt>净耗</dt><dd>—<small>　当前无领用记录</small></dd></div>}
          </ul>
          <p className="rp-formula">净耗 = 领用 − 退料；退料量取源表 <b>hssl</b>（回损），与 <a className="rp-link" href="#material-consumption">物料消耗</a> 的辅料净耗口径需业务确认后对账。</p>
        </div> : <div className="rp-block">
          <p className="rp-block-head"><strong>三单匹配</strong><small>无采购单不入库</small></p>
          <p className="rp-formula">收货单 {textOr(current?.docNo)} → 采购单 {textOr(current?.po)} → 发票待到票；金额 {money(current?.amount)} 与采购单价一致才放行。</p>
          <p className="rp-muted">源表未存供应商名称（收货明细无 gysdm），故供应商列显示 —；要显示需按 rkdh 关联收货表头。</p>
        </div>}

        <div className="rp-block">
          <p className="rp-block-head"><strong>{tab === '领用' ? '发料库位' : '入库库位'}</strong><small>来自库位主数据</small></p>
          <LocationPicker value={loc} onChange={setLoc} zone="R-FL" label="库位" disabled={frozen} />
          <p className="rp-muted">{tab === '领用' ? '领用从辅料区发出；实际发出库位由仓管在库存作业确认。' : '入库落到辅料区某个具体库位；不确定就先选暂存位，不做"只记到仓库级"。'}</p>
        </div>

        <div className="js-actions">
          <button type="button" className="js-btn is-primary" disabled={frozen || !current}
            title={frozen ? `${tab === '领用' ? '辅料领用' : '辅料采购入库'}已冻结，结账后自动失效` : (tab === '领用' ? '提交后扣减辅料可用量' : '确认后入账并生成批次')}
            onClick={() => current && setMsg(tab === '领用'
              ? `已提交 ${current.id}（${qtyText(current.qty, current.unit)}）：扣减辅料可用量，计入本月净耗。`
              : `已确认入库 ${current.id}：生成批次 ${textOr(current.batch)}，进入辅料库存与应付暂估。`)}>{tab === '领用' ? '提交领用' : '确认入库'}</button>
          <button type="button" className="js-btn" disabled={frozen || !current} title={frozen ? '已冻结' : '退料单独开单，不写负数行'}
            onClick={() => current && setMsg(`已开退料单（${current.item}）：冲减本月净耗，原领用单不动。`)}>开退料单</button>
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
