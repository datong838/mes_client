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
const QUOTAS = [
  {id: 'Q-01', target: '挤压主机手', kind: '职务', type: '计件', value: 8.5, unit: '吨/班', from: '2026-07-01', to: '', ver: 'V4', src: '生产定额政策 2026-07', status: '现行', holders: 6, basis: '按 8 小时班、Φ120 棒折算'},
  {id: 'Q-02', target: '挤压副手', kind: '职务', type: '计件', value: 8.5, unit: '吨/班', from: '2026-07-01', to: '', ver: 'V4', src: '生产定额政策 2026-07', status: '现行', holders: 4, basis: '与主机手同线，按同班产量'},
  {id: 'Q-03', target: '拉伸工', kind: '职务', type: '计件', value: 6.0, unit: '吨/班', from: '2026-07-01', to: '', ver: 'V3', src: '生产定额政策 2026-07', status: '现行', holders: 5, basis: '按精整完工吨'},
  {id: 'Q-04', target: '矫直工', kind: '职务', type: '计件', value: 6.0, unit: '吨/班', from: '2026-07-01', to: '', ver: 'V3', src: '生产定额政策 2026-07', status: '现行', holders: 4, basis: '与拉伸连岗'},
  {id: 'Q-05', target: '喷粉工', kind: '职务', type: '计件', value: 1800, unit: '支/班', from: '2026-09-01', to: '', ver: 'V2', src: '喷涂车间定额 2026-09', status: '现行', holders: 6, basis: '按 6 米定尺折算，短料另计'},
  {id: 'Q-06', target: '包装工', kind: '职务', type: '计件', value: 2200, unit: '支/班', from: '2026-09-01', to: '', ver: 'V2', src: '喷涂车间定额 2026-09', status: '现行', holders: 5, basis: '含贴标与打托'},
  {id: 'Q-07', target: '装卸杂工', kind: '职务', type: '杂工', value: 12, unit: '吨/班', from: '2026-01-01', to: '', ver: 'V1', src: '仓储辅助定额', status: '现行', holders: 3, basis: '无机台产出，按过磅吨计'},
  {id: 'Q-08', target: '转料杂工', kind: '职务', type: '杂工', value: 8, unit: '吨/班', from: '2026-01-01', to: '', ver: 'V1', src: '仓储辅助定额', status: '现行', holders: 2, basis: '含库位间倒运'},
  {id: 'Q-09', target: '陈晓', kind: '员工', type: '计件', value: 9.2, unit: '吨/班', from: '2026-10-01', to: '', ver: 'V1', src: '技能津贴协议 2026-10', status: '现行', holders: 1, basis: '个人定额覆盖职务定额（主机手 8.5）'},
  {id: 'Q-10', target: '李明', kind: '员工', type: '计件', value: 7.8, unit: '吨/班', from: '2026-10-15', to: '2027-01-14', ver: 'V1', src: '试用期定额（职务×0.92）', status: '现行', holders: 1, basis: '试用期内有效，到期自动回职务定额'},
  {id: 'Q-11', target: '周敏', kind: '员工', type: '计件', value: 9.2, unit: '吨/班', from: '2026-11-01', to: '2026-11-30', ver: 'V1', src: '顶岗协议 2026-11', status: '本月到期', holders: 1, basis: '顶主机手岗，月底回原职务'},
  {id: 'Q-12', target: '全厂计件岗', kind: '上限', type: '最高', value: 130, unit: '%', from: '2026-01-01', to: '', ver: 'V1', src: '薪酬政策 2026', status: '现行', holders: 32, basis: '超产最多按定额 130% 计，超出不计钱'},
];

const TABS = ['全部', '职务', '员工', '上限'];
const PAGE_SIZE = 10;

const money = v => v.toLocaleString('zh-CN', {maximumFractionDigits: 1});

export default function LaborQuota() {
  const [tab, setTab] = useWorkspaceState('lq.tab.v1', '全部');
  const [selected, setSelected] = useWorkspaceState('lq.sel.v1', 'Q-01');
  const [page, setPage] = useWorkspaceState('lq.page.v1', 1);
  const [asOf, setAsOf] = useState('2026-11-20');
  const [msg, setMsg] = useState('');

  const rows = useMemo(() => QUOTAS.filter(q => tab === '全部' || q.kind === tab), [tab]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const shown = rows.slice((Math.min(page, pages) - 1) * PAGE_SIZE, Math.min(page, pages) * PAGE_SIZE);
  const current = QUOTAS.find(q => q.id === selected) || QUOTAS[0];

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
        <div><span>定额条目</span><strong>{QUOTAS.length}</strong><small>职务 8 · 个人 3 · 上限 1</small></div>
        <div><span>覆盖人数</span><strong>{QUOTAS.filter(q => q.type !== '最高').reduce((s, q) => s + q.holders, 0)} 人</strong><small>按现行定额</small></div>
        <div><span>个人定额</span><strong>{cover} 项</strong><small>{asOf} 生效</small></div>
        <div><span>当前试产目标</span><strong>0.6 吨/班</strong><small>3 台 × 22 天 ≈ 39.6 吨/月</small></div>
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
      <span className="rp-muted">定额 8.5 吨/班是<b>设备标准能力</b>（满负荷设计值）；当前试产期按 0.615 吨/班排产，16 台 × 22 天 ≈ 216.5 吨/月，与流转平衡表的月产 216.3 吨对得上——两套数是"标准"与"当前目标"的关系，不是矛盾。</span>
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
            </tr>)}</tbody>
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
            个人定额 <b>{effective.person.length}</b> 条生效，职务定额 <b>{effective.base.length}</b> 条生效，上限按 <b>{cap.value}%</b>。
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
            <div><dt>超产处理</dt><dd>超 {cap.value}% 部分不计</dd></div>
            <div><dt>实际产量</dt><dd>取报工 · 不在此页录</dd></div>
          </ul>
        </div>

        <div className="js-actions">
          <button type="button" className="js-btn is-primary" onClick={() => setMsg(`已起草 ${current.target} 的定额调整草稿（${current.ver} → V${Number(current.ver.slice(1)) + 1}），发布后仅影响生效日之后的工资期。`)}>起草调整</button>
          <button type="button" className="js-btn" disabled={current.type === '最高'} title={current.type === '最高' ? '最高定额是政策级参数，随薪酬政策整体发布，不单独停用' : '停用后该对象回落到上级定额'}>停用</button>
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
