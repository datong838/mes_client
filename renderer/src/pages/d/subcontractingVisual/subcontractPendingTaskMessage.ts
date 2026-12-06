// @ts-nocheck — 视觉稿移植（八十六节）
const tasks={dispatch:{title:'厂内原料真实发出',query:'查询本次发出原操作'},direct_binding:{title:'原实收直交绑定',query:'查询本次直交原操作'},direct_actual:{title:'新采购直交实收',query:'查询本次新实收原操作'}};
export function subcontractPendingTaskMessage(kind,currentTask){const peer=Object.hasOwn(tasks,kind)?tasks[kind]:{title:'另一实物任务',query:'查询原操作'};return `「${peer.title}」仍待核，请到该任务选择“${peer.query}”取回原结果；${currentTask}不借它的键继续。`;}
