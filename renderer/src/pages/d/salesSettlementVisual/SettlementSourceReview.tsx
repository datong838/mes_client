// @ts-nocheck — N43 / FIN-01 结算来源真对象核对面板
// 增量新增：只负责「8 类来源逐类可核」，不改原办理区（各场景结算案例 / 来源准备 / 价税确认）。
// 端面（R22）：列 settlement-sources 的 kinds（真行/无承载表/阻断原因），historyComplete=false 如实说明。
import React, { useEffect, useState } from 'react';

interface Kind {
  kind: string;
  label: string;
  direction: string;
  truth: string;
  ready: boolean;
  total: number;
  blockedReason: string;
}

const EMPTY = { loading: true, error: '', kinds: [] as Kind[], historyComplete: false, note: '' };
const nfmt = (v: number) => Number(v || 0).toLocaleString('zh-CN');

export default function SettlementSourceReview() {
  const [s, setS] = useState(EMPTY);
  useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/settlement-sources', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((d: any) => {
        if (alive) setS({
          loading: false, error: '', kinds: d?.kinds || [],
          historyComplete: d?.historyComplete === true, note: d?.note || '',
        });
      })
      .catch((e: any) => { if (alive) setS({ ...EMPTY, loading: false, error: String(e?.message || e) }); });
    return () => { alive = false; };
  }, []);
  const ready = s.kinds.filter(k => k.ready).length;
  return (
    <section className="sst-source-review" data-testid="settlement-source-review" aria-label="结算来源逐类核对">
      <header className="ui-panel-head">
        <h3>结算来源（8 类逐类核对，只读）</h3>
        <span>{ready}/{s.kinds.length} 类有记录</span>
      </header>
      <p className="sst-focus-note" role="status">
        {s.loading ? '正在核对结算来源记录…' : s.error ? `读取失败：${s.error}` : `8 类结算来源中 ${ready} 类有记录可核，其余暂无对应记录；已结回指数据暂缺，历史结算完整性${s.historyComplete ? '完整' : '暂不能核'}，本页不显示可结余量正数。`}
      </p>
      {s.kinds.length > 0 ? (
        <table className="sst-source-table">
          <thead><tr><th>来源</th><th>方向</th><th>记录数</th><th>状态</th></tr></thead>
          <tbody>
            {s.kinds.map((k) => (
              <tr key={k.kind}>
                <td>{k.label || k.kind}</td>
                <td>{k.direction || '—'}</td>
                <td>{nfmt(k.total)}</td>
                <td>{k.ready ? '可核' : (k.blockedReason ? '暂不纳入核对' : '无记录')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="sst-focus-note">{s.loading ? '正在读取来源…' : s.error ? `读取未完成：${s.error}` : '当前无可核对来源。sources 为空时不补造。'}</p>
      )}
      <p className="sst-focus-note">来源可核不等于已结算；结算单与分摊表暂无记录，结算登记与开票收款在其他页另行办理。</p>
    </section>
  );
}
