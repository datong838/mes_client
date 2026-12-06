// @ts-nocheck — 视觉稿移植（九十四节）
import React from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;;
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../../../components/visualShared/reportPage.css';
import SendToStats from '../../../components/visualShared/SendToStats';

// 异常成品率：实际 vs 标准，按百分点（pp）判。
//   ±1pp 正常 / 1–2pp 预警 / >2pp 异常
//   损失吨 =（标准 − 实际）× 投入棒
// 用 pp 不用 %：0.860→0.842 是 −1.8pp，不是 −1.8%。
const ROWS = [
  {id: 'Y1', type: '幕墙料', std: 0.860, act: 0.855, input: 96.4, note: '稳定，偏差在阈值内'},
  {id: 'Y2', type: '门窗料', std: 0.865, act: 0.842, input: 88.2, note: '换模频繁，头尾料偏多'},
  {id: 'Y3', type: '工业型材', std: 0.850, act: 0.861, input: 62.0, note: '高于标准，可作为对标'},
  {id: 'Y4', type: '装饰料', std: 0.830, act: 0.792, input: 34.6, note: '喷涂返工多，废料上升'},
  {id: 'Y5', type: '小截面散热器', std: 0.820, act: 0.806, input: 21.8, note: '挤压速度受限，取样偏多'},
];

const pp = v => Number((v * 100).toFixed(1));
// 只有低于标准才判预警/异常：高于标准是好事，不报“异常”，也不记“收益”
const level = dev => (dev < -2 ? 'bad' : dev < -1 ? 'warn' : 'ok');

export default function YieldException() {
  const [onlyBad, setOnlyBad] = useWorkspaceState('ye.onlybad.v1', true);
  const [selected, setSelected] = useWorkspaceState('ye.sel.v1', 'Y2');

  const rows = ROWS.map(r => {
    const dev = pp(r.act - r.std);
    const loss = Number(((r.std - r.act) * r.input).toFixed(2));
    return {...r, dev, loss, level: level(dev)};
  });
  const bad = rows.filter(r => r.level !== 'ok');
  const filtered = onlyBad ? bad : rows;
  const current = filtered.find(r => r.id === selected) || filtered[0] || rows[0];
  const lossTotal = Number(rows.reduce((s, r) => s + (r.loss > 0 ? r.loss : 0), 0).toFixed(2));
  const worst = rows.reduce((a, b) => (a.dev < b.dev ? a : b));

  return <div className="rp">
    <header className="rp-head">
      <div>
        <p className="eyebrow">PR-07 · 成品率异常</p>
        <h1>异常成品率</h1>
        <p className="rp-sub">实际成品率与标准比，按<b>百分点</b>（pp）判：±1pp 内正常、1–2pp 预警、超过 2pp 异常。损失吨 =（标准 − 实际）× 投入棒——这段差距相当于白投了多少料。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="成品率概况">
        <div><span>产品类型</span><strong>{rows.length}</strong><small>按工艺类型分</small></div>
        <div><span>预警 / 异常</span><strong className={bad.length ? 'is-neg' : 'is-pos'}>{rows.filter(r => r.level === 'warn').length} / {rows.filter(r => r.level === 'bad').length}</strong><small>低于标准 1–2pp / &gt;2pp</small></div>
        <div><span>损失合计</span><strong>{lossTotal} 吨</strong><small>只累加低于标准的</small></div>
        <div><span>最差</span><strong>{worst.dev} pp</strong><small>{worst.type}</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <button type="button" className="rp-chip" aria-pressed={onlyBad} onClick={() => setOnlyBad(!onlyBad)}>只看预警与异常<strong>{bad.length}</strong></button>
      <SendToStats page="异常成品率" source="库存" label={onlyBad ? "只看预警与异常" : "全部产品类型"} />
      <span className="rp-muted">pp = 百分点。0.860 → 0.842 是 −1.8pp，不是 −1.8%。</span>
    </div>

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          <table className="rp-table">
            <colgroup><col style={{width: '20%'}} /><col style={{width: '13%'}} /><col style={{width: '13%'}} /><col style={{width: '12%'}} /><col style={{width: '13%'}} /><col style={{width: '13%'}} /><col style={{width: '16%'}} /></colgroup>
            <thead><tr><th>产品类型</th><th>标准</th><th>实际</th><th>偏差(pp)</th><th>投入(吨)</th><th>损失(吨)</th><th>判定</th></tr></thead>
            <tbody>{filtered.map(r => <tr key={r.id} className={`${r.id === current.id ? 'is-selected' : ''}${r.level === 'bad' ? ' is-bad' : ''}`}>
              <td><button type="button" className="rp-key" onClick={() => setSelected(r.id)}>{r.type}</button></td>
              <td className="is-num">{(r.std * 100).toFixed(1)}%</td>
              <td className="is-num">{(r.act * 100).toFixed(1)}%</td>
              <td className={`is-num ${r.dev < 0 ? 'is-neg' : 'is-pos'}`}>{r.dev > 0 ? '+' : ''}{r.dev}</td>
              <td className="is-num">{r.input}</td>
              <td className={`is-num ${r.loss > 0 ? 'is-neg' : ''}`}>{r.loss > 0 ? r.loss : '—'}</td>
              <td><span className={`rp-tag is-${r.level === 'bad' ? 'bad' : r.level === 'warn' ? 'wait' : 'ok'}`}>{r.level === 'bad' ? '异常' : r.level === 'warn' ? '预警' : r.dev > 0 ? '优于此标准' : '正常'}</span></td>
            </tr>)}</tbody>
          </table>
          {!filtered.length && <p className="empty-state">本期没有预警与异常。</p>}
        </div>
        <p className="rp-muted">损失只对低于标准的行计算；高于标准的行不记“收益”，避免把波动当成绩。</p>
      </section>

      <aside className="rp-detail" aria-label="偏差说明">
        <header className="rp-detail-head"><small>2026-11 · 投入 {current.input} 吨</small><strong>{current.type}</strong></header>
        <dl className="rp-facts">
          <div><dt>标准成品率</dt><dd>{(current.std * 100).toFixed(1)}%</dd></div>
          <div><dt>实际成品率</dt><dd>{(current.act * 100).toFixed(1)}%</dd></div>
          <div><dt>偏差</dt><dd>{current.dev > 0 ? '+' : ''}{current.dev} pp</dd></div>
          <div><dt>投入</dt><dd>{current.input} 吨</dd></div>
          <div><dt>损失</dt><dd>{current.loss > 0 ? `${current.loss} 吨` : '无（高于标准）'}</dd></div>
        </dl>

        <div className="rp-block">
          <p className="rp-block-head"><strong>怎么算的</strong><small>一个式子 + 阈值</small></p>
          <p className="rp-formula">
            偏差 = {pp(current.act)} − {pp(current.std)} = <b>{current.dev} pp</b><br />
            损失 =（{current.std} − {current.act}）× {current.input} = <b>{current.loss} 吨</b>
          </p>
          <p className="rp-muted">阈值：±1pp 正常 / 1–2pp 预警 / &gt;2pp 异常；阈值来自工艺标准，可按产品类型分别设。</p>
        </div>

        <div className="rp-block">
          <p className="rp-block-head"><strong>本条说明</strong><small>现场原话</small></p>
          <p className="rp-formula">{current.note}</p>
        </div>

        {current.level !== 'ok' && <p className="rp-warn"><Warning size={15} />{current.level === 'bad' ? '异常' : '预警'}：先看换模次数、头尾料与取样，再看工艺参数；定责前先排除计划与模具因素。</p>}

        <div className="rp-block">
          <p className="rp-block-head"><strong>处置往哪走</strong><small>异常只是线索</small></p>
          <ul className="rp-facts" style={{border: 0, padding: 0}}>
            <div><dt>工艺/参数</dt><dd><a className="rp-link" href="#engineering-parameters">参数档案</a></dd></div>
            <div><dt>模具/设备</dt><dd><a className="rp-link" href="#equipment">设备与模具</a></dd></div>
            <div><dt>质量改进</dt><dd><a className="rp-link" href="#improvement-cases">改进案例</a></dd></div>
          </ul>
          <p className="rp-muted">成品率异常要被改进案例引用才算闭环；本页不自动改标准。</p>
        </div>

        <details className="rp-fold" open>
          <summary>为什么用 pp 不用 %</summary>
          <ul>
            <li><strong>成品率是比率</strong><span>0.860→0.842 是 1.8 个百分点；说成“下降 1.8%”会被理解成 0.86×0.982。</span></li>
            <li><strong>阈值固定</strong><span>1pp/2pp 是绝对差，不随基数变化，便于统一管控。</span></li>
            <li><strong>损失可换算</strong><span>百分点差 × 投入吨 = 损失吨，与成本页能对上。</span></li>
          </ul>
        </details>
        <details className="rp-fold">
          <summary>这页不能干什么</summary>
          <ul>
            <li><strong>不改标准</strong><span>标准成品率由工艺发布，不在这里调。</span></li>
            <li><strong>不定责</strong><span>只给偏差与损失，责任认定走考核。</span></li>
            <li><strong>不替代实物</strong><span>损失是推算值，实际报废以废料记录为准。</span></li>
          </ul>
        </details>
      </aside>
    </div>
  </div>;
}
