// @ts-nocheck — 视觉稿移植（九十五节）
// 2026-12-10（Q68 · p051）：这页原来整套客诉是编的 ——
// 客诉单 KS-2026-018、问题「型材包装擦伤」、两条措施（加强包装防护 / 复核运输交接）。
// 实测真况（page/quality-reality-summary）：quality_case 0 / quality_case_measure 0 /
// quality_case_response_fact 0 —— 客诉一次都没登记过，也没有措施与验证事实。
// 「选措施 → 填验证方式与观察 → 预览草稿」结构保留，内容空态 + 真数。
import React, {useEffect, useState} from 'react';
import './complaintVerificationWorkspace.css';

const fmtN = (v) => Number(v || 0).toLocaleString('zh-CN');

export default function ComplaintVerificationWorkspace({onBack}) {
  const [selected, setSelected] = useState('');
  const [drafts, setDrafts] = useState({});
  const [preview, setPreview] = useState('');
  const [real, setReal] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/quality-reality-summary', {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d) => { if (alive) setReal(d.summary || null); })
      .catch((e) => { if (alive) setErr(String(e.message || e)); });
    return () => { alive = false; };
  }, []);

  // 没有客诉案件与措施 → 列表为空；右侧表单保留（将来接真数据可直接用）
  const measures = [];
  const current = measures.find((item) => item.id === selected) || null;
  const draft = drafts[selected] || {method: '', result: ''};
  const update = (key, value) => {setDrafts((prev) => ({...prev, [selected]: {...draft, [key]: value}})); setPreview('');};
  const cases = real?.cases;

  return <main className="complaint-verification-workspace">
    <header className="cvw-head"><div><p>质量工作 / 客诉跟进</p><h1>核对客诉措施效果</h1><span>选择措施，记录验证方式和观察情况。</span></div><button type="button" onClick={() => (onBack ? onBack() : (window.location.hash = '#complaint-journey'))}>返回客诉跟进</button></header>

    <section className="cvw-summary">
      <div><span>客诉案件</span><strong>{cases ? `${fmtN(cases.cases)} 件` : '…'}</strong><small>quality_case 实测</small></div>
      <div><span>案件措施</span><strong>{cases ? `${fmtN(cases.measures)} 条` : '…'}</strong><small>quality_case_measure 实测</small></div>
      <div><span>当前状态</span><strong>无措施可验证</strong><small>响应事实 {cases ? fmtN(cases.responses) : '…'} 条</small></div>
    </section>

    <p className="cvw-note" role="status" style={{margin: '10px 0 14px', color: '#687a91', lineHeight: 1.7}}>
      {err
        ? `客诉口径读取失败（${err}），本页不摆任何编造的客诉单与措施。`
        : '真库口径：quality_case（客诉案件）、quality_case_measure（案件措施）、quality_case_response_fact（响应事实）三张表都是 0 行 —— 客诉一次都没登记过，所以没有措施可验证。措施执行与独立验证分别确认，草稿不会关闭客诉。'}
    </p>

    <div className="cvw-grid">
      <section className="cvw-panel">
        <h2>选择措施</h2>
        <div className="cvw-options" role="group" aria-label="选择客诉措施">
          {measures.map((item) => <button type="button" key={item.id} aria-pressed={selected === item.id} onClick={() => {setSelected(item.id); setPreview('');}}>
            <span><strong>{item.name}</strong><small>{item.owner}</small></span><em>{item.status}</em>
          </button>)}
          {measures.length === 0 && <p className="cvw-hint" role="status" style={{margin: 0}}>
            没有措施可选：客诉案件 0 件，措施 0 条。要出措施，先有登记的客诉案件（含问题描述与责任判定），再做措施与验证。
          </p>}
        </div>
      </section>

      <section className="cvw-panel" aria-live="polite">
        {current ? <>
          <div className="cvw-title"><h2>{current.name}</h2><span>{current.status}</span></div>
          <p>{current.detail}</p>
          <dl>
            <div><dt>措施责任岗位</dt><dd>{current.owner}</dd></div>
            <div><dt>验证情况</dt><dd>尚未确认</dd></div>
          </dl>
          <label>验证方式<input value={draft.method} onChange={(event) => update('method', event.target.value)} placeholder="例如：抽查包装状态"/></label>
          <label>观察情况<textarea rows="4" value={draft.result} onChange={(event) => update('result', event.target.value)} placeholder="填写观察情况"/></label>
          <button type="button" className="cvw-primary" onClick={() => setPreview(selected)}>预览验证草稿</button>
          {preview === selected && <div className="cvw-preview" role="status">
            <strong>验证草稿 · 未提交</strong>
            <p>验证方式：{draft.method.trim() || '未填写'}</p>
            <p>观察情况：{draft.result.trim() || '未填写'}</p>
            <small>措施执行与独立验证分别确认，草稿不会关闭客诉。</small>
          </div>}
        </> : <>
          <div className="cvw-title"><h2>没有措施可核对</h2><span>无记录</span></div>
          <p>验证效果要先有措施：客诉案件、措施、响应事实三张表都是 0 行，所以这里没有责任岗位、没有观察对象，也没有可关闭的客诉。</p>
          <dl>
            <div><dt>措施责任岗位</dt><dd>无</dd></div>
            <div><dt>验证情况</dt><dd>无</dd></div>
          </dl>
        </>}
        <a href="#complaint-measures-demo">查看客诉措施 →</a>
        <small>进入后请重新选择客诉及措施。</small>
      </section>
    </div>
  </main>;
}
