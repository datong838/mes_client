/**
 * 首页数据概览条
 *
 * 用途：演练/汇报时第一屏就能看到"库里到底有多少东西"，不用先点进某个业务页。
 * 数据来自 GET /api/tnet/page/systemOverview（每张表都是 count(*)，带主键，很快）。
 * 每张卡片点击进入对应页面，避免"看到数字却找不到地方看"。
 */
import React from 'react';

interface OverviewCard {
  key: string;
  label: string;
  value: number;
  link: string;
}

interface OverviewPayload {
  cards: OverviewCard[];
  source?: { kinds: number };
  note?: string;
}

export const SystemOverview: React.FC = () => {
  const [data, setData] = React.useState<OverviewPayload | null>(null);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    let alive = true;
    fetch('/api/tnet/page/systemOverview', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((b: OverviewPayload) => alive && setData(b))
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, []);

  if (error) {
    return (
      <div className="error-banner" role="alert">
        概览加载失败：{error}
      </div>
    );
  }

  return (
    <section className="sys-overview" aria-label="系统数据概览">
      <div className="sys-overview__grid">
        {(data?.cards ?? []).map((c) => (
          <a key={c.key} className="sys-card" href={c.link}>
            <span className="sys-card__label">{c.label}</span>
            <strong className="sys-card__value">{c.value.toLocaleString('zh-CN')}</strong>
          </a>
        ))}
        {!data
          ? Array.from({ length: 6 }).map((_, i) => (
              <span key={i} className="sys-card is-loading" aria-hidden="true" />
            ))
          : null}
      </div>
      {data ? (
        <p className="sys-overview__note">
          {data.source ? `留档 ${data.source.kinds} 类` : ''}
          {data.note ? ` · ${data.note}` : ''}
        </p>
      ) : null}
    </section>
  );
};
