// @ts-nocheck — 视觉稿移植（九十六节）· 数据版接线（2026-12-09）
import React, {useEffect, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../purchaseTaskRouteVisual/purchaseTaskRoute.css';
import './financeTaskRouteExtra.css';
import './reviewShell.css';

// 资金收付与核销跟进
// 数据来源：GET /api/tnet/page/financeTaskRoute → items[]（老库收付款待办，实测 1,601 条）
//   taskNo / customerCode / direction(receive|pay) / amount / currency / exchangeRate
//   / occurredOn / handler / billType / auditStateRaw / freezeAmount / status
// 设计版原来的 SK-2026-0412 / ¥120,000 / 客户（未接入主数据） 等全部是示意，已换成真实待办；
// 「待核销金额」老库没有核销余额字段（核销表不存在），显示 — 不给假数；
// 例外处理与下一步是按方向的口径说明（业务规则），不是对某笔单的事实断言。
const API = '/api/tnet/page/financeTaskRoute';
// PAGE_TRUNCATION_OK: 左侧「本期待办」只列最近 200 笔（滚动队列，不翻页）；
// 笔数/收款付款/经办人/最近期间全部取后端全量 stats，页面副标题已标明「左侧列出最近 N 笔」。

const money = (v, cur = 'CNY') => (v === null || v === undefined ? '—'
  : `${cur === 'CNY' ? '¥' : cur + ' '} ${Number(v).toLocaleString('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`);
const day = v => (v ? String(v).slice(0, 10) : '—');

const exceptions = [
  {id: 'partial', tone: 'warn', title: '部分核销余额', body: '一张收款可能对应多张应收：按订单拆分核销，收款与应收两边余额分别计算，不相互抵扣；未分配部分保留为预收，不提前结转单张应收。'},
  {id: 'fx', tone: 'stop', title: '双币差额单独处理', body: '外币收款按结算汇率折本位币，与应收记账汇率的差额单独走汇兑损益，不并入应收余额，也不冲减收款金额。'},
  {id: 'reverse', tone: 'stop', title: '反核销不是退款', body: '反核销只撤回原核销记录并保留原记录链，不产生资金流出；如需退款，须另开付款单并单独审批。'},
  {id: 'sealed', tone: 'warn', title: '已支付历史与后继分开', body: '已发生的收付款是既成事实；后续更正或重开均另记新记录，不覆盖、不删除原支付历史。'},
];
const stages = [
  {id: 'settlement', label: '结算与价税', detail: '核对结算单、价税口径与币种。', href: '#sales-settlement', action: '进入结算工作区'},
  {id: 'invoice', label: '发票', detail: '核对发票抬头、金额与税率。', href: '#invoicing', action: '进入发票工作区'},
  {id: 'payment', label: '收付款', detail: '登记收付款与承兑票据。', href: '#payments', action: '进入收付款工作区'},
  {id: 'match', label: '核销', detail: '匹配款项与应收应付余额。', href: '#finance', action: '进入核销工作区'},
];

export default function FinanceTaskRoute({onOpen, onBack}) {
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({receive: 0, pay: 0, handlers: 0, latestPeriod: ''});
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [selectedId, setSelectedId] = useWorkspaceState('finance-route-item', '');

  useEffect(() => {
    let alive = true;
    setLoading(true); setErr('');
    // 拉 200 条是为了左侧待办列表可点（可视范围内够用）；所有「笔数 / 人数 / 最近期间」
    // 一律用后端全量 stats，不能拿这 200 条算（1,601 笔只算到 200 笔）。
    fetch(`${API}?pageSize=200`)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(d => {
        if (!alive) return;
        setItems(d.items || []); setTotal(d.total || 0);
        setStats(d.stats || {receive: 0, pay: 0, handlers: 0, latestPeriod: ''});
      })
      .catch(e => { if (alive) setErr(String(e.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const queue = items.map(i => {
    const recv = i.direction === 'receive';
    return {
      id: i.taskNo,
      kind: recv ? '收款单' : '付款单',
      name: i.customerCode || '—',
      amount: money(i.amount, i.currency || 'CNY'),
      owner: i.handler || '—',
      status: i.status === 'pending' ? '待处理' : String(i.status || '—'),
      tone: i.status === 'pending' ? 'wait' : 'done',
      facts: [
        ['发生日', day(i.occurredOn)],
        ['往来单位', i.customerCode || '—'],
        ['币种', i.currency || '—'],
        ['冻结金额', money(i.freezeAmount, i.currency || 'CNY')],
        ['审核原码', i.auditStateRaw || '—'],
      ],
      exception: recv
        ? '收款到账不等于已核销：到账只登记资金流入，核销要单独匹配应收余额；合并付款不整笔冲销单张应收。'
        : '付款单未经复核不得提交银行；复核退回时保留原单，不另开新单。',
      next: recv ? '核对对应的应收单与核销金额，余款转预收后通知销售确认。' : '复核收款账户与合同金额一致后提交，回单另行回填。',
      links: [['#finance', '进入核销工作区']],
      period: day(i.occurredOn).slice(0, 7) || '—',
    };
  });
  const current = queue.find(item => item.id === selectedId) || queue[0] || null;
  const recvCount = Number(stats.receive || 0);
  const payCount = Number(stats.pay || 0);
  const period = stats.latestPeriod || '—';

  return <section className="rv" aria-label="财务工作台">
    <header className="rv-top">
      <div>
        <p className="rv-kicker">财务工作台 / 结算 · 收付款 · 核销</p>
        <h1>资金收付与核销跟进</h1>
        <p>{err ? `读取失败：${err}` : loading ? '正在读取收付款待办…' : `未处理待办 ${total} 笔（全库：收款 ${recvCount} / 付款 ${payCount}；左侧列出最近 ${items.length} 笔）。先看本期待办，再进入结算、收付款或核销工作区办理。`}</p>
      </div>
      <button type="button" className="rv-back" onClick={() => onBack ? onBack() : (window.location.hash = '#workbench')}>返回我的工作</button>
    </header>

    <div className="rv-stats">
      <div className="rv-stat"><span>本期待办</span><strong>{loading ? '…' : `${total} 笔`}</strong><small>收款 {recvCount} · 付款 {payCount}（全库）</small></div>
      <div className="rv-stat"><span>待核销金额</span><strong>—</strong><small>现有数据没有核销余额字段</small></div>
      <div className="rv-stat"><span>最近发生期间</span><strong>{loading ? '…' : period}</strong><small>全库最大发生日</small></div>
      <div className="rv-stat"><span>经办人</span><strong>{loading ? '…' : `${stats.handlers} 人`}</strong><small>全库去重</small></div>
    </div>

    <div className="rv-cols">
      <section className="rv-card">
        <h2>本期待办单据</h2>
        <p>按到账与到期顺序排列，选择一笔查看金额、期间、责任岗与例外处理。</p>
        <div className="rv-todo">
          {queue.slice(0, 200).map(item => <button type="button" key={item.id} className="rv-todo-item" aria-pressed={current && current.id === item.id} onClick={() => setSelectedId(item.id)}>
            <span className="rv-todo-line"><strong>{item.id}</strong><em className={'rv-tag ' + (item.tone || '')}>{item.status}</em></span>
            <span className="rv-todo-line"><span>{item.kind} · {item.name}</span><em>{item.amount}</em></span>
            <span className="rv-todo-meta"><span>期间 {item.period}</span><span>责任岗 {item.owner}</span></span>
          </button>)}
        </div>
        {!loading && !queue.length && <p className="rv-note">{err ? `读取失败：${err}` : '没有未处理的收付款待办。'}</p>}
      </section>

      <section className="rv-card" aria-live="polite">
        {current ? <>
          <h2>{current.id} · {current.name}</h2>
          <p>{current.kind}，责任岗 {current.owner}，当前状态 {current.status}，所属期间 {current.period}。</p>
          <dl className="rv-facts">
            {current.facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
            <div><dt>金额</dt><dd>{current.amount}</dd></div>
            <div><dt>责任岗</dt><dd>{current.owner}</dd></div>
          </dl>
          <div className="rv-exception">
            <article className="warn"><strong>例外处理</strong>{current.exception}</article>
            <article><strong>下一步</strong>{current.next}</article>
          </div>
          <div className="rv-links">{current.links.map(([href, label]) => <a key={href} href={href} onClick={() => onOpen?.(href.slice(1))}>{label} →</a>)}</div>
          <p className="rv-note" style={{marginTop: 10}}>本页只做查阅与跳转，不登记收付款、不核销、不提交付款单。</p>
        </> : <p className="rv-note">{loading ? '加载中…' : '选择左侧一笔待办查看。'}</p>}
      </section>
    </div>

    <section className="rv-card">
      <h2>本期的例外和结果怎么算</h2>
      <p>四类口径在办理前先看清，避免把余额、差额与后继处理混为一件事。</p>
      <div className="rv-exception">{exceptions.map(item => <article key={item.id} className={item.tone}><strong>{item.title}</strong>{item.body}</article>)}</div>
    </section>

    <section className="rv-card">
      <h2>办理环节</h2>
      <p>四个环节按顺序办理；上一环节未核清时不进入下一环节。</p>
      <div className="rv-steps">
        {stages.map((stage, index) => <a key={stage.id} className="rv-item" href={stage.href} onClick={() => onOpen?.(stage.href.slice(1))}>
          <span className="rv-item-head"><strong>{'0' + (index + 1)} · {stage.label}</strong><span aria-hidden="true">›</span></span>
          <span>{stage.detail}</span>
          <small>{stage.action} →</small>
        </a>)}
      </div>
    </section>
  </section>;
}
