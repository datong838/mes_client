// @ts-nocheck — 视觉稿移植（八十五节）
// 排程台的班次与几何/负荷工具函数。
//
// 2026-12-10 用户明令：不存在「演练数据」，静态假数据一律去掉。
// 本文件原来含一份 1,490 行的演示场景库（8 套场景模板 + 3 条产线的排程块 + 4 个班组的假人员与假单号），
// 已全部删除：页面改为「真库没有排程记录就显示空态」，不再展示任何假产线、假班组、假单号。
// 保留的只有纯函数工具（班次窗口、状态文案、甘特几何、人员负荷计算），它们不含业务数据。
export const SHIFT = {start: 8, end: 24, label: '白班 08:00–16:00 · 中班 16:00–24:00'};

/** 产线排程数据：真库暂无来源，保持空数组；页面按 0 条显示空态。 */
export const scheduleLines = [];

/** 场景模板：同上，空数组。 */
export const scheduleScenarios = [];

export const stateLabel = {done:'已完成', running:'进行中', planned:'已排', late:'逾期风险', waiting:'等料', blocked:'不可用', changed:'本次调整'};

// 甘特位置：把 08:00–24:00 映射成百分比，块太窄时最小宽度按 40px 兜底（CSS 里处理）。
export const blockGeometry = block => ({
  left: ((block.start - SHIFT.start) / (SHIFT.end - SHIFT.start)) * 100,
  width: ((block.end - block.start) / (SHIFT.end - SHIFT.start)) * 100
});

/** 班组人员：真库暂无来源（employee 只到人，不到班次排班），保持空数组。 */
export const scheduleCrews = [];

// 人员负荷：任务时长合计 / 当班可用工时。
export const crewLoad = member => (member?.tasks || []).reduce((sum, task) => sum + (task.e - task.s), 0);
export const crewState = (member, capability) => {
  const load = crewLoad(member);
  if (load > capability) return {tone:'over', label:'超载', load};
  if (load >= capability) return {tone:'full', label:'满负荷', load};
  if (load >= capability * 0.6) return {tone:'ok', label:'正常', load};
  return {tone:'idle', label:'有余量', load};
};
