// @ts-nocheck — 视觉稿移植（九十四节）
import React, {useMemo, useState} from 'react';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import Pager from '../../../components/visualShared/Pager';
import '../../../components/visualShared/reportPage.css';
import '../jobSystemVisual/jobSystem.css';

// 员工定额：定「一个人一个班应该做多少」，实际做多少在报工里，两者比才有考核与计件。
// 三种定额不是一回事：
//   计件定额 → 定产量，超产按件计钱；
//   杂工定额 → 定辅助工的班产出（装卸、转料没有机台产量）；
//   最高定额 → 定上限百分比，超了也按上限算，防止个别工位刷量把工资打爆。
//
// 2026-12-14（P16 §31）：原来这里是 12 条写死定额（Q-01…Q-12，含个人定额
// 陈晓 / 李明 / 周敏，以及「生产定额政策 2026-07」这类不存在的政策文件）。
// 实测库里没有定额主数据：records_data 无 quota/定额 类 kind，
// public 下只有 ai_quota（AI 配额）与 quality_normal_withdrawal_part，无定额表；
// 服务端也没有 page/labor-quota 端点（404）。
// 因此条目改为空集，保留列与筛选，逐条显示「无记录」，不预置示例定额与人名。
const QUOTAS = [];
const EMPTY_QUOTA = {
  id: '', target: '现有数据没有劳动定额', kind: '—', type: '—', value: 0, unit: '',
  from: '', to: '', ver: '—', src: '—', status: '无记录', holders: 0, basis: '—',
};

const TABS = ['全部', '职务', '员工', '上限'];
const PAGE_SIZE = 10;

const money = v => v.toLocaleString('zh-CN', {maximumFractionDigits: 1});

export default function LaborQuota() {
  const [tab, setTab] = useWorkspaceState('lq.tab.v1', '全部');
  const [selected, setSelected] = useWorkspaceState('lq.sel.v1', 'Q-01');
  const [page, setPage] = useWorkspaceState('lq.page.v1', 1);
  const [asOf, setAsOf] = useState(() => new Date().toISOString().slice(0, 10));
  const [msg, setMsg] = useState('');

  const rows = useMemo(() => QUOTAS.filter(q => tab === '全部' || q.kind === tab), [tab]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const shown = rows.slice((Math.min(page, pages) - 1) * PAGE_SIZE, Math.min(page, pages) * PAGE_SIZE);
  const current = QUOTAS.find(q => q.id === selected) || QUOTAS[0] || EMPTY_QUOTA;

  // effective(date)：个人定额优先于职务定额；过期个人定额自动回落到职务定额。
  const effective = useMemo(() => {
    const pick = q => (!q.from || q.from <= asOf) && (!q.to || q.to >= asOf) && q.type !== '最高';
    const person = QUOTAS.filter(q => q.kind === '员工' && pick(q));
    const base = QUOTAS.filter(q => q.kind === '职务' && pick(q));
    return {person, base};
  }, [asOf]);

  const cover = effective.person.length;
  const cap = QUOTAS.find(q => q.type === '最高');

  return <div className="rp">

    <header className="rp-head">
      <div>
        <p className="eyebrow">HR-03 · 班产标准</p>
        <h1>员工定额</h1>
        <p className="rp-sub">定额是「一个人一个班该做多少」的标准，实际做了多少在报工里。<b>个人定额盖住职务定额</b>，到期自动回落；最高定额是天花板，超产也按上限计——这不是克扣，是防止某个工位用低质高产刷钱。</p>
      </div>
      <div className="rp-sum" role="group" aria-label="定额概况">
        <div><span>定额条目</span><strong>{QUOTAS.length}</strong><small>{QUOTAS.length?`职务 ${QUOTAS.filter(q=>q.kind==='职务').length} · 个人 ${QUOTAS.filter(q=>q.kind==='员工').length} · 上限 ${QUOTAS.filter(q=>q.kind==='上限').length}`:'现有数据没有定额条目'}</small></div>
        <div><span>覆盖人数</span><strong>{QUOTAS.filter(q => q.type !== '最高').reduce((s, q) => s + q.holders, 0)} 人</strong><small>按现行定额</small></div>
        <div><span>个人定额</span><strong>{cover} 项</strong><small>{QUOTAS.length?`${asOf} 生效`:'无个人定额可查'}</small></div>
        <div><span>数据来源</span><strong>无</strong><small>库内无定额主数据、无 page/labor-quota 端点</small></div>
      </div>
    </header>

    <div className="rp-bar">
      <div className="rp-chips" role="group" aria-label="按对象类型筛选">
        {TABS.map(t => <button key={t} type="button" className="rp-chip" aria-pressed={tab === t} onClick={() => { setTab(t); setPage(1); }}>
          {t}{t === '上限' ? '' : '定额'}<strong>{t === '全部' ? QUOTAS.length : QUOTAS.filter(q => q.kind === t).length}</strong>
        </button>)}
      </div>
      <label className="rp-select">按日查生效
        <input type="date" value={asOf} onChange={e => setAsOf(e.target.value)} style={{height: 30, border: '1px solid #cedcf2', borderRadius: 7, padding: '2px 8px', fontSize: 12}} />
      </label>
      <span className="rp-muted">改「按日查生效」看的是那一天适用哪条定额，跟列表筛选无关。</span>
      <span className="rp-muted">定额是<b>设备标准能力</b>（满负荷设计值）；试产期按低负荷系数排产，台数 × 班次 × 天数换算月产能，与流转平衡表的月产量对得上——两套数是"标准"与"当前目标"的关系，不是矛盾。</span>
    </div>

    {msg && <p className="rp-warn" role="status">{msg}</p>}

    <div className="rp-layout">
      <section className="rp-list">
        <div className="rp-scroll">
          <table className="rp-table">
            <colgroup><col style={{width: '17%'}} /><col style={{width: '9%'}} /><col style={{width: '9%'}} /><col style={{width: '13%'}} /><col style={{width: '14%'}} /><col style={{width: '8%'}} /><col style={{width: '15%'}} /><col style={{width: '15%'}} /></colgroup>
            <thead><tr><th>对象</th><th>类别</th><th>类型</th><th>定额</th><th>生效期间</th><th>版本</th><th>来源</th><th>状态</th></tr></thead>
            <tbody>{shown.map(q => <tr key={q.id} className={q.id === current.id ? 'is-selected' : ''}>
              <td><button type="button" className="rp-key" onClick={() => setSelected(q.id)}>{q.target}</button></td>
              <td>{q.kind}</td>
              <td>{q.type}</td>
              <td className="is-num">{money(q.value)} {q.unit}</td>
              <td>{q.from}{q.to ? ` → ${q.to}` : ' 起'}</td>
              <td>{q.ver}</td>
              <td title={q.src}>{q.src.length > 12 ? `${q.src.slice(0, 12)}…` : q.src}</td>
              <td>{q.status === '现行' ? <span className="rp-tag is-ok">现行</span> : <span className="rp-tag is-wait">{q.status}</span>}</td>
            </tr>)}{!shown.length&&<tr><td colSpan={8} role="status">现有数据没有劳动定额：库里没有定额主表，服务端也没有对应端点，因此本表不预置任何示例定额、对象与版本。</td></tr>}</tbody>
          </table>
        </div>
        <Pager page={Math.min(page, pages)} pages={pages} total={rows.length} size={PAGE_SIZE} onChange={setPage} />
        <p className="rp-muted">定额单位不统一（吨/班、支/班、%），<b>不能横向相加</b>；要合计只能在同一单位同一类型内合计。个人定额的生效期间结束会自动回落到所属职务定额，不需要人工删。</p>
      </section>

      <aside className="rp-detail" aria-label="定额详情">
        <header className="rp-detail-head"><small>{current.kind}定额 · {current.ver}</small><strong>{current.target}</strong></header>
        <dl className="rp-facts">
          <div><dt>类型</dt><dd>{current.type}</dd></div>
          <div><dt>定额值</dt><dd>{money(current.value)} {current.unit}</dd></div>
          <div><dt>生效</dt><dd>{current.from}{current.to ? ` → ${current.to}` : ' 起长期'}</dd></div>
          <div><dt>来源</dt><dd>{current.src}</dd></div>
          <div><dt>覆盖人数</dt><dd>{current.holders} 人</dd></div>
          <div><dt>口径</dt><dd>{current.basis}</dd></div>
        </dl>

        <div className="rp-block">
          <p className="rp-block-head"><strong>{asOf} 这天适用哪条</strong><small>个人 → 职务 → 上限</small></p>
          <p className="rp-formula">
            个人定额 <b>{effective.person.length}</b> 条生效，职务定额 <b>{effective.base.length}</b> 条生效，上限按 <b>{cap?.value ?? '—'}%</b>。
            {current.kind === '员工' && current.from <= asOf && (!current.to || current.to >= asOf)
              ? `当前选中条目在 ${asOf} 有效，覆盖同名职务定额。`
              : current.to && current.to < asOf
                ? `当前条目已于 ${current.to} 失效，那天按职务定额算。`
                : '当前条目在所选日期有效。'}
          </p>
        </div>

        <div className="rp-block">
          <p className="rp-block-head"><strong>工资草算怎么引用</strong><small>必须回显来源</small></p>
          <ul className="rp-facts" style={{border: 0, padding: 0}}>
            <div><dt>计件单价</dt><dd>来自职务体系系数</dd></div>
            <div><dt>定额来源</dt><dd>{current.target} · {current.ver}</dd></div>
            <div><dt>超产处理</dt><dd>超 {cap?.value ?? '—'}% 部分不计</dd></div>
            <div><dt>实际产量</dt><dd>取报工 · 不在此页录</dd></div>
          </ul>
        </div>

        <div className="js-actions">
          <button type="button" className="js-btn is-primary" disabled={!QUOTAS.length} title={QUOTAS.length?'':'没有定额条目，也没有定额写入端点，不能起草'} onClick={() => setMsg(`已起草 ${current.target} 的定额调整草稿（${current.ver} → V${Number(current.ver.slice(1)) + 1}），发布后仅影响生效日之后的工资期。`)}>起草调整</button>
          <button type="button" className="js-btn" disabled={!QUOTAS.length || current.type === '最高'} title={current.type === '最高' ? '最高定额是政策级参数，随薪酬政策整体发布，不单独停用' : '停用后该对象回落到上级定额'}>停用</button>
        </div>
        <p className="rp-muted">{current.type === '最高' ? '「停用」不可用：上限是政策参数，随薪酬政策整体发布。' : '停用后该对象回落到上级定额；已算过的工资期不重算。'}</p>

        <details className="rp-fold" open>
          <summary>这页不能干什么</summary>
          <ul>
            <li><strong>不记实际产量</strong><span>实际在报工，这里只定标准。</span></li>
            <li><strong>不直接改钱</strong><span>定额影响件数，单价由职务系数与工价决定。</span></li>
            <li><strong>不重算历史</strong><span>改定额不追溯已封存工资期。</span></li>
          </ul>
        </details>
      </aside>
    </div>
  </div>;
}
