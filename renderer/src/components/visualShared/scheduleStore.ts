// @ts-nocheck — 视觉稿通用件移植（八十五节）
// 排程草案的存储（2026-12-14 P16 §38 改造）
//
// 原来写 `/api/chat/state`，但后端**没有这个路由**（实测 404），所以草案实际只落在
// 浏览器 localStorage —— 页面却显示「已写入排程草案 SC-DRAFT-…」「存于本机 sqlite」。
// 换机器/换人就看不到，派工交接页也读不到别人采纳的草案。
//
// 现在走真端点：
//   GET  page/schedule-drafts          读全部草案（服务端 records_data，kind=scheduleDraft）
//   POST page/schedule-drafts/bulk     保存整表（按 id upsert）
// 端点不可用（静态托管）才退回 localStorage，并在 source 里如实标 'local'。
const API_DRAFTS = '/api/tnet/page/schedule-drafts';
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
    const response = await fetch(API_DRAFTS, {cache: 'no-store', headers: {Accept: 'application/json'}});
    if (response.ok) {
      const data = await response.json();
      const remote = Array.isArray(data?.items) ? data.items : [];
      // 服务端是唯一真源：服务端空就是空（不能拿本地旧数据冒充服务端有）
      return {list: remote, source: 'server'};
    }
  } catch {
    /* 静态托管 / 后端未启动：降级到本地 */
  }
  return {list: local, source: 'local'};
}

// 2026-12-15：采纳落盘改走专用端点——服务端把本次 AI 运行（scheduleAdjustRun）里已套用的完整排期
// mergedPlan 写进独立草案记录（scheduleDraft）。前端只传小 JSON（草案号 + eventId），
// 不传 800KB 的 mergedPlan（HTTP 请求体上限 256KB，且整合排期必须由服务端生成）。
export async function adoptScheduleDraft(payload) {
  const res = await fetch(`${API_DRAFTS}/adopt`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json', Accept: 'application/json'},
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.message || `HTTP ${res.status}`);
  return json;
}

// 删除一条草案（服务端删记录 + 本地缓存同步移除）；返回被删的草案号。
export async function deleteScheduleDraft(id) {
  const dropLocal = () => {
    const list = readLocal().filter(item => item.id !== id);
    writeLocal(list);
    return list;
  };
  try {
    const res = await fetch(`${API_DRAFTS}/delete`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Accept: 'application/json'},
      body: JSON.stringify({id}),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json?.message || `HTTP ${res.status}`);
    dropLocal();
    return json;
  } catch (e) {
    // 后端不可用（静态托管）：只删本地缓存里的同一条，不假装服务端已删。
    dropLocal();
    throw e;
  }
}

// 2026-12-16：草案状态流转（提交评审 / 评审通过 / 退回）：POST page/schedule-drafts/{id}/status，事件带操作人 by/byCode
export async function transitionScheduleDraft(id, payload) {
  const res = await fetch(`${API_DRAFTS}/${encodeURIComponent(id)}/status`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json', Accept: 'application/json'},
    body: JSON.stringify(payload || {}),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.message || `HTTP ${res.status}`);
  return json;
}

// 2026-12-16：发布为正式排期：POST page/schedule-drafts/{id}/publish，服务端按日写 schedulePlanRelease 并记操作人
export async function publishScheduleDraft(id, payload) {
  const res = await fetch(`${API_DRAFTS}/${encodeURIComponent(id)}/publish`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json', Accept: 'application/json'},
    body: JSON.stringify(payload || {}),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.message || `HTTP ${res.status}`);
  return json;
}

export function saveScheduleDrafts(list) {
  const clean = (Array.isArray(list) ? list : []).filter(item => item && item.id).slice(-40);
  writeLocal(clean); // 离线兜底：断网时页面仍能看到自己刚采纳的草案
  fetch(`${API_DRAFTS}/bulk`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json', Accept: 'application/json'},
    body: JSON.stringify({items: clean})
  }).catch(() => { /* 后端不可用时只留本地，source 会显示 local */ });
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
  approved: {label: '已通过', hint: '正式方案，可发布为正式排期', action: '发布为正式排期'},
  dispatched: {label: '已派工', hint: '已发布并锁定，修改须走新修订版本', action: ''},
};
export const planEvent = (type, by, note = '') => ({at: new Date().toISOString(), type, by, note});
export const EVENT_LABEL = {adopted: '采纳为草案', submitted: '提交评审', approved: '评审通过', returned: '评审退回', dispatched: '发布为正式排期'};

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
