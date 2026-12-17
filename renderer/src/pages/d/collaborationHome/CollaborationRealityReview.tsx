import React from 'react';
import { useCollaborationReality } from './useCollaborationReality';

// N66 · PLN-03 跨岗协同 —— 真口径只读核对区。
// 展示 collaboration-handoff-reality 五类真单 / collaboration/tasks / orderSecondDelivery/list；
// 只读核对，不办理、不写任何业务状态。

const fmt = (v: number | null | undefined): string =>
  typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('zh-CN') : '—';

export default function CollaborationRealityReview() {
  const { loading, error, handoffSummary, handoffNote, tasksTotal, tasks, secondDeliveryTotal } =
    useCollaborationReality();

  return (
    <section
      className="collab-reality-review"
      data-testid="collaboration-reality-review"
      aria-label="跨岗协同真口径底数核对"
    >
      <div className="ui-panel-head">
        <h3>跨岗协同真口径底数（只读核对）</h3>
      </div>
      {loading ? (
        <p className="collab-reality-note">正在读取交接真单与协同任务底数…</p>
      ) : error ? (
        <p className="collab-reality-empty">读取失败：{error}</p>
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
              <small className="collab-reality-sub">协同任务样本（collaboration/tasks）</small>
              {tasks.map((t) => (
                <div className="collab-reality-task" key={t.id}>
                  <strong>{t.title}</strong>
                  <span>
                    {t.fromRole} → {t.toRole} · {t.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="collab-reality-note">协作任务 0 条：协作任务表尚未建立，交接事实按各业务域最近真单取数。</p>
          )}
          <p className="collab-reality-note">现有数据没有交接事项表（0 行）：五类底数是各业务域真实单据行数，不是协作任务记录。</p>
          {handoffNote ? <p className="collab-reality-note">{handoffNote}</p> : null}
          <p className="collab-reality-foot">
            来源：GET /api/tnet/page/collaboration-handoff-reality · /api/tnet/page/collaboration/tasks ·
            /api/tnet/page/orderSecondDelivery/list · 只读核对，不写任何业务状态。
          </p>
        </>
      )}
    </section>
  );
}
