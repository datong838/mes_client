// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68）：原来这页写死三张订单（XS-2026-018 / 021 / 024，20 / 12 / 8 吨，
// 原计划交期 2026-12-15 / 12-20，销售跟单林安 / 陈昊 / 郑昊），产品还固定成「铝型材 A-01」。
// 现在改成从真库取未交订单（page/orderSecondDelivery/list，实测 5,369 单未交），
// 选哪一单就按那一单的真实客户名与未交量填风险草稿；没有编造的订单号与吨数。
import React, {useState} from 'react';
import '../improvementJourneyVisual/improvementSurface.css';
import './deliveryRiskDraft.css';
import {usePendingOrders} from '../salesOrdersVisual/usePendingOrders';

const kg = (v) => (Number.isFinite(Number(v)) ? Number(v).toLocaleString('zh-CN') : '—');

export default function DeliveryRiskDraft(){
  const real = usePendingOrders(1, 8, '', 'due');
  const [active, setActive] = useState('');
  const [kind, setKind] = useState('物料到货延迟');
  const [date, setDate] = useState('');
  const [measure, setMeasure] = useState('');
  const [owner, setOwner] = useState('销售跟单');
  const [preview, setPreview] = useState(false);

  const row = real.rows.find((item) => item.no === active) || real.rows[0] || null;
  const change = (setter, value) => { setter(value); setPreview(false); };
  const valid = kind && date && measure.trim();
  const pick = (no) => { setActive(no); setPreview(false); };

  return <main className="dlrisk-page">
    <header className="dlrisk-head"><div><p>经营工作台 / 交付风险</p><h1>交付风险跟进草稿</h1><span>从库里真实的未交订单里选一单，填写风险与跟进措施，只看页面预览。</span></div><a href="#improvement-journey">返回经营跟进</a></header>
    <p className="dlrisk-notice">本次填写只形成风险草稿；不提交风险事项、不修改订单、不下发指标，也不构成交期变更。</p>

    <section className="ms-summary">
      <div><span>未交订单总数</span><strong>{real.loading ? '…' : kg(real.total)} 单</strong><small>全库未交（订货量 − 已发量 &gt; 0）</small></div>
      <div><span>当前选中</span><strong>{row ? row.no : '未选择'}</strong><small>{row ? row.customer : '从下表选一单'}</small></div>
      <div><span>未交量</span><strong>{row ? `${kg(row.open)} kg` : '—'}</strong><small>{row ? row.state : ''}</small></div>
      <div><span>跟进岗位</span><strong>{owner.trim() || '待明确'}</strong><small>按人填，不用固定岗位</small></div>
    </section>

    <section className="ms-card ms-queue">
      <header className="ms-card-head"><div><h2>待跟进未交订单</h2><p>库里真实的未交订单，按最近交期排序（本页取前 8 单）。每单风险各自判断，不互相推定。</p></div><span className="ms-count">{real.loading ? '…' : real.rows.length} 条</span></header>
      <div className="ms-table">
        <div className="ms-tr ms-th"><span>订单编号</span><span>客户</span><span>订货 / 已发</span><span>未交量</span><span>状态</span></div>
        {real.error && <p className="dlrisk-error" role="status">未交订单读取失败：{real.error}。本页不展示任何示例订单。</p>}
        {!real.error && !real.loading && real.rows.length === 0 && <p className="dlrisk-error" role="status">当前没有未交订单。</p>}
        {real.rows.map((item) => <button type="button" key={item.no} className={`ms-tr${row && row.no === item.no ? ' is-active' : ''}`} aria-pressed={!!row && row.no === item.no} onClick={() => pick(item.no)}>
          <span className="ms-no">{item.no}</span>
          <span className="ms-name"><strong>{item.customer}</strong><small>{item.qty}</small></span>
          <span className="ms-amount">{kg(item.open)} kg<small>未交量</small></span>
          <span className="ms-owner">{item.due || '—'}</span>
          <span className="ms-state is-warn">{item.state}</span>
        </button>)}
      </div>
    </section>

    <div className="dlrisk-grid">
      <section className="dlrisk-card"><h2>订单信息（现有数据）</h2>
        <dl>
          <div><dt>客户订单</dt><dd>{row ? row.no : '未选择'}</dd></div>
          <div><dt>客户</dt><dd>{row ? row.customer : '未选择'}</dd></div>
          <div><dt>订货 / 已发</dt><dd>{row ? row.qty : '—'}</dd></div>
          <div><dt>未交量</dt><dd>{row ? `${kg(row.open)} kg` : '—'}</dd></div>
          <div><dt>最近交期</dt><dd>{row && row.due ? row.due : '库里未记录'}</dd></div>
        </dl>
      </section>
      <section className="dlrisk-card"><h2>填写风险跟进</h2>
        <label>风险类型<select value={kind} onChange={e=>change(setKind,e.target.value)}><option>物料到货延迟</option><option>生产安排变化</option><option>运输安排待核</option><option>其他</option></select></label>
        <label>预计影响交期<input type="date" value={date} onChange={e=>change(setDate,e.target.value)}/></label>
        <label>拟跟进岗位<input value={owner} onChange={e=>change(setOwner,e.target.value)} placeholder="填写跟进岗位"/></label>
        <label>跟进措施<textarea rows="4" value={measure} onChange={e=>change(setMeasure,e.target.value)} placeholder="填写拟采取的跟进措施"/></label>
        <button type="button" onClick={()=>setPreview(true)}>预览风险草稿</button>
        {preview&&!valid&&<p className="dlrisk-error" role="status">请填写预计影响交期和跟进措施。</p>}
      </section>
    </div>

    {preview&&valid&&<section className="dlrisk-card dlrisk-preview" aria-live="polite">
      <div className="dlrisk-title"><h2>订单风险预览</h2><span>草稿未提交</span></div>
      <dl>
        <div><dt>订单</dt><dd>{row ? `${row.no} · ${row.customer}` : '未选择订单'}</dd></div>
        <div><dt>风险类型</dt><dd>{kind}</dd></div>
        <div><dt>未交量</dt><dd>{row ? `${kg(row.open)} kg` : '—'}</dd></div>
        <div><dt>原最近交期</dt><dd>{row && row.due ? row.due : '库里未记录'}</dd></div>
        <div><dt>预计影响交期</dt><dd>{date}</dd></div>
        <div><dt>拟跟进岗位</dt><dd>{owner.trim()||'待明确'}</dd></div>
        <div><dt>跟进措施</dt><dd className="dlrisk-description">{measure}</dd></div>
      </dl>
      <div className="dlrisk-next"><strong>下一步核对</strong><p>与相关岗位确认交期影响和措施进展，再查看交付风险。</p><a href="#management-delivery-risk-demo">查看交付风险跟进 →</a><small>进入后请重新选择资料，两个页面不会自动关联。</small></div>
      <small>仅页面预览；预计交期与措施尚待核对，不改变订单。</small>
    </section>}

    <section className="ms-card ms-notices-card"><header className="ms-card-head"><div><h2>例外与结果</h2><p>以下情形各自独立判定，不能用前一步的结果替代。</p></div></header>
      <ul className="ms-notices">
        <li className="ms-notice is-danger"><strong>草稿 ≠ 已提交</strong><p>风险草稿尚未提交；订单交期与状态保持原样，不因填写而变化。</p></li>
        <li className="ms-notice is-warn"><strong>预计交期 ≠ 实际交期</strong><p>预计影响交期只是拟提交口径，未经客户与销售确认前不作为对外承诺。</p></li>
        <li className="ms-notice is-info"><strong>措施 ≠ 效果</strong><p>填写跟进措施只是安排动作；措施是否有效需后续独立核对，不在本页判定。</p></li>
        <li className="ms-notice is-warn"><strong>缺项不默认补齐</strong><p>影响交期或措施缺失时留在待办，不按其他订单的历史填写自动沿用。</p></li>
      </ul>
    </section>
  </main>;
}
