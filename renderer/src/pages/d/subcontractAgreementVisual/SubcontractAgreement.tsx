// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68 · p046）：这页原来整套委外加工协议是编的 ——
// 协议 XY-2026-018、关联委外单 WW-2026-018、加工方「客户（未接入主数据）」、加工物料 6063 型材 100 支、
// 要求交期 2026-11-28、加工费 ¥2,000（参考）。
// 实测真况（page/subcontract-reality-summary）：
//   subcontract_order 2,030（老库委外单已迁移，全部 draft）
//   subcontract_commercial_revision 0  ← 商务版本就是「协议版本」，一条都没有
//   subcontract_dispatch 0 / dispatch_line 0（没有派工）
//   subcontract_receipt 1（仅 1 条收货）、subcontract_direct_handover 0
// 所以「协议」这件事本库没有记录：有委外单，但没有协议版本可看、没有派工、几乎没有收货。
// 「协议内容 / 审核视角 / 草稿填写」三块结构保留（分工是对的），内容一律空态 + 真数。
import React, {useEffect, useState} from 'react';
import {useWorkbenchFacts} from '../shared/useWorkbenchFacts';
import './subcontractAgreement.css';

const fmtN = (v) => Number(v || 0).toLocaleString('zh-CN');

export default function SubcontractAgreement({onBack}) {
  // P10/F33：业务数字一律现算（workbench-facts），取不到显示「—」。
  const wfFacts = useWorkbenchFacts();
  const F = (k: string): string => { const v = wfFacts.facts?.[k]; return typeof v === 'number' ? v.toLocaleString('zh-CN') : '—'; };
  const L = (k: string): string => { const lk = wfFacts.facts?.legacyKinds; const v = lk && typeof lk === 'object' ? lk[k] : undefined; return typeof v === 'number' ? v.toLocaleString('zh-CN') : '—'; };

  const [selected, setSelected] = useState('agreement');
  const [draft, setDraft] = useState({quantity: '', date: ''});
  const [preview, setPreview] = useState(false);
  const [real, setReal] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/subcontract-reality-summary', {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => { if (alive) setReal(d.summary || null); })
      .catch((e) => { if (alive) setErr(String(e.message || e)); });
    return () => { alive = false; };
  }, []);

  const views = {
    agreement: {
      label: '协议内容', title: '加工协议草稿', status: '无协议版本',
      detail: `加工协议在本库对应「商务版本」：subcontract_commercial_revision 实测 ${real ? fmtN(real.commercialRevisions) : '…'} 条，一条都没有。所以没有加工方、工序、数量与交期的约定可看。`,
      facts: [
        ['关联委外单', real ? `任选其一（全库 ${fmtN(real.orders)} 张，全部 draft），本页不指定` : '…'],
        ['加工方', '不可得（委外单 supplier_id 多为占位，商务版本 无记录）'],
        ['加工物料', '无（没有协议行）'],
        ['加工工序', '无（job_kind 未落库到协议）'],
        ['要求交期', '无（协议未形成）'],
        ['加工费', '未产生（无单价与协议版本）'],
      ],
      next: '委外协调岗先建商务版本（协议），再交相关岗位查看；现在没有协议可核对。',
    },
    review: {
      label: '审核视角', title: '协议待核事项', status: '无可审对象',
      detail: '审核前需分别核对加工范围、交期和费用资料；这三样都挂在协议版本上，而协议版本 无记录。',
      facts: [
        ['加工方', '待核对（无协议）'],
        ['工序与数量', `派工 ${real ? fmtN(real.dispatches) : '…'} 条 / 明细 ${real ? fmtN(real.dispatchLines) : '…'} 条`],
        ['交期', '待确认（无协议）'],
        ['加工费', '待核对（无单价）'],
        ['审核状态', '尚未审核 · 无协议可审'],
      ],
      next: '审核与签发都依赖协议版本；现在只能确认「没有协议」这一件事。',
    },
  };

  const current = views[selected];

  return <main className="subcontract-agreement-demo">
    <header className="sa-head"><div><p>采购与委外 / 加工协议</p><h1>委外加工协议草稿</h1><span>查看协议内容和待审核事项。</span></div><button type="button" onClick={() => (onBack ? onBack() : (window.location.hash = '#subcontract-journey'))}>返回委外跟进</button></header>

    <section className="sa-summary">
      <div><span>加工协议</span><strong>无（协议版本 无记录）</strong><small>subcontract_commercial_revision 实测</small></div>
      <div><span>委外单</span><strong>{real ? `${fmtN(real.orders)} 张` : '…'}</strong><small>{real ? `全部 draft · 收货 ${fmtN(real.receipts)} 条 · 派工 ${fmtN(real.dispatches)} 条` : 'subcontract_order 实测'}</small></div>
      <div><span>当前状态</span><strong>无协议可签发</strong><small>审核与签发另行办理</small></div>
    </section>

    <p className="sa-note">{err
      ? `委外口径读取失败（${err}），本页不摆任何编造的协议号、加工方与加工费。`
      : `现有数据口径：委外单 ${F('subcontractOrders')} 张是真的，但商务版本（协议）0 条、派工 0 条、收货 1 条、直接交接 0 条。草稿不代表协议已签发，查看也不会执行真实委外。`}</p>

    <div className="sa-grid">
      <section className="sa-panel">
        <h2>选择查看视角</h2>
        <p>分别查看协议内容和审核待办。</p>
        <div className="sa-options" role="group" aria-label="选择协议查看视角">
          {Object.entries(views).map(([id, item]) => <button type="button" key={id} aria-pressed={selected === id} onClick={() => setSelected(id)}>
            <span><strong>{item.label}</strong><small>{item.title}</small></span><em>{item.status}</em>
          </button>)}
        </div>
      </section>

      <section className="sa-panel" aria-live="polite">
        <div className="sa-title"><div><p className="sa-kicker">协议草稿（未编号）</p><h2>{current.title}</h2></div><span className="sa-status">{current.status}</span></div>
        <p>{current.detail}</p>
        <dl className="sa-facts">{current.facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>

        <details className="sa-draft">
          <summary>填写加工协议草稿</summary>
          <p>填写内容仅作草稿预览，不改变上方协议，也不落库。</p>
          <label>加工数量<input type="number" min="0" step="1" value={draft.quantity} onChange={(event) => {setDraft((prev) => ({...prev, quantity: event.target.value})); setPreview(false);}} placeholder="输入加工数量"/></label>
          <label>要求交期<input type="date" value={draft.date} onChange={(event) => {setDraft((prev) => ({...prev, date: event.target.value})); setPreview(false);}}/></label>
          <button type="button" onClick={() => setPreview(true)}>预览草稿</button>
          {preview && <div className="sa-draft-preview" role="status">
            <strong>加工协议草稿 · 未签发</strong>
            <p>原协议：无（库里没有协议版本，没有可对照的原始约定）</p>
            <p>拟填写数量：{draft.quantity !== '' ? `${draft.quantity}` : '未填写'}</p>
            <p>拟填写交期：{draft.date || '未填写'}</p>
            <small>仅作草稿预览，不提交、不签发。</small>
          </div>}
        </details>

        <div className="sa-next"><strong>下一步</strong><p>{current.next}</p></div>
        <small>进入委外工作区后请重新选择协议与资料。</small>
        <a href="#subcontract-journey">查看委外跟进 <span aria-hidden="true">→</span></a>
      </section>
    </div>
  </main>;
}
