// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useEffect, useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const Warning=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2L14.5 13.5H1.5L8 2zM8 6.5v3.2M8 11.6v.1"/></svg>;;
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import '../../../components/visualShared/reportPage.css';
import SendToStats from '../../../components/visualShared/SendToStats';
// 2026-12-22 前后承接链入口样式（全站 .doc-chain-links 范式，与现货平衡页同参）。
const CHAIN_CSS = '.rp-chain-links{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 6px;font-size:11.5px}.rp-chain-links a{color:#27489c;text-decoration:none;white-space:nowrap}.rp-chain-links a:hover{text-decoration:underline}@media(max-width:820px){.rp-chain-links a{white-space:normal}}';

// 异常成品率：实际 vs 标准，按百分点（pp）判。
//   ±1pp 正常 / 1–2pp 预警 / >2pp 异常
//   损失吨 =（标准 − 实际）× 投入棒
// 用 pp 不用 %：0.860→0.842 是 −1.8pp，不是 −1.8%。
// 数据来源：GET /api/tnet/yield-exception（真实排产项目 + 完工重量 + 标准成品率）
//   产品类型 ← khddnr.khcpmc（真实产品名，如「312D内管」「X13前轨道R」）
//   标准 ← product_yield_standard（未维护则为 null → 显示 —，不用阈值冒充）
//   实际 ← 完工重量 ÷ 计划压排重量；投入 ← 计划重量(吨)
const API = '/api/tnet/yield-exception';

const pp = v => Number((v * 100).toFixed(1));
// 只有低于标准才判预警/异常：高于标准是好事，不报“异常”，也不记“收益”
const level = dev => (dev < -2 ? 'bad' : dev < -1 ? 'warn' : 'ok');

export default function YieldException() {
  const [onlyBad, setOnlyBad] = useWorkspaceState('ye.onlybad.v1', true);
  const [selected, setSelected] = useWorkspaceState('ye.sel.v1', '');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const autoSwitched = React.useRef(false);
  // 2026-12-10 修：原来写死 pageSize=200，而端点 total 实测 1,456 —— 1,256 条被静默丢弃，
  // 页面却标「全部」。改为后端真分页。
  const PAGE = 50;
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalAll, setTotalAll] = useState(0);
  const [counts, setCounts] = useState({bad: 0, warn: 0, unknown: 0, pending: 0, normal: 0});
  const pages = Math.max(1, Math.ceil(total / PAGE));

  useEffect(() => {
    const el = document.createElement('style');
    el.textContent = CHAIN_CSS;
    document.head.append(el);
    return () => el.remove();
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true); setErr('');
    fetch(`${API}?page=${page}&pageSize=${PAGE}${onlyBad ? '&onlyBad=1' : ''}`)
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(d => {
        if (!alive) return;
        setTotal(Number(d.total || 0));
        setTotalAll(Number(d.totalAll ?? d.total ?? 0));
        const cnt = d.counts || {bad: 0, warn: 0, unknown: 0, pending: 0, normal: 0};
        setCounts(cnt);
        // 2026-12-10：标准成品率表为空时「预警与异常」必然是 0 条，首屏看起来像空页。
        // 有批次却没一条判得出异常 → 首次自动落到「全部」，让用户先看到数据（只自动一次，不抢用户操作）。
        if (!autoSwitched.current && onlyBad && (cnt.bad + cnt.warn) === 0 && Number(d.totalAll ?? 0) > 0) {
          autoSwitched.current = true;
          setOnlyBad(false);
          setPage(1);
        }
        setData((d.items || []).map(x => ({
          id: x.id,
          productCode: x.productCode || '',
          type: x.type || x.productCode || '—',
          material: x.material || '',
          // 端点给百分数（93 / 0），页面内部统一用小数
          std: x.std === null || x.std === undefined ? null : Number(x.std) / 100,
          act: x.act === null || x.act === undefined ? null : Number(x.act) / 100,
          input: Number(x.input ?? 0),
          pending: !!x.pendingFinish,
          note: x.exceptionReason || '',
        })));
      })
      .catch(e => { if (alive) setErr(String(e.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
    // 2026-12-10 修：原来依赖是 []，点「全部」或翻页都不会重新取数（页面看起来永远 0 条）。
    // 分页与筛选口径必须进依赖，否则后端分页等于没接。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, onlyBad]);

  const rows = data.map(r => {
    // 尚未完工：实际率未知，一切判定都无从谈起
    if (r.act === null) return {...r, dev: null, loss: null, level: 'pending'};
    // 无标准值：偏差与损失都不算，判定「无标准」，绝不拿阈值冒充
    if (r.std === null) return {...r, dev: null, loss: null, level: 'nostd'};
    const dev = pp(r.act - r.std);
    const loss = Number(((r.std - r.act) * r.input).toFixed(2));
    return {...r, dev, loss, level: level(dev)};
  });
  // 后端已按 onlyBad 过滤（分页前过滤，避免每页只剩几条），此处不再前端二次筛。
  const bad = rows.filter(r => r.level !== 'ok' && r.level !== 'nostd' && r.level !== 'pending');
  const filtered = rows;
  const current = filtered.find(r => r.id === selected) || filtered[0] || rows[0] || null;
  const lossTotal = Number(rows.reduce((s, r) => s + (r.loss > 0 ? r.loss : 0), 0).toFixed(2));
  const withStd = rows.filter(r => r.dev !== null);
  const worst = withStd.length ? withStd.reduce((a, b) => (a.dev < b.dev ? a : b)) : null;

  // 标准成品率录入（表为空则页面永远判不了异常，故就地补录）
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({rate: '', tol: '2', from: today});
  const openForm = () => { setEditing(true); setMsg(''); setForm({rate: '', tol: '2', from: today}); };
  const saveStd = async () => {
    if (!current?.productCode) { setMsg('缺少产品代码，无法保存'); return; }
    const rate = Number(form.rate);
    if (!Number.isFinite(rate) || rate <= 0 || rate > 100) { setMsg('标准成品率必须在 0–100 之间'); return; }
    setSaving(true); setMsg('');
    try {
      const r = await fetch('/api/tnet/product-process-standard/yield-upsert', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          productCode: current.productCode,
          standardRate: rate,
          tolerancePp: form.tol === '' ? null : Number(form.tol),
          effectiveFrom: form.from,
          note: '成品率异常页就地补录',
        }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d?.message || `HTTP ${r.status}`);
      setEditing(false);
      setMsg(`${current.productCode} 标准成品率已保存为 ${rate}%（生效 ${form.from}）`);
      // 重新拉取，让本页立即按新标准判定
      const rr = await fetch(`${API}?pageSize=200`);
      const dd = await rr.json();
      setData((dd.items || []).map(x => ({
        id: x.id,
        productCode: x.productCode || '',
        type: x.type || x.productCode || '—',
        material: x.material || '',
        std: x.std === null || x.std === undefined ? null : Number(x.std) / 100,
        act: x.act === null || x.act === undefined ? null : Number(x.act) / 100,
        input: Number(x.input ?? 0),
        pending: !!x.pendingFinish,
        note: x.exceptionReason || '',
      })));
    } catch (e) {
      setMsg(`保存失败：${e.message || e}`);
    } finally {
      setSaving(false);
    }
  };

  return <div className="rp">
    {/* 2026-12-22 前后承接（异常成品率锚 SHOP-02 报工与纠正段）：成品率来自报工的投入产出，
        异常先核报工事实，产出质量异常转检验。与链导航前后节点自洽（上=现场执行 SHOP-01，下=采样 QLT-02）。 */}
    <div className="doc-chain-links rp-chain-links">
      <a href="#/page/reporting">← 去报工核对投入产出</a>
      <a href="#/page/inspection">产出异常转检验复测 →</a>
    </div>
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
        <div><span>最差</span><strong>{worst ? `${worst.dev} pp` : '—'}</strong><small>{worst ? worst.type : '尚无标准值可判'}</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <div className="rp-chips" role="group" aria-label="筛选口径">
        <button type="button" className="rp-chip" aria-pressed={onlyBad} onClick={() => { setOnlyBad(true); setPage(1); }}>预警与异常<strong>{counts.bad + counts.warn}</strong></button>
        <button type="button" className="rp-chip" aria-pressed={!onlyBad} onClick={() => { setOnlyBad(false); setPage(1); }}>全部<strong>{totalAll.toLocaleString('zh-CN')}</strong></button>
      </div>
      <SendToStats page="异常成品率" source="库存" label={onlyBad ? "预警与异常" : "全部批次"} />
      <span className="rp-muted">pp = 百分点。0.860 → 0.842 是 −1.8pp，不是 −1.8%。</span>
    </div>

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          {/* data-no-pager：本页是服务端分页（每页 50），若让 TableAutoPager 再按 20 行切一层，
              会出现「共 50 条 · 每页 20 条」的第二根分页条，点它的「下一页」只在 50 行里翻，
              与后端条数彻底脱节（2026-12-10 实测踩到）。 */}
          <table className="rp-table" data-no-pager>
            <colgroup><col style={{width: '20%'}} /><col style={{width: '13%'}} /><col style={{width: '13%'}} /><col style={{width: '12%'}} /><col style={{width: '13%'}} /><col style={{width: '13%'}} /><col style={{width: '16%'}} /></colgroup>
            <thead><tr><th>产品类型</th><th>标准</th><th>实际</th><th>偏差(pp)</th><th>投入(吨)</th><th>损失(吨)</th><th>判定</th></tr></thead>
            <tbody>{filtered.map(r => <tr key={r.id} className={`${current && r.id === current.id ? 'is-selected' : ''}${r.level === 'bad' ? ' is-bad' : ''}`}>
              <td><button type="button" className="rp-key" onClick={() => setSelected(r.id)}>{r.type}</button></td>
              <td className="is-num">{r.std === null ? '—' : `${(r.std * 100).toFixed(1)}%`}</td>
              <td className="is-num">{r.act === null ? '—' : `${(r.act * 100).toFixed(1)}%`}</td>
              <td className={`is-num ${r.dev !== null && r.dev < 0 ? 'is-neg' : 'is-pos'}`}>{r.dev === null ? '—' : `${r.dev > 0 ? '+' : ''}${r.dev}`}</td>
              <td className="is-num">{r.input}</td>
              <td className={`is-num ${r.loss > 0 ? 'is-neg' : ''}`}>{r.loss > 0 ? r.loss : '—'}</td>
              <td><span className={`rp-tag is-${r.level === 'bad' ? 'bad' : r.level === 'warn' ? 'wait' : r.level === 'pending' ? 'wait' : r.level === 'nostd' ? 'wait' : 'ok'}`}>{r.level === 'bad' ? '异常' : r.level === 'warn' ? '预警' : r.level === 'pending' ? '待完工' : r.level === 'nostd' ? '无标准' : r.dev > 0 ? '优于此标准' : '正常'}</span></td>
            </tr>)}</tbody>
          </table>
          {loading && <p className="empty-state">正在读取成品率数据…</p>}
          {!loading && err && <p className="empty-state">读取失败：{err}（未用本地假数据替代）</p>}
          {!loading && !err && !filtered.length && (
            onlyBad && totalAll > 0
              ? <p className="empty-state">
                  本页为「{counts.bad + counts.warn === 0 ? '预警与异常' : '筛选'}」口径，当前 <b>—</b>；
                  全库共 <b>{totalAll.toLocaleString('zh-CN')}</b> 条排产批次：无标准 {counts.unknown.toLocaleString('zh-CN')} 条、待完工 {counts.pending.toLocaleString('zh-CN')} 条。
                  {counts.unknown > 0 ? <>其中 <b>{counts.unknown.toLocaleString('zh-CN')}</b> 条尚未维护标准成品率，不能判出预警/异常；</> : null}
                  点上方「全部 {totalAll.toLocaleString('zh-CN')}」可逐条查看{counts.unknown > 0 ? '；为对应产品维护标准成品率后可判出预警/异常' : ''}。
                </p>
              : <p className="empty-state">本期没有任何排产批次记录。</p>
          )}
        </div>
        <div className="rp-bar">
          <button type="button" className="rp-chip" onClick={() => setPage(p2 => Math.max(1, p2 - 1))} disabled={page <= 1}>上一页</button>
          <span className="rp-muted">第 {page} / {pages} 页 · 共 {total.toLocaleString('zh-CN')} 条{onlyBad ? '（仅预警与异常）' : ''}，每页 {PAGE}</span>
          <button type="button" className="rp-chip" onClick={() => setPage(p2 => Math.min(pages, p2 + 1))} disabled={page >= pages}>下一页</button>
        </div>
        <p className="rp-muted">损失只对低于标准的行计算；高于标准的行不记“收益”，避免把波动当成绩。</p>
      </section>

      <aside className="rp-detail" aria-label="偏差说明">
        {!current && <p className="rp-muted">未选中批次。</p>}
        {current && <>
        <header className="rp-detail-head"><small>投入 {current.input} 吨{current.material ? ` · 材质 ${current.material}` : ''}</small><strong>{current.type}</strong></header>
        <dl className="rp-facts">
          <div><dt>标准成品率</dt><dd>{current.std === null ? '—（未维护标准）' : `${(current.std * 100).toFixed(1)}%`}</dd></div>
          <div><dt>实际成品率</dt><dd>{current.act === null ? '—（尚未完工）' : `${(current.act * 100).toFixed(1)}%`}</dd></div>
          <div><dt>偏差</dt><dd>{current.dev === null ? '—（无标准不算偏差）' : `${current.dev > 0 ? '+' : ''}${current.dev} pp`}</dd></div>
          <div><dt>投入</dt><dd>{current.input} 吨</dd></div>
          <div><dt>损失</dt><dd>{current.dev === null ? '—（无标准不算损失）' : current.loss > 0 ? `${current.loss} 吨` : '无（高于标准）'}</dd></div>
        </dl>

        <div className="rp-block">
          <p className="rp-block-head"><strong>怎么算的</strong><small>一个式子 + 阈值</small></p>
          {current.dev === null
            ? <>
                <p className="rp-formula">{current.pending
                  ? '该批次尚未完工（完工表无记录），实际成品率未知，偏差与损失都不计算——不把「没完工」记成 0%。'
                  : '该产品尚未维护标准成品率，偏差与损失都不计算——不用阈值顶替标准值。'}</p>
                {!editing && <button type="button" className="button primary" onClick={openForm}>为 {current.productCode || '该产品'} 设置标准成品率</button>}
                {editing && <div className="rp-form">
                  <label>标准成品率（%）<input inputMode="decimal" value={form.rate} onChange={e => setForm({...form, rate: e.target.value})} placeholder="如 92.5" /></label>
                  <label>允差（pp）<input inputMode="decimal" value={form.tol} onChange={e => setForm({...form, tol: e.target.value})} placeholder="默认 2" /></label>
                  <label>生效日<input type="date" value={form.from} onChange={e => setForm({...form, from: e.target.value})} /></label>
                  <div>
                    <button type="button" className="button primary" disabled={saving} onClick={saveStd}>{saving ? '保存中…' : '保存'}</button>
                    <button type="button" className="button" disabled={saving} onClick={() => setEditing(false)}>取消</button>
                  </div>
                </div>}
                {msg && <p className="rp-muted" role="status">{msg}</p>}
              </>
            : <p className="rp-formula">
                偏差 = {pp(current.act)} − {pp(current.std)} = <b>{current.dev} pp</b><br />
                损失 =（{current.std} − {current.act}）× {current.input} = <b>{current.loss} 吨</b>
              </p>}
          <p className="rp-muted">阈值：±1pp 正常 / 1–2pp 预警 / &gt;2pp 异常；阈值来自工艺标准（product_yield_standard.tolerance_pp），可按产品分别设。</p>
        </div>

        <div className="rp-block">
          <p className="rp-block-head"><strong>本条说明</strong><small>现场原话</small></p>
          <p className="rp-formula">{current.note}</p>
        </div>

        {current.level !== 'ok' && current.level !== 'nostd' && current.level !== 'pending' && <p className="rp-warn"><Warning size={15} />{current.level === 'bad' ? '异常' : '预警'}：先看换模次数、头尾料与取样，再看工艺参数；定责前先排除计划与模具因素。</p>}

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
            <li><strong>成品率是比率</strong><span>比率下降按百分点表述，不写成百分比降幅。</span></li>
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
        </>}
      </aside>
    </div>
  </div>;
}
