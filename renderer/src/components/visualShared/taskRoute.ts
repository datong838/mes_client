// @ts-nocheck — 视觉稿通用件移植（八十五节）
// URL carries an opaque local task key only. Business sources stay in the app session.
export const recoveryTaskKey = 'recovery-five';
export const recoverySteps = [
  { id: 'recover', title: '从原关闭恢复', owner: '余量责任岗', route: 'production-remainder', note: '核原关闭额度和独立批准，恢复5支为新意图；旧关闭20和余量30保留。' },
  { id: 'prepare', title: '冻结并比较新候选', owner: '生产计划', route: 'task-route', note: '读取实际新意图及当前完整来源，再冻结、仿真；准备不生成派工批准。' },
  { id: 'release', title: '独立审核后采纳3＋2', owner: '排程执行岗', route: 'task-route', note: '一次选择两项真实候选，共用同一5支额度，只更新一次容量版本。' },
  { id: 'read', title: '查看实际新安排', owner: '派工接力岗', route: 'task-route', note: '按真实发布明细读取两项新安排，已读不代表开工。' },
  { id: 'start', title: '现场重核后开始', owner: '实际作业员工', route: 'task-route', note: '核本项新安排的全部当前资源、资格和证据；先开始3支不表示2支也开始。' },
];
export function readTaskRoute(hash) {
  // Non-string inputs never call user-provided replace/toString.
  const raw = (typeof hash === 'string' ? hash : '').replace(/^#/, '');
  const [routePart, query = ''] = raw.split('?');
  const params = new URLSearchParams(query);
  const taskValues = params.getAll('task');
  const taskRequested = taskValues.length > 0;
  const taskKey = taskValues.length === 1 && taskValues[0] === recoveryTaskKey ? recoveryTaskKey : null;
  const route = routePart || 'workbench';
  const supported = ['task-route', 'production-remainder', 'recovery-scheduling', 'recovery-execution'].includes(route);
  const taskUnavailable = taskRequested && (!taskKey || !supported);
  // Keep the legacy task parser above unchanged for string hashes. It reads only
  // the first '?' segment; the new navigation whitelist checks the ENTIRE hash.
  const navigation = readReceiptPriceNavigation(hash, raw, taskUnavailable);
  return { route, taskKey, taskRequested, taskUnavailable, ...navigation };
}

function readReceiptPriceNavigation(hash, raw, taskUnavailable) {
  const noNavigation = { navigationIntent: null, navigationNotice: null };
  const rejected = () => ({ navigationIntent: null,
    navigationNotice: '导航链接未通过安全核对，未切换到计价任务。请保留当前任务和原请求号，从仓储的计价入口继续；此导航不授予读取或办理资格。' });
  if (typeof hash !== 'string') return noNavigation;
  // Deliberately reject encoded aliases, missing '#', alternate spelling,
  // duplicated/empty/extra keys, trailing separators and any second '?'.
  if (hash === '#warehouse?intent=receipt-price' && !taskUnavailable) {
    return { navigationIntent: 'receipt-price', navigationNotice: null };
  }
  const queryAt = raw.indexOf('?');
  if (queryAt < 0) return noNavigation;
  const fullQuery = raw.slice(queryAt + 1);
  if (!fullQuery) return noNavigation;
  // A notice belongs only to an actual decoded intent KEY. Other modules'
  // case/filter/object queries must retain their previous quiet behavior.
  // Inspect every literal '?' segment so hidden later intent cannot be ignored;
  // text or encoded '?' inside a value is never promoted to a query key.
  const intentRequested = fullQuery.split('?').some(segment => new URLSearchParams(segment).has('intent'));
  return intentRequested ? rejected() : noNavigation;
}

export function taskHref(route = 'task-route') {
  return `#${route}?task=${recoveryTaskKey}`;
}
