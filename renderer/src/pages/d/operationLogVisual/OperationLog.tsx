// @ts-nocheck — 视觉稿移植（九十四节）+ 2026-12-08 整页重写数据层
import React, {useEffect, useMemo, useState} from 'react';
// phosphor-icons 内联替换（视觉稿移植）
const Info=(p)=>p&&<svg width={p.size||20} height={p.size||20} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 7.5v3.6M8 5.2v.1"/></svg>;;
import Pager from '../../../components/visualShared/Pager';
import {useWorkspaceState} from '../customerDemand/WorkspaceSession';
import './operationLog.css';

// 操作日志：读老系统 czrz（19,124 行真实操作记录）。
// ── 数据契约（2026-12-08 实测）────────────────────────────────────────────────
// czrz 真实列：czlx 操作类型 / xname 操作人 / xdatetime 时间 / partname 模块 /
//              cs1~cs3 变更内容自由列。
// 可得：时间、操作人（工号，无姓名字典）、动作、对象（模块名）、变化（cs1~cs3 拼接）、编号。
// 不可得（源系统未记录，一律显示 —，不猜）：
//   · 来源（人工/AI/接口）—— czrz 无来源列
//   · 独立前值 / 后值 —— 老系统把改前改后混在 cs1~cs3 三个自由列里
//   · 请求号 —— 无
// 分页与筛选走服务端（端点支持 module / keyword / page / pageSize，并按时间正确排序）。
const PAGE = 10;
const ALL = '全部';

const textOr = (v) => (v === null || v === undefined || v === '' ? '—' : String(v));

export default function OperationLog() {
  const [kind, setKind] = useWorkspaceState('ol.kind.v1', ALL);
  const [keyword, setKeyword] = useWorkspaceState('ol.kw.v1', '');
  const [selected, setSelected] = useWorkspaceState('ol.sel.v1', '');
  const [page, setPage] = useState(1);

  const [api, setApi] = useState({loading: true, error: '', items: [], total: 0});
  // 模块下拉的候选：从首屏数据里取真实模块名（老系统模块名就是 partname 值域）
  const [modules, setModules] = useState([]);

  // 模块候选：挂载时取 200 条真实记录汇总（不是造清单，老系统模块名就是 partname 值域）
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/operationLog?page=1&pageSize=200', {headers: {Accept: 'application/json'}})
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((j) => {
        if (!alive) return;
        const freq = new Map();
        for (const it of j.items || []) if (it.target) freq.set(it.target, (freq.get(it.target) || 0) + 1);
        setModules([...freq.entries()].sort((a, b) => b[1] - a[1]).map(([m]) => m).slice(0, 12));
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    const timer = setTimeout(() => {
      setApi((s0) => ({...s0, loading: true, error: ''}));
      const qs = new URLSearchParams({page: String(page), pageSize: String(PAGE)});
      if (kind && kind !== ALL) qs.set('module', kind);
      if (keyword.trim()) qs.set('keyword', keyword.trim());
      fetch(`/api/tnet/page/operationLog?${qs.toString()}`, {headers: {Accept: 'application/json'}})
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
        .then((j) => {
          if (!alive) return;
          const items = (j.items || []).map((x) => ({
            id: x.id,
            at: x.createdAt,
            actor: x.operator,
            action: x.action,
            entity: x.target,
            detail: x.detail,
            source: null,
            before: null,
            after: null,
            note: null,
            ref: null,
          }));
          setApi({loading: false, error: '', items, total: j.total ?? 0});
        })
        .catch((e) => {
          if (alive) setApi((s0) => ({...s0, loading: false, error: (e && e.message) || '加载失败'}));
        });
    }, keyword ? 300 : 0);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [page, kind, keyword]);

  const rows = api.items;
  const pages = Math.max(1, Math.ceil(api.total / PAGE));
  const pageNo = Math.min(page, pages);
  const current = rows.find((e) => e.id === selected) || rows[0] || null;

  const kindOptions = useMemo(() => [ALL, ...modules], [modules]);

  return <div className="ol">
    <header className="ol-head">
      <div>
        <p className="eyebrow">PT-04 · 平台治理</p>
        <h1>操作日志</h1>
        <p className="ol-sub">谁在什么时候、对哪个对象、做了什么、变化是什么。现有系统只有增删改查四参，查不出业务含义；本页按现有数据 czrz 的原始记录如实呈现，<b>不编造来源与前后值</b>。</p>
      </div>
      <div className="ol-sum" role="group" aria-label="日志概况">
        <div><span>日志总数</span><strong>{api.loading ? '读取中' : api.total.toLocaleString('zh-CN')}</strong><small>条原始操作记录</small></div>
        <div><span>本页</span><strong>{rows.length}</strong><small>第 {pageNo} / {pages} 页</small></div>
        <div><span>数据源</span><strong>{api.loading ? '读取中' : api.error ? '失败' : '已接入'}</strong><small>czrz 操作日志表</small></div>
      </div>
    </header>

    <div className="ol-layout">
      <section className="ol-list">
        <div className="ol-bar">
          <label className="ol-select">对象
            <select value={kind} onChange={(e) => { setKind(e.target.value); setPage(1); }}>
              {kindOptions.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </label>
          <label className="ol-select">来源
            <select value={ALL} disabled title="现有系统 czrz 未记录来源（人工/AI/接口），故不可筛选">
              <option value={ALL}>{ALL}</option>
            </select>
          </label>
          <label className="ol-search">查操作人 / 动作 / 对象
            <input value={keyword} onChange={(e) => { setKeyword(e.target.value); setPage(1); }} placeholder="如 190507006、编辑、产品工程" />
          </label>
          {(kind !== ALL || keyword) && <button type="button" className="ol-link" onClick={() => { setKind(ALL); setKeyword(''); setPage(1); }}>清除筛选</button>}
        </div>

        {api.error && <div className="inline-note" role="alert"><span>操作日志加载失败（{api.error}）；请确认服务可用后刷新。</span></div>}
        {!api.error && <div className="inline-note" role="status"><span>数据源：czrz 操作日志（服务端分页与筛选）· 操作人为工号（本库无姓名字典）· 来源 / 独立前后值 / 请求号源系统未记录，显示为 — · 变化为 cs1~cs3 拼合 </span></div>}

        <div className="ol-scroll">
          <table className="ol-table">
            <colgroup><col style={{width: '15%'}} /><col style={{width: '12%'}} /><col style={{width: '14%'}} /><col style={{width: '16%'}} /><col style={{width: '20%'}} /><col style={{width: '9%'}} /><col style={{width: '14%'}} /></colgroup>
            <thead><tr><th>时间</th><th>操作人</th><th>动作</th><th>对象</th><th>变化</th><th>来源</th><th>编号</th></tr></thead>
            <tbody>{rows.map((e) => <tr key={e.id} className={e.id === current?.id ? 'is-selected' : ''}>
              <td>{textOr(e.at)}</td>
              <td>{textOr(e.actor)}</td>
              <td>{textOr(e.action)}</td>
              <td>{textOr(e.entity)}</td>
              <td className="ol-change">{textOr(e.detail)}</td>
              <td>{textOr(e.source)}</td>
              <td><button type="button" className="ol-key" onClick={() => setSelected(e.id)}>{textOr(e.id)}</button></td>
            </tr>)}</tbody>
          </table>
          {!rows.length && !api.loading && <p className="empty-state">{api.error ? '数据加载失败，见上方提示。' : '当前筛选没有记录。'}</p>}
        </div>
        <Pager page={pageNo} pages={pages} total={api.total} size={PAGE} unit="条" label="操作日志分页" onChange={setPage} />
      </section>

      <aside className="ol-detail" aria-label="日志详情">
        <header className="ol-detail-head">
          <div><small>{textOr(current?.at)} · {textOr(current?.id)}</small><strong>{textOr(current?.action)}</strong></div>
          <span className="ol-badge is-api">{textOr(current?.source)}</span>
        </header>
        <dl className="ol-facts">
          <div><dt>操作人</dt><dd>{textOr(current?.actor)}<small className="ol-muted">　工号，本库无姓名字典</small></dd></div>
          <div><dt>对象</dt><dd>{textOr(current?.entity)}</dd></div>
          <div><dt>变化</dt><dd>{textOr(current?.detail)}</dd></div>
          <div><dt>前值 / 后值</dt><dd>—<small className="ol-muted">　现有系统把改前改后混在 cs1~cs3，未分列</small></dd></div>
          <div><dt>请求号</dt><dd>—</dd></div>
        </dl>
        <div className="ol-block">
          <p className="ol-block-head"><strong>说明</strong><small>源表无说明列</small></p>
          <p className="ol-muted">本条没有单独的说明字段；变更内容见上方「变化」。</p>
        </div>

        <details className="ol-fold" open>
          <summary>这条能证明什么</summary>
          <ul>
            <li><strong>能证明</strong><span>动作发生过、谁做的、什么时间、对哪个模块、改了什么内容。</span></li>
            <li><strong>不能证明</strong><span>业务上是否合规——那是审批与规则的事，日志只记事实。</span></li>
            <li><strong>不可改</strong><span>日志只追写，不提供编辑与删除；纠错另记一条。</span></li>
          </ul>
        </details>
        <details className="ol-fold">
          <summary>这页不能干什么</summary>
          <ul>
            <li><strong>不撤销动作</strong><span>要撤回走原业务单据，不在这里反向执行。</span></li>
            <li><strong>不改历史</strong><span>没有编辑、没有删除按钮。</span></li>
            <li><strong>不做审计结论</strong><span>只给证据；责任认定走独立流程。</span></li>
          </ul>
        </details>
      </aside>
    </div>
  </div>;
}
