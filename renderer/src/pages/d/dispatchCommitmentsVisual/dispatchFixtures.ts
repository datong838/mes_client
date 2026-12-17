// @ts-nocheck — 视觉稿移植（八十五节）
// 2026-12-11 Q75：这个文件原来是整套合成读案例（编造的生产单号、设备与模具名、虚构操作人员、
// 编造的材料预留量 / 现场观察 idle …），被 3 个页面引用：派工承诺工作区、现场开工（SameOrderStart）、
// 计划受理（ProductionPlanIntakeWorkspace）。
// 真库实测（mes_shard_01，2026-12-11）：schedule_assignment / schedule_candidate_assignment /
// schedule_candidate_resource / schedule_candidate_material / assignment_resources / 材料预留 /
// 现场观察 / holds / 资格与模具到位 全部 0 行 —— 没有任何正式派工、资源预约、材料承诺与现场观察可核。
// 因此这里只保留「读取结构」，每一组集合都是已确认的完整空集；页面据 collectionState 显示空集，不编造行。
const frozen=x=>{Object.freeze(x);for(const v of Object.values(x))if(v&&typeof v==='object'&&!Object.isFrozen(v))frozen(v);return x;};

const source=(label,extra={})=>({
  id:'READ-'+label, label, asOf:null, knowledgeCut:null, state:'visible',
  complete:true, countKnown:true, count:'0', cursor:null, rows:[], ...extra,
});

function emptyCase(id,label,mode='normal'){
  return {
    id, label, localOnly:true, mode, asOf:null, readViewId:'READVIEW-'+id, knowledgeCut:null,
    complete:true,
    assignments:source('已发布任务分量'),
    resources:source('实际资源'),
    bookings:source('正式资源预约'),
    assignmentResources:source('任务资源分量'),
    materials:source('材料正式预留'),
    issues:source('实际仓储领用'),
    holds:source('全部当前占用'),
    observations:source('当前现场观察'),
    qualifications:source('人员与工序资格'),
    tooling:source('模具技术与实际到位'),
    conditions:source('本任务开工前提'),
    handoffs:source('责任交接'),
    topology:{id:'ROUTE-TOPOLOGY-'+id, scope:'本读取范围没有已发布任务', complete:true, asOf:null, nodes:[], edges:[]},
    // 真库没有正式释放回执可引用（派工相关表 0 行），故为 null，不造回执号。
    receipt:null,
    sourceModel:'161-selected516',
    executionAuthorized:false,
    actionHints:[],
    unavailableReason:'现有数据没有已发布派工任务与资源预约（schedule_assignment / assignment_resources / 材料预留 / 现场观察 全 0 行）：本页只说明派工承诺要核哪些原件，不展示合成任务。',
  };
}

// 场景键保留，方便页面原样列出「要看哪几种情况」；行数据一律为空集。
export const cases=frozen({
  normal:emptyCase('normal','本读取范围已确认没有已发布任务'),
  conditional:emptyCase('conditional','有据未来承诺需等原占用实际清空（现有数据没有占用记录）','conditional'),
  shortage:emptyCase('shortage','材料承诺不足的情形（现有数据没有材料预留）','shortage'),
  qualification:emptyCase('qualification','资格过期与模具未到位的情形（现有数据没有资格/到位记录）','qualification'),
  unknown:emptyCase('unknown','现场观察过期或材料关联未读全的情形（现有数据没有观察记录）','unknown'),
  linked:emptyCase('linked','同任务预约与实际占用的原关联（现有数据没有预约）','linked'),
  empty:emptyCase('empty','本读取范围已确认没有已发布任务','empty'),
});
