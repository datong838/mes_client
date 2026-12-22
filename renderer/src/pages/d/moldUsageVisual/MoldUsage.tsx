// @ts-nocheck — 视觉稿移植（九十五节）；2026-12-10 接真数据
/**
 * 模具使用与维护提醒 —— 数据来自 /api/tnet/page/moldUsage（老库 mjsyjl 6,805 行使用记录）
 *
 * 真实字段与缺口的对照（照「数据实事求是」，缺就写缺，不编）：
 *   · moldCode / moldName：模具号 / 产品码（老库里 moldName 存的其实是产品编码 XD-01-xxxx）
 *   · usageCount：累计使用次数
 *   · maxUsageCount：**实测全为 0**，老库没有维护参考值 → 页面显示「来源缺失」，不算百分比
 *   · statusRaw：老库 mjzt 实测 01/02/03/08/13/14 六值——字典已从老系统客户端 SQL 逆向（拍板总表 C1）：01 待试模验收/02 排产/03 已报废/08 申请报废/13 试样/14 正常使用
 *   · lastUsedAt：最近使用时间
 *   · 机台 / 班组 / 操作人：machineCode/teamCode 多为空 → 空就显示「来源缺失」
 */
import { MJZT_LABELS, domainStatusLabel } from '../../../lib/statusLabel.js';
import React, { useEffect, useMemo, useState } from 'react';
import './moldUsage.css';

const dash = (v) => (v === null || v === undefined || v === '' ? '来源缺失' : String(v));

export default function MoldUsage() {
  // C1（B110）：mjzt 字典共享库（拍板总表 2026-12-21 逆向：老系统客户端内嵌 SQL case 原文，三窗体互证）
  const statusLabel = (raw: string | null | undefined) => domainStatusLabel(MJZT_LABELS, raw) ?? `状态待核（原值 ${(raw ?? '').trim()}）`;

  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState('');
  const pageSize = 20;

  useEffect(() => {
    let alive = true;
    setLoading(true); setError('');
    fetch(`/api/tnet/page/moldUsage?page=${page}&pageSize=${pageSize}`)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d) => {
        if (!alive) return;
        setItems(d.items || []); setTotal(d.total || 0); setNote(d.note || '');
        const first = (d.items || [])[0];
        if (first && !(d.items || []).some((x) => x.id === selected)) setSelected(first.id);
      })
      .catch((e) => { if (alive) setError(String(e?.message || e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [page]);

  const rows = useMemo(
    () => items.filter((x) => !q.trim() || `${x.moldCode}${x.moldName}${x.journalNo}`.includes(q.trim())),
    [items, q]);
  const mold = rows.find((x) => x.id === selected) || rows[0] || items[0] || null;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return <main className="mud-page">
    <header className="mud-header"><div><p>模具管理 / 使用与寿命</p><h1>模具使用与维护提醒</h1><span>按模具查看累计使用次数、最近使用时间与状态。共 {total.toLocaleString()} 条使用记录。</span></div><a href="#tooling-journey">返回模具跟进</a></header>
    <div className="mud-notice">使用次数取自现有使用记录；维护参考值尚未录入，因此不显示剩余次数；模具状态现有资料没有名称对照，暂按代码显示。</div>
    <div className="mud-layout">
      <section className="mud-card">
        <h2>选择模具</h2>
        <p>第 {page} / {pageCount} 页 · 本页 {rows.length} 条。按模具号或产品码在当前页内筛选。</p>
        <label className="mud-task-search"><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="模具号 / 产品码 / 流水号" /></label>
        <div className="mud-list">{rows.map((item) => <button type="button" key={item.id} aria-pressed={selected === item.id} onClick={() => setSelected(item.id)}>
          <span><strong>{dash(item.moldName)}</strong><small>{dash(item.moldCode)}</small></span><em>{statusLabel(item.statusRaw)}</em>
        </button>)}</div>
        <div className="mud-pager" style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>上一页</button>
          <button type="button" disabled={page >= pageCount || loading} onClick={() => setPage((p) => Math.min(pageCount, p + 1))}>下一页</button>
        </div>
        {loading && <p>正在读取使用记录…</p>}
        {error && <p>读取失败：{error}</p>}
      </section>
      {mold && <section className="mud-card mud-detail" aria-live="polite">
        <div className="mud-title"><div><p>{dash(mold.moldCode)}</p><h2>{dash(mold.moldName)}</h2></div><span>{statusLabel(mold.statusRaw)}</span></div>
        <div className="mud-stats">
          <div><span>累计使用</span><strong>{mold.usageCount == null ? '来源缺失' : `${Number(mold.usageCount).toLocaleString()} 次`}</strong></div>
          <div><span>维护参考值</span><strong>来源缺失</strong></div>
          <div><span>近期实冲 / 产出</span><strong>{mold.actualShots ? `${mold.actualShots} 次` : '来源缺失'} / {mold.outputTon ? `${mold.outputTon} 吨` : '来源缺失'}</strong></div>
        </div>
        <p>最近使用：{dash(mold.lastUsedAt)}；机台 {dash(mold.machineCode)}；班组 {dash(mold.teamCode)}；操作人 {dash(mold.operator)}。</p>
        <h3>本次使用记录</h3>
        <div className="mud-history">
          <button type="button" className="mud-record-choice" aria-pressed="true">
            <span>{dash(mold.lastUsedAt)}</span><strong>流水 {dash(mold.journalNo)}</strong><b>{mold.usageCount == null ? '—' : `${mold.usageCount} 次`}</b>
          </button>
        </div>
        <div className="mud-next"><strong>当前核对与下一步</strong><p>维护参考值缺失，无法算出「距维护还差多少次」；如需提醒阈值，需业务提供维护基准（本页只给累计使用次数）。</p><a href="#mold-life-demo">查看寿命与维护 →</a></div>
      </section>}
    </div>
    {note && <p className="mud-notice">{note}</p>}
  </main>;
}
