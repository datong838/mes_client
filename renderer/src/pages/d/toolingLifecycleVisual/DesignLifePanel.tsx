// DesignLifePanel.tsx —— 在用模具设计寿命录入（2026-12-14，P16 §31）
//
// 来由：服务端 `GET/POST page/tooling-design-life` 早已存在（p2-gap.page.ts:1146），
// 返回 6,329 个在用模具编号（来自 legacy.full.modelInOut / mjsyjl 真实外发维修与试模记录），
// 并按「未录入优先」排序；POST 可写设计寿命模次。但前端一直没有任何入口，
// 导致「有服务、有数据、有写端点，端面为零」。
//
// 本组件只做一件事：把这批真实模具列出来，逐行录设计寿命（模次）。
// 不编造模具号、不预设寿命值；未录入显示「未录入」，已录入显示真值与录入时间。
import React, { useCallback, useEffect, useState } from 'react';

const API = '/api/tnet/page/tooling-design-life';
const PAGE_SIZE = 10;

type Row = {
  moldCode: string;
  designLifeCounts: number | null;
  recordedBy: string;
  recordedAt: string;
};

export default function DesignLifePanel() {
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API}?page=${page}&pageSize=${PAGE_SIZE}`, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      setRows(Array.isArray(data.items) ? data.items : []);
      setTotal(Number(data.total) || 0);
    } catch (e) {
      setError(String((e as Error)?.message || e));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { void load(); }, [load]);

  const save = async (moldCode: string) => {
    const raw = (draft[moldCode] ?? '').trim();
    const counts = Number(raw);
    if (!raw || !Number.isFinite(counts) || counts <= 0) {
      setMsg(`${moldCode}：设计寿命要填正整数模次（大于 0），未提交。`);
      return;
    }
    setBusy(moldCode);
    setMsg('');
    try {
      const res = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ moldCode, maxUsageCount: counts, by: '寿命录入岗' }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.message || 'HTTP ' + res.status);
      setMsg(`${moldCode}：已录入设计寿命 ${counts} 模次。`);
      setDraft((d) => ({ ...d, [moldCode]: '' }));
      await load();
    } catch (e) {
      setMsg(`${moldCode}：录入失败（${String((e as Error)?.message || e)}），未写入。`);
    } finally {
      setBusy('');
    }
  };

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const recorded = rows.filter((r) => r.designLifeCounts !== null).length;

  return (
    <section className="surface" aria-label="在用模具设计寿命录入">
      <header className="lifecycle-section-heading">
        <div>
          <h2>在用模具 · 设计寿命录入</h2>
          <p>清单来自真实外发维修与试模记录（在用模具 {total.toLocaleString('zh-CN')} 个，未录入优先排列）。设计寿命是模次上限，剩余寿命 = 设计寿命 − 已用模次。</p>
        </div>
        <span className="lifecycle-tag">本页 {recorded} / {rows.length} 已录</span>
      </header>

      {error && <p className="lifecycle-form-note" role="status">设计寿命清单读取失败（{error}）；本表不展示任何本地模具。</p>}
      {msg && <p className="lifecycle-form-note" role="status">{msg}</p>}

      <div className="lifecycle-table-scroll">
        <table className="lifecycle-table">
          <thead>
            <tr>
              <th>模具编号</th>
              <th>设计寿命（模次）</th>
              <th>录入人</th>
              <th>录入时间</th>
              <th>录入 / 修改</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.moldCode}>
                <td><strong>{r.moldCode}</strong></td>
                <td>{r.designLifeCounts === null ? '未录入' : r.designLifeCounts.toLocaleString('zh-CN')}</td>
                <td>{r.recordedBy || '—'}</td>
                <td>{r.recordedAt ? r.recordedAt.slice(0, 19).replace('T', ' ') : '—'}</td>
                <td>
                  <input
                    aria-label={`${r.moldCode} 设计寿命模次`}
                    inputMode="numeric"
                    placeholder="模次"
                    style={{ width: 92, height: 30, border: '1px solid #cedcf2', borderRadius: 7, padding: '2px 8px', fontSize: 12 }}
                    value={draft[r.moldCode] ?? ''}
                    onChange={(e) => setDraft((d) => ({ ...d, [r.moldCode]: e.target.value }))}
                  />
                  <button
                    type="button"
                    className="link"
                    disabled={busy === r.moldCode}
                    onClick={() => void save(r.moldCode)}
                  >
                    {busy === r.moldCode ? '提交中…' : (r.designLifeCounts === null ? '录入' : '改值')}
                  </button>
                </td>
              </tr>
            ))}
            {!rows.length && !loading && !error && (
              <tr><td colSpan={5} role="status">现有数据没有在用模具记录（外发维修与试模记录均为 0），本表不预置示例模具号。</td></tr>
            )}
            {loading && !rows.length && (
              <tr><td colSpan={5} role="status">正在读取在用模具清单…</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="lifecycle-form-note">
        第 {page} / {pages} 页 · 共 {total.toLocaleString('zh-CN')} 个在用模具。
        <button type="button" className="link" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>上一页</button>
        <button type="button" className="link" disabled={page >= pages} onClick={() => setPage((p) => Math.min(pages, p + 1))}>下一页</button>
        录入只写设计寿命本身，不改模具技术资格、保管位置与实际使用记录。
      </p>
    </section>
  );
}
