// @ts-nocheck — 视觉稿通用件移植（八十五节）
// 排程草案的存储：和群聊共用同一个 sqlite 接口（/api/chat/state），但占独立 key。
// 目的：采纳后的草案刷新还在，客户能说「上周排的那版还在」。
// 接口不可用（静态托管）时退回浏览器本地存储；两条都不可用就只在本次会话内存里。
const API_STATE = '/api/chat/state';
const KEY = 'scheduleDrafts';
const LOCAL = 'mes-schedule-drafts-v1';

const readLocal = () => {
  try {
    const raw = window.localStorage.getItem(LOCAL);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter(item => item && item.id) : [];
  } catch {
    return [];
  }
};
const writeLocal = list => {
  try {
    window.localStorage.setItem(LOCAL, JSON.stringify(list));
  } catch {
    /* 隐私模式等不可写，本次会话内仍可用 */
  }
};

export async function loadScheduleDrafts() {
  const local = readLocal();
  try {
    const response = await fetch(API_STATE, {cache: 'no-store'});
    if (response.ok) {
      const data = await response.json();
      if (data && data.ok) {
        const remote = Array.isArray(data[KEY]) ? data[KEY] : null;
        return {list: remote && remote.length ? remote : local, source: remote && remote.length ? 'sqlite' : local.length ? 'local' : 'sqlite'};
      }
    }
  } catch {
    /* 静态托管：正常降级 */
  }
  return {list: local, source: 'local'};
}

export function saveScheduleDrafts(list) {
  const clean = (Array.isArray(list) ? list : []).filter(item => item && item.id).slice(-40);
  writeLocal(clean);
  fetch(API_STATE, {
    method: 'PUT',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({[KEY]: clean})
  }).catch(() => { /* 接口不可用时只留本地 */ });
  return clean;
}

// 草案号按当天序号生成：SC-DRAFT-20261118-01、-02……
export const makeDraftId = existing => {
  const now = new Date();
  const day = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const prefix = `SC-DRAFT-${day}-`;
  const todayCount = (existing || []).filter(item => String(item.id).startsWith(prefix)).length;
  return `${prefix}${String(todayCount + 1).padStart(2, '0')}`;
};

// ── 方案状态链（Q49）──────────────────────────────────────────────
// 同一条方案的四个阶段，不是四份数据：
//   草案 draft → 提交评审 reviewing → 评审通过 approved（正式方案） → 已生成派工任务 dispatched
// 只有 approved 才能生成派工任务；draft 只能提交评审。事件按时间追加在 events 里。
export const PLAN_STEPS = ['draft', 'reviewing', 'approved', 'dispatched'];
export const PLAN_STATUS = {
  draft: {label: '草案', hint: '计划口径，还不能派工', action: '提交评审'},
  reviewing: {label: '评审中', hint: '等生产主管审批', action: '评审通过'},
  approved: {label: '已通过', hint: '正式方案，可以派工', action: '生成派工任务'},
  dispatched: {label: '已派工', hint: '已生成派工任务，不能重复生成', action: ''},
};
export const planEvent = (type, by, note = '') => ({at: new Date().toISOString(), type, by, note});
export const EVENT_LABEL = {adopted: '采纳为草案', submitted: '提交评审', approved: '评审通过', returned: '评审退回', dispatched: '生成派工任务'};

// 2026-12-11 Q83：原来这里预置一条「已通过」样例方案（编造单号、假审批人、
// 假排程标题「挤压 1# 线 11-17 白班排程」），注释自承是为了「一进派工页就能演示已通过→生成派工任务」。
// 真库 schedule_plan / schedule_draft 0 行，派工页应走空态，不再注入任何演示方案。
export const seedPlans = () => [];

// 保留同一入口：现在只返回读到的真实草稿，不合并任何预置项。
export const mergeSeedPlans = list => [...(list || [])];

// 改一条方案（状态流转 / 生成任务）并写盘。seed 被操作时会自动物化。
export function updatePlan(list, id, patch) {
  const next = mergeSeedPlans(list).map(item => item.id === id ? {...item, ...patch, updatedAt: new Date().toISOString()} : item);
  saveScheduleDrafts(next);
  return next;
}

// 派工任务号：PT-YYYYMMDD-01、-02……
export const makeTaskId = (existing, index) => {
  const now = new Date();
  const day = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const used = (existing || []).filter(item => String(item.id).startsWith(`PT-${day}-`)).length;
  return `PT-${day}-${String(used + index + 1).padStart(2, '0')}`;
};
