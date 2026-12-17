// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68）：原来这页写死一张采购申请（SQ-2026-018 · 6063 铝棒 · 1,000 千克 · ¥20,000.00 ·
// 申请人陈晓 · 用途生产备料），核对清单也按这 1,000 千克与 ¥20,000 写。
// 库里实测：采购申请 demand_request 0 行；老库请购单 clcgsqdml 是 0 行探针（row_count=0/empty=true）；
// 审批实例 2 行全是迁移占位（业务审批 0 条）。真实的申请类单据是**领料申请 4,328 张 / 明细 9,408 行**，
// 但那是领料链，不是采购申请 —— 本页不拿它冒充采购申请。
import React, {useState} from 'react';
import {useWorkbenchFacts} from '../shared/useWorkbenchFacts';
import './mobileApprovalView.css';
import {useFinanceReality, fmtN} from '../shared/useFinanceReality';
import {useEngineeringChangeSummary} from '../engineeringChangeVisual/useEngineeringChangeSummary';

const checks = ['数量与用途', '金额依据', '供应安排'];

export default function MobileApprovalView({onBack}){
  // P10/F33：业务数字一律现算（workbench-facts），取不到显示「—」。
  const wfFacts = useWorkbenchFacts();
  const F = (k: string): string => { const v = wfFacts.facts?.[k]; return typeof v === 'number' ? v.toLocaleString('zh-CN') : '—'; };
  const L = (k: string): string => { const lk = wfFacts.facts?.legacyKinds; const v = lk && typeof lk === 'object' ? lk[k] : undefined; return typeof v === 'number' ? v.toLocaleString('zh-CN') : '—'; };

  const real = useFinanceReality();
  const eng = useEngineeringChangeSummary();
  const [selected, setSelected] = useState('application');
  const [checked, setChecked] = useState({});
  const done = Object.values(checked).filter(Boolean).length;

  return <main className="mobile-approval-view-demo">
    <header className="mav-head"><div><p>我的工作 / 待审事项</p><h1>查看采购申请</h1><span>本页说明采购申请该核什么；库里没有采购申请单可看。</span></div><button type="button" onClick={()=>onBack?onBack():(window.location.hash='#endpoint-overview')}>返回多端总览</button></header>
    <p className="mav-note">现有数据口径：采购申请 {real.loading?'…':fmtN(real.demandRequests)} 张（demand_request）；现有请购单源表 0 行；业务审批 {eng.loading?'…':fmtN(eng.approvalBusiness)} 条（审批实例 {eng.loading?'…':fmtN(eng.approvalInstances)} 行全是迁移占位）。</p>

    <section className="mav-panel">
      <div className="mav-title"><div><p>本页不指定采购申请单</p><h2>没有可查看的采购申请</h2></div><span>无单据</span></div>
      <div className="mav-summary">
        <div><small>采购申请</small><strong>{real.loading?'…':fmtN(real.demandRequests)} 张</strong></div>
        <div><small>领料申请（不同链）</small><strong>{real.loading?'…':fmtN(real.requisitions)} 张</strong></div>
        <div><small>业务审批</small><strong>{eng.loading?'…':fmtN(eng.approvalBusiness)} 条</strong></div>
      </div>

      <nav className="mav-tabs" aria-label="选择查看内容">
        {[['application','申请资料'],['check','核对事项']].map(([id,label])=><button type="button" key={id} aria-pressed={selected===id} onClick={()=>setSelected(id)}>{label}{id==='check'?`（${done}/3）`:''}</button>)}
      </nav>

      <div className="mav-detail" aria-live="polite">
        {selected==='application' ? <>
          <h2>申请资料</h2>
          <p>采购申请要能看到：申请人、申请物料与数量、金额依据、用途。库里没有采购申请记录，所以这四项都是空的。</p>
          <dl>
            <div><dt>申请人</dt><dd>无（没有申请单）</dd></div>
            <div><dt>申请物料与数量</dt><dd>无</dd></div>
            <div><dt>申请金额</dt><dd>无</dd></div>
            <div><dt>用途</dt><dd>无</dd></div>
          </dl>
          <details className="mav-extra"><summary>为什么领料申请 4,328 张不能顶上来</summary>
            <p>领料申请（material_requisition {F('materialRequisitions')} 张、明细 {L('materialNeedDetails')} 行）是「车间从仓库领料」的单据，审批人是仓库与车间；采购申请是「向外采购」的单据，审批人、金额依据与供应安排都不同。两条链的单据不能互相替代。</p>
          </details>
        </> : <>
          <h2>审阅前核对</h2>
          <p>采购申请的核对方法是固定的，只是当前没有单据可核。勾选只在本页留痕，不产生审批结果。</p>
          <div className="mav-checklist"><strong>逐项核对</strong>
            {checks.map((item)=><label key={item}><input type="checkbox" checked={!!checked[item]} onChange={(e)=>setChecked({...checked,[item]:e.target.checked})}/>{item}</label>)}
            <small>已勾选 {done}；核对结果以采购申请工作区为准。</small>
          </div>
        </>}
        <p className="mav-hint">本页仅查看与自检；审批结果需在采购申请工作区提交（该工作区当前也没有真实单据）。</p>
      </div>

      {selected==='check' && <button className="mav-back-details" type="button" onClick={()=>setSelected('application')}>返回申请资料</button>}
      <a href="#purchase-request-demo">查看采购申请工作区 →</a>
      <small>相关页面资料独立，进入后请按真实单号重新选择。</small>
    </section>
  </main>;
}
