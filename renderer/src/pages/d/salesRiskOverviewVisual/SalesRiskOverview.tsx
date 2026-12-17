// @ts-nocheck — 视觉稿移植 + 真实数据接入（2026-12-08，A 口径）
import React, {useCallback, useEffect, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../orderJourneyVisual/orderJourney.css';
import './salesRiskOverview.css';

/**
 * 订单履约风险与交接 —— 数据源 `GET /api/tnet/page/salesRiskOverview`
 *
 * 2026-12-08 A 口径改造（D-45 队列）：
 *   改造前 3 条写死的跟进事项（"订单共 20 吨，第一批 12 吨已发出，第二批 8 吨…"）——订单号、吨数全是编的；
 *   端点实际给的是 3 个聚合指标：未交付量 1,333,819.36 kg / 退货单占比 11.01% / 订单数 11,149（源 khddnr + xsfhdml）。
 *
 * 改造后：三个指标接真值；事项卡结构保留，内容改成「指标口径 + 责任岗 + 去处」，
 *       不再编具体订单号和吨数（老库没有"风险事项清单"这种对象）。
 */
const API = '/api/tnet/page/salesRiskOverview';

const DETAIL = {
  UNDELIVERED: {
    owner: '销售跟单 → 仓储发货',
    note: '未交付量 = 客户订单已下、尚未发货的重量合计（kg）。这个数是「还欠客户多少」，不是库存，也不是在制。',
    next: '按客户/交期拆到具体订单，去订单跟进页看批次与发货安排。',
    href: '#order-journey',
    action: '查看订单跟进',
  },
  'RETURN-RATE': {
    owner: '销售跟单 → 质量 / 仓储',
    note: '退货单占比 = 退货单数 ÷ 发货单数。现有只有单据张数、没有退货重量，所以口径是「单数占比」不是「金额占比」。',
    next: '查具体退货单的客户与原因，去质量与仓储的处置记录核对。',
    href: '#quality-journey',
    action: '查看质量跟进',
  },
  'ORDER-COUNT': {
    owner: '销售跟单',
    note: '订单数 = 客户订单头数量，不是行数。一张订单可能多行多规格，按头计数。',
    next: '要看金额与结算，去结算跟进页按订单核价税与回款。',
    href: '#settlement-journey',
    action: '查看结算跟进',
  },
};

const fmt = (id, v) => {
  if (v === null || v === undefined || !Number.isFinite(Number(v))) return '—';
  const n = Number(v);
  if (id === 'UNDELIVERED') return `${n.toLocaleString('zh-CN', {maximumFractionDigits: 2})} kg`;
  if (id === 'RETURN-RATE') return `${n.toFixed(2)}%`;
  return n.toLocaleString('zh-CN');
};

export default function SalesRiskOverview({onOpen, onBack}) {
  const [metrics, setMetrics] = useState([]);
  const [source, setSource] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [id, setId] = useWorkspaceState('sales-risk-selected-v2', 'UNDELIVERED');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API}?pageSize=20`, {headers: {Accept: 'application/json'}});
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = await res.json();
      setMetrics(Array.isArray(body?.items) ? body.items : []);
      setSource(Array.isArray(body?.source) ? body.source : []);
    } catch (e) {
      setError((e && e.message) || '加载失败');
      setMetrics([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const current = metrics.find((m) => m.id === id) || metrics[0] || null;
  const detail = current ? (DETAIL[current.id] || {
    owner: '销售跟单',
    note: '该指标的口径尚未登记，按原值显示。',
    next: '去对应工作区核对。',
    href: '#order-journey',
    action: '查看订单跟进',
  }) : null;

  return <main className="oj sales-risk-overview">
    <header className="oj-header">
      <div>
        <p>销售工作台 / 履约跟进</p>
        <h1>订单履约风险与交接</h1>
        <span>三个聚合指标来自真实订单与发货单据；具体风险事项现有数据没有清单，不编。</span>
      </div>
      <button type="button" onClick={() => onBack ? onBack() : (window.location.hash = '#workbench')}>返回我的工作</button>
    </header>

    {error && <section className="oj-detail" role="alert">
      <div>
        <p className="oj-kicker">数据未取到</p>
        <h2>真实数据未取到（{error}）</h2>
        <p>本页不展示任何本地占位指标。</p>
        <button type="button" onClick={load}>重新加载</button>
      </div>
    </section>}

    {!error && <>
      <section className="oj-order" aria-label="订单履约概况">
        {metrics.map((m) => <div key={m.id}>
          <span>{m.metric || m.id}</span>
          <strong>{fmt(m.id, m.value)}</strong>
          <button type="button" aria-pressed={current?.id === m.id} onClick={() => setId(m.id)}>查看口径</button>
        </div>)}
        {!loading && metrics.length === 0 && <div><span>指标</span><strong>—</strong><small>无数据</small></div>}
      </section>

      <section className="oj-journey">
        <header>
          <div><h2>需要关注</h2><p>选择一项查看口径与下一步。</p></div>
          <span>交期 · 退货 · 结算</span>
        </header>
        <nav aria-label="选择指标">
          {metrics.map((m, index) => <button type="button" key={m.id} aria-pressed={id === m.id} onClick={() => setId(m.id)}>
            <b>0{index + 1}</b>
            <span><strong>{m.metric || m.id}</strong><small>{(DETAIL[m.id] || {}).owner || '责任岗待核'}</small></span>
            <em>{fmt(m.id, m.value)}</em>
          </button>)}
        </nav>
      </section>

      {current && <section className="oj-detail" aria-live="polite">
        <div>
          <p className="oj-kicker">{detail.owner} · 口径</p>
          <h2>{current.metric || current.id}</h2>
          <p>{detail.note}</p>
          <dl>
            <div><dt>当前值</dt><dd>{fmt(current.id, current.value)}</dd></div>
            <div><dt>建议下一步</dt><dd>{detail.next}</dd></div>
          </dl>
          <small>口径按现有字段定；具体订单与单据请进工作区按单号核对，本页不代替单据状态。</small>
        </div>
        <a href={detail.href} onClick={() => onOpen?.(detail.href.slice(1))}>{detail.action} →</a>
      </section>}
    </>}

    <p className="oj-kicker" style={{padding: '0 4px'}}>
      数据源：{source.length ? source.join(' + ') : 'legacy.khddnr'}　{loading ? '读取中…' : `共 ${metrics.length} 个指标`}
    </p>
  </main>;
}
