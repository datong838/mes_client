import React from 'react';
import { statusLabel } from '../../../lib/statusLabel';
import { useCollaborationReality } from './useCollaborationReality';

// N66 · PLN-03 跨岗协同 —— 各业务模块当前单据数量核对。
// 展示生产单、产品规格、收货单、报价单、采购单、协同任务与二次交付单的实际数量；
// 仅供查看，不办理、不修改任何业务数据。

const fmt = (v: number | null | undefined): string =>
  typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';

export default function CollaborationRealityReview() {
  const { loading, error, handoffSummary, handoffNote, tasksTotal, tasks, secondDeliveryTotal } =
    useCollaborationReality();

  return (
    <section
      className="collab-reality-review"
      data-testid="collaboration-reality-review"
      aria-label="跨岗协同数量核对"
    >
      <div className="ui-panel-head">
        <h3>跨岗协同数量核对</h3>
      </div>
      {loading ? (
        <p className="collab-reality-note">正在汇总交接单据与协同任务数量…</p>
      ) : error ? (
        <p className="collab-reality-empty">获取失败：{error}</p>
      ) : (
        <>
          <div className="collab-reality-grid">
            <div className="collab-reality-cell">
              <small>生产单</small>
              <strong>{fmt(handoffSummary?.productionOrders)}</strong>
            </div>
            <div className="collab-reality-cell">
              <small>产品规格</small>
              <strong>{fmt(handoffSummary?.specs)}</strong>
            </div>
            <div className="collab-reality-cell">
              <small>收货单</small>
              <strong>{fmt(handoffSummary?.receipts)}</strong>
            </div>
            <div className="collab-reality-cell">
              <small>报价单</small>
              <strong>{fmt(handoffSummary?.quotes)}</strong>
            </div>
            <div className="collab-reality-cell">
              <small>采购单</small>
              <strong>{fmt(handoffSummary?.purchaseOrders)}</strong>
            </div>
            <div className="collab-reality-cell">
              <small>协作任务</small>
              <strong>{fmt(tasksTotal)}</strong>
            </div>
            <div className="collab-reality-cell">
              <small>二次交付单</small>
              <strong>{fmt(secondDeliveryTotal)}</strong>
            </div>
          </div>
          {tasks.length > 0 ? (
            <div className="collab-reality-tasks">
              <small className="collab-reality-sub">协同任务样本</small>
              {tasks.map((t) => (
                <div className="collab-reality-task" key={t.id}>
                  <strong>{t.title}</strong>
                  <span>
                    {t.fromRole} → {t.toRole} · {statusLabel(t.status)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="collab-reality-note">当前没有协同任务记录；交接相关数量来自各业务模块的真实业务单据。</p>
          )}
          <p className="collab-reality-note">
            目前没有独立的交接事项记录；以上各类数量来自各业务模块当前的实际单据，并非协同任务条数。
          </p>
          {handoffNote ? <p className="collab-reality-note">{handoffNote}</p> : null}
          <p className="collab-reality-foot">
            以上为各业务模块当前的实际单据数量，仅供查看，不会修改任何业务数据。
          </p>
        </>
      )}
    </section>
  );
}
