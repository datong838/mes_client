// @ts-nocheck — N17 / SHOP-01 现场执行的真作业列表面板
// 增量新增：只负责「真对象可核」，不改原办理区 ExecutionWorkspace 的任何能力与维度。
// 端面（R22）：主区单列作业列表（工序作业 work_operation / 老库聚合任务），
// 右侧保留原「下一步交接」；空数据集显示真实计数与「去哪建」，不以本地案例充当现场任务。
import React from 'react';
import { useShopFloorWork, describeShopFloorWork } from './useShopFloorWork';

const nfmt = (v: number) => Number(v || 0).toLocaleString('zh-CN');

export default function ShopFloorWorklist() {
  const w = useShopFloorWork();
  const hasOps = w.operations.length > 0;
  const hasTasks = w.tasks.length > 0;
  return (
    <section className="execution-worklist" data-testid="shop-floor-worklist" aria-label="现场真作业对象">
      <header className="execution-worklist-head">
        <div>
          <small>现场执行</small>
          <h2>现场作业对象（真实底数，只读核对）</h2>
          <p className="ui-hint">先看工序作业与完工任务真对象，再决定是否登记实际开工；本区不代替派工、占用或报工办理。</p>
        </div>
      </header>
      <p className="execution-worklist-summary" role="status">{describeShopFloorWork(w)}</p>

      <div className="execution-worklist-cols">
        <div className="surface execution-worklist-main">
          <div className="ui-panel-head"><h3>工序作业</h3><span>{nfmt(w.operationsTotal)} 道</span></div>
          <p className="execution-worklist-note" data-testid="execution-missing-note">部分工序作业的物料名称在源数据里缺失，页面按原样显示「来源缺失」；这是数据现状，不是本页出错。</p>
          {hasOps ? (
            <table className="execution-worklist-table">
              <thead><tr><th>工单号</th><th>工序</th><th>物料</th><th>计划量</th><th>状态</th></tr></thead>
              <tbody>
                {w.operations.map((op) => (
                  <tr key={op.id}>
                    <td>{op.orderNo || '来源缺失'}</td>
                    <td>{op.opName || op.opCode || `第 ${op.sequenceNo} 道`}</td>
                    <td>{op.itemName || '来源缺失'}</td>
                    <td>{nfmt(op.plannedQty)} {op.uom || ''}</td>
                    <td>{op.status || '未标注'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="execution-worklist-empty">{w.loading ? '正在读取工序作业…' : w.error ? `读取未完成：${w.error}` : '当前无可核对的工序作业；到计划与排程发布已核准排期后，再回本页核对。'}</p>
          )}
          {w.operationStatuses.length > 0 && <p className="execution-worklist-foot">作业状态取值：{w.operationStatuses.join(' / ')}</p>}
        </div>

        <div className="surface execution-worklist-side">
          <div className="ui-panel-head"><h3>完工任务（按工序聚合）</h3><span>{nfmt(w.tasksTotal)} 组</span></div>
          {hasTasks ? (
            <table className="execution-worklist-table">
              <thead><tr><th>任务卡</th><th>工序/工位</th><th>已完工量</th><th>记录数</th></tr></thead>
              <tbody>
                {w.tasks.map((t) => (
                  <tr key={t.taskId}>
                    <td>{t.opCardNo || t.taskId}</td>
                    <td>{t.stationCode || t.productCode}</td>
                    <td>{nfmt(t.doneQty)}</td>
                    <td>{nfmt(t.recordCount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="execution-worklist-empty">{w.loading ? '正在读取完工任务…' : w.error ? `读取未完成：${w.error}` : '当前无可核对的完工任务；没有记录时本区如实显示 0，不补造任务。'}</p>
          )}
          <p className="execution-worklist-foot">这些是已完工事实，不等于本系统已派工占用；现场开工与报工仍按各自页面办理。</p>
        </div>
      </div>
    </section>
  );
}
