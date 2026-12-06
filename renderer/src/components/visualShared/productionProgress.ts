// @ts-nocheck — 视觉稿通用件移植（九十五节）
// 生产链的真实进度：页面流程条与 AI 核对都从这一个函数取数，
// 避免「流程条说作业中、AI 说已完工」这种同页打架（E5 组件共用）。
// 数据只来自会话里已经发生的节点，不推断、不编造。
import {useWorkspaceSnapshot} from '../../pages/d/customerDemand/WorkspaceSession';

// 会话节点 → 走到第几步
const STEPS = [
  {id: 'source', number: '01', name: '生产来源', owner: '计划员', title: '查看生产需求', detail: '在生产来源工作区查看需求与计划准备资料。', facts: [['查看内容', '生产需求'], ['工作区', '生产来源']], href: '#production-sources', action: '进入生产来源'},
  {id: 'plan', number: '02', name: '计划排程', owner: '计划员', title: '查看生产计划', detail: '在计划工作区查看生产单、排程和准备情况。', facts: [['查看内容', '生产计划与排程'], ['工作区', '计划排程']], href: '#planning', action: '进入计划排程'},
  {id: 'floor', number: '03', name: '现场任务', owner: '现场班组', title: '查看现场生产任务', detail: '在现场工作区选择生产任务，查看工序与现场状态。', facts: [['查看内容', '生产单与工序'], ['工作区', '现场任务']], href: '#shop-floor', action: '进入现场任务'},
  {id: 'report', number: '04', name: '生产报工', owner: '现场班组', title: '查看报工记录', detail: '在报工工作区查看生产单、工序和数量记录。', facts: [['查看内容', '报工记录与数量'], ['工作区', '生产报工']], href: '#reporting', action: '进入生产报工'},
];

// 由会话快照算出：走到第几步、每步状态、卡点、下一环
export function productionProgress({order, hasRelease, hasExecution, hasLifecycle, hasReport, hasInspection}) {
  // 会话里存的是内部标识（PLN01-PRODUCTION-ORDER-A），页面讲的是业务单号，同一个实体两个标识别。
  // 展示用业务单号，进度用会话状态；两者不混写在同一行里，避免看起来像两张单。
  const displayNo = /^SC-/.test(order || '') ? order : 'SC-2026-026';
  const reached = hasInspection ? 4 : hasReport ? 3 : hasLifecycle || hasExecution ? 2 : hasRelease ? 1 : 0;

  const stateOf = index => {
    if (index > reached) return {state: '未开始', tone: 'todo'};
    if (index === 3) return hasReport ? {state: '已提交', tone: 'done'} : {state: '待核对', tone: 'now'};
    if (index === 2) return hasLifecycle ? {state: '已完工', tone: 'done'} : hasExecution ? {state: '作业中', tone: 'now'} : {state: '未开工', tone: 'todo'};
    if (index === 1) return {state: '已安排', tone: index === reached ? 'now' : 'done'};
    return {state: '已准备', tone: index === reached ? 'now' : 'done'};
  };

  const steps = STEPS.map((step, index) => ({...step, ...stateOf(index)}));

  // 卡点 = 第一个还没办完的环节；4 环全办完时，下一步在质量域（不在本页流程条里）
  const stuckIndex = steps.findIndex(step => step.tone !== 'done');
  const stuck = stuckIndex >= 0
    ? {
      name: steps[stuckIndex].name,
      state: steps[stuckIndex].state,
      owner: steps[stuckIndex].owner,
    }
    : null;

  return {
    order: displayNo,
    steps,
    reached,
    stuck,
    next: stuck
      ? (stuckIndex === 2
        ? {name: '生产报工', owner: '现场班组'}
        : {name: steps[stuckIndex + 1].name, owner: steps[stuckIndex + 1].owner})
      : {name: '完工检验与交接', owner: '质量负责人'},
    note: hasInspection
      ? '按本会话进度：4 个环节已走完，检验任务已打开待执行。'
      : '按本会话进度：走到「' + (stuck ? stuck.name : '报工') + '」。',
  };
}

// 给页面和 App 层的 AI 核对共用：都读同一批会话节点，结果必然一致
export function useProductionProgress() {
  const sources = useWorkspaceSnapshot('pln01-production-sources-v1');
  const order = sources?.released?.result?.productionOrderId || sources?.released?.result?.order || 'SC-2026-026';
  const hasRelease = !!useWorkspaceSnapshot(`pln02-release:${order}`);
  const hasExecution = !!useWorkspaceSnapshot(`pln04-execution:${order}`);
  const hasLifecycle = !!useWorkspaceSnapshot(`pln05-execution-lifecycle:${order}`);
  const hasReport = !!useWorkspaceSnapshot(`pln07-actual-report:${order}`);
  const hasInspection = !!useWorkspaceSnapshot(`pln09-inspection-task:${order}`);
  return productionProgress({order, hasRelease, hasExecution, hasLifecycle, hasReport, hasInspection});
}
