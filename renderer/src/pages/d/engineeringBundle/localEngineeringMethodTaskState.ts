// @ts-nocheck — 视觉稿移植
// 工艺方法任务的共享句柄表。单独成文件，是为了让「只读本任务已签发的用料」
// 这条链（cohort 材料校验会用到）不必把方法生命周期与校验器实现（约 1.3MB JSON）
// 一起加载。写侧与读侧共用同一张表，见 localEngineeringMethodTaskReads.js。
export const tasks = new WeakMap();
