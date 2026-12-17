// @ts-nocheck — 待排期订单浮层（2026-12-15 正向口径：客户订单确认 → 三段 A/B/C → 勾选重排）
import React, { useEffect, useMemo, useState } from 'react';

const PAGE_SIZE = 20;
const API_POOL = '/api/tnet/page/schedule-pool';
const SEG_LABEL = {
  A: '在制未完',
  B: '未进车间',
};
const SEG_HINT = {
  A: '排产项目还有未完量，继续排',
  B: '还没进车间，按产品标准路线展开',
};

export default function SchedulePoolModal({ open, onClose, onDone }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [seg, setSeg] = useState('');
  const [cust, setCust] = useState('');
  const [dueFrom, setDueFrom] = useState('');
  const [dueTo, setDueTo] = useState('');
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [repicking, setRepicking] = useState(false);
  const [repickError, setRepickError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_POOL}?page=1&pageSize=5000`, { headers: { Accept: 'application/json' } });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.message || `HTTP ${res.status}`);
      const list = Array.isArray(json.items) ? json.items : [];
      setItems(list);
      setSummary(json.summary || null);
      // 池内只剩 A（在制未完）+ B（未进车间），默认全部勾选；已产未发已过滤不返回
      const init = new Set<string>();
      for (const it of list) init.add(it.orderId);
      setSelected(init);
      setPage(1);
    } catch (e) {
      setError(String(e?.message || e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    setSeg('');
    setCust('');
    setDueFrom('');
    setDueTo('');
    setKeyword('');
    setRepickError('');
    load();
  }, [open]);

  // 客户下拉选项（按公司名合并同公司多客户码，余量降序）
  const customerOptions = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; count: number }>();
    for (const it of items) {
      const name = it.customerName || it.khdm;
      const c = map.get(name) || { name, qty: 0, count: 0 };
      c.qty += it.remainQty;
      c.count += 1;
      map.set(name, c);
    }
    return [...map.values()].sort((a, b) => b.qty - a.qty);
  }, [items]);

  // 头部汇总（与列表池一致）
  const stat = useMemo(() => {
    const orders = new Set(items.map((x) => x.orderNo));
    return {
      orders: orders.size,
      lines: items.length,
      customers: customerOptions.length,
      remainQty: Math.round(items.reduce((s, x) => s + x.remainQty, 0)),
      remainPieces: items.reduce((s, x) => s + x.remainPieces, 0),
      segA: items.filter((x) => x.segment === 'A').length,
      segB: items.filter((x) => x.segment === 'B').length,
    };
  }, [items, customerOptions]);

  // 交期起至范围（from ~ to，空 = 不限）
  const clearDue = () => {
    setDueFrom('');
    setDueTo('');
    setPage(1);
  };

  const filtered = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return items.filter((it) =>
      (seg ? it.segment === seg : true) &&
      (cust ? (it.customerName || it.khdm) === cust : true) &&
      (!dueFrom || it.dueDate >= dueFrom) &&
      (!dueTo || it.dueDate <= dueTo) &&
      (kw ? `${it.orderNo}${it.product}${it.customerName}${it.customerShort}`.toLowerCase().includes(kw) : true),
    );
  }, [items, seg, cust, dueFrom, dueTo, keyword]);

  // 按客户分组（保持 EDD 顺序：组内按交期升序）
  const groups = useMemo(() => {
    const map = new Map();
    for (const it of filtered) {
      const key = `${it.khdm}|${it.customerName}`;
      const g = map.get(key) || { key, khdm: it.khdm, name: it.customerName, short: it.customerShort, items: [] };
      g.items.push(it);
      map.set(key, g);
    }
    return [...map.values()].map((g) => {
      g.items.sort((a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : a.orderNo.localeCompare(b.orderNo) || String(a.lineNo).localeCompare(String(b.lineNo))));
      return g;
    }).sort((a, b) => {
      const qa = a.items.reduce((s, x) => s + x.remainQty, 0);
      const qb = b.items.reduce((s, x) => s + x.remainQty, 0);
      return qb - qa;
    });
  }, [filtered]);

  // 分页：按行数切页（一段可能跨页，续页会重复组头）
  const pages = useMemo(() => {
    const out = [];
    let cur = { rows: [], count: 0 };
    for (const g of groups) {
      let chunk = [];
      for (const it of g.items) {
        chunk.push({ group: g, item: it });
        if (cur.count + chunk.length >= PAGE_SIZE) {
          // 先塞满当前页
          const remain = PAGE_SIZE - cur.count;
          const fit = chunk.slice(0, remain);
          const rest = chunk.slice(remain);
          if (fit.length) {
            cur.rows.push(...fit);
            cur.count += fit.length;
          }
          out.push(cur);
          cur = { rows: [], count: 0 };
          chunk = rest;
        }
      }
      if (chunk.length) {
        cur.rows.push(...chunk);
        cur.count += chunk.length;
      }
    }
    if (cur.count > 0) out.push(cur);
    return out;
  }, [groups]);

  const pagesCount = Math.max(1, pages.length);
  const pageNo = Math.min(page, pagesCount);
  const pageRows = pages[pageNo - 1]?.rows || [];

  const toggle = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };
  const toggleGroup = (g) => {
    const ids = g.items.map((x) => x.orderId);
    const allOn = ids.every((id) => selected.has(id));
    setSelected((prev) => {
      const next = new Set(prev);
      for (const id of ids) { if (allOn) next.delete(id); else next.add(id); }
      return next;
    });
  };

  const doRepick = async () => {
    const ids = [...selected];
    if (!ids.length) { setRepickError('至少勾选 1 条订单行再重新排期'); return; }
    setRepicking(true);
    setRepickError('');
    try {
      const res = await fetch(`${API_POOL}/repick`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ orderIds: ids }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.message || `HTTP ${res.status}`);
      onDone?.(json);
      onClose?.();
    } catch (e) {
      setRepickError(String(e?.message || e));
    } finally {
      setRepicking(false);
    }
  };

  if (!open) return null;

  let lastGroupKey = '';
  return (
    <div className="sb-pool-mask" role="dialog" aria-modal="true" aria-label="待排期订单">
      <div className="sb-pool-dialog">
        <div className="sb-pool-head">
          <div>
            <strong>待排期订单（正向客户订单池）</strong>
            <small>
              {!loading && !error
                ? `已确认订单 ${stat.orders} 单 / ${stat.lines} 行 · ${stat.customers} 家客户 · 未发余量 ${stat.remainQty.toLocaleString('zh-CN')}（约 ${stat.remainPieces.toLocaleString('zh-CN')} 支） · 窗口 ${summary?.window?.from ?? '—'} ～ 未来`
                : '读取中…'}
            </small>
          </div>
          <button type="button" className="sb-pool-close" onClick={onClose} disabled={repicking}>关闭</button>
        </div>

        <div className="sb-pool-toolbar sb-pool-segbar">
          <div className="sb-pool-segs" role="group" aria-label="按段筛选">
            {[['', '全部', stat.lines], ['A', 'A 在制未完', stat.segA], ['B', 'B 未进车间', stat.segB]].map(([id, name, n]) => (
              <button type="button" key={id} aria-pressed={seg === id} onClick={() => { setSeg(id); setPage(1); }}>
                {name}（{n}）
              </button>
            ))}
          </div>
        </div>
        <div className="sb-pool-toolbar">
          <select
            className="sb-pool-customer"
            value={cust}
            aria-label="按客户筛选"
            title="按客户筛选"
            onChange={(e) => { setCust(e.target.value); setPage(1); }}
          >
            <option value="">全部客户（{stat.customers}）</option>
            {customerOptions.map((c) => (
              <option key={c.name} value={c.name}>{c.name}（{c.count} 行）</option>
            ))}
          </select>
          <span className="sb-pool-due-wrap">
            <span className="sb-pool-due-label">交期</span>
            <input
              type="date"
              className="sb-pool-date"
              value={dueFrom}
              max={dueTo || undefined}
              aria-label="交期起"
              title="交期起"
              onChange={(e) => {
                const v = e.target.value;
                setDueFrom(v);
                if (v && dueTo && v > dueTo) setDueTo(v);
                setPage(1);
              }}
            />
            <span className="sb-pool-due-sep">至</span>
            <input
              type="date"
              className="sb-pool-date"
              value={dueTo}
              min={dueFrom || undefined}
              aria-label="交期至"
              title="交期至"
              onChange={(e) => {
                const v = e.target.value;
                setDueTo(v);
                if (v && dueFrom && v < dueFrom) setDueFrom(v);
                setPage(1);
              }}
            />
            {(dueFrom || dueTo) ? <button type="button" className="sb-pool-due-quick" onClick={clearDue}>清空</button> : null}
          </span>
          <input
            className="sb-pool-search"
            type="search"
            value={keyword}
            placeholder="按订单号 / 产品 / 客户筛选"
            onChange={(e) => { setKeyword(e.target.value); setPage(1); }}
          />
          <span className="sb-pool-count">已勾选 <b>{selected.size}</b> / {items.length} 行</span>
        </div>

        <div className="sb-pool-body">
          {loading && <p className="sb-pool-empty">正在读取待排期订单…</p>}
          {!loading && error && <p className="sb-pool-empty is-err">读取失败：{error}</p>}
          {!loading && !error && !pageRows.length && <p className="sb-pool-empty">没有符合条件的待排期订单。</p>}
          {!loading && !error && pageRows.length > 0 && (
            <table className="sb-pool-table">
              <thead>
                <tr>
                  <th style={{ width: 30 }} />
                  <th>订单</th>
                  <th>需求（产品 / 余量）</th>
                  <th>交期</th>
                  <th>是否过期</th>
                  <th>客户</th>
                  <th>段</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map(({ group, item }, i) => {
                  const showHead = group.key !== lastGroupKey;
                  if (showHead) lastGroupKey = group.key;
                  const ids = group.items.map((x) => x.orderId);
                  const onCount = ids.filter((id) => selected.has(id)).length;
                  const allOn = onCount === ids.length;
                  return (
                    <React.Fragment key={item.orderId}>
                      {showHead && (
                        <tr className="sb-pool-group-row">
                          <td colSpan={7}>
                            <label className="sb-pool-group-label">
                              <input
                                type="checkbox"
                                checked={allOn}
                                ref={(el) => { if (el) el.indeterminate = onCount > 0 && !allOn; }}
                                onChange={() => toggleGroup(group)}
                              />
                              <strong>{group.short || group.name}</strong>
                              <small>{group.name} · {group.items.length} 行 · 余量 {Math.round(group.items.reduce((s, x) => s + x.remainQty, 0)).toLocaleString('zh-CN')}（约 {group.items.reduce((s, x) => s + x.remainPieces, 0).toLocaleString('zh-CN')} 支）</small>
                            </label>
                          </td>
                        </tr>
                      )}
                      <tr className={selected.has(item.orderId) ? '' : 'is-unchecked'}>
                        <td>
                          <input type="checkbox" checked={selected.has(item.orderId)} onChange={() => toggle(item.orderId)} aria-label={`勾选订单 ${item.orderNo} 行 ${item.lineNo}`} />
                        </td>
                        <td><strong>{item.orderNo}</strong><small className="sb-pool-sub">第 {item.lineNo} 行</small></td>
                        <td>{item.product}<small className="sb-pool-sub">余量 {Number(item.remainQty).toLocaleString('zh-CN')}（约 {Number(item.remainPieces).toLocaleString('zh-CN')} 支）</small></td>
                        <td>{item.dueDate}</td>
                        <td>{item.overdueDays > 0 ? <span className="sb-pool-overdue">已逾期 {item.overdueDays} 天</span> : <span className="sb-pool-ontime">未到期</span>}</td>
                        <td>{item.customerShort || item.customerName}</td>
                        <td><span className={`sb-pool-seg is-${item.segment}`} title={SEG_HINT[item.segment]}>{item.segment} {SEG_LABEL[item.segment]}</span></td>
                      </tr>
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="sb-pool-foot">
          <div className="sb-pool-pager">
            <button type="button" disabled={pageNo <= 1} onClick={() => setPage(pageNo - 1)}>上一页</button>
            <span>第 {pageNo} / {pagesCount} 页 · 共 {filtered.length} 行</span>
            <button type="button" disabled={pageNo >= pagesCount} onClick={() => setPage(pageNo + 1)}>下一页</button>
          </div>
          <div className="sb-pool-actions">
            {repickError && <span className="sb-pool-repick-err">重排失败：{repickError}</span>}
            <button type="button" className="sb-pool-cancel" onClick={onClose} disabled={repicking}>取消</button>
            <button type="button" className="sb-pool-go" onClick={doRepick} disabled={repicking || loading}>
              {repicking ? '正在按勾选重新排期…' : `按勾选重新排期（${selected.size} 行）`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
