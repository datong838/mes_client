// @ts-nocheck — 视觉稿移植
// 工艺方法任务的只读移交：这两项只读取本任务已签发的用料与其有效性证明，
// 不涉及方法草稿、校验器与签发流程。
// 从 localEngineeringMethodTask.js 拆出，避免材料校验链拖入方法生命周期
// （其校验器实现快照约 1.3MB）。tasks 句柄表与写侧共用，见 localEngineeringMethodTaskState.js。
import * as material from './localEngineeringMaterials';
import {tasks} from './localEngineeringMethodTaskState';

// A read-only handoff of this actual task's issued materials. It grants no writer.
export function readLocalEngineeringMethodTaskMaterials(task){
 const p=tasks.get(task);if(!p||p.inflight)return null;
 return material.readLocalEngineeringIssuedMaterials(p.materialReader);
}

// Predicates are made by actual private providers and grant no authority.
export function captureLocalEngineeringMethodTaskMaterialFence(task){
 const p=tasks.get(task);if(!p||p.inflight)return null;const fence=material.captureLocalEngineeringMaterialFence(p.materialReader),pending=p.pending;
 return fence?()=>tasks.get(task)===p&&!p.inflight&&p.pending===pending&&fence():null;
}
