/**
 * T-F9-ui-kit — 通用 UI 件（分页 / 标签 / 步骤条 / 位置 / AI 审阅）
 *
 * 纯 TypeScript 无框架依赖的「状态 + 视图模型」层：
 *  - 每个组件提供 createXxx() 工厂，内部维护不可变状态；
 *  - 提供纯函数 reducer / 校验器，便于在 renderer 层（T-D2）直接渲染；
 *  - 所有输入都做严格校验，非法输入抛出带错误码的 UiKitError。
 */

/* ------------------------------------------------------------------ */
/* 错误码                                                              */
/* ------------------------------------------------------------------ */

export type UiKitErrorCode =
  | 'E_INVALID_ARGUMENT'
  | 'E_OUT_OF_RANGE'
  | 'E_DUPLICATE_ID'
  | 'E_NOT_FOUND'
  | 'E_INVALID_STATE';

export class UiKitError extends Error {
  public readonly code: UiKitErrorCode;

  constructor(code: UiKitErrorCode, message: string) {
    super(message);
    this.name = 'UiKitError';
    this.code = code;
  }
}

function fail(code: UiKitErrorCode, message: string): never {
  throw new UiKitError(code, message);
}

function assertNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    fail('E_INVALID_ARGUMENT', `${field} 必须是非空字符串`);
  }
  return value;
}

function assertPositiveInt(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    fail('E_INVALID_ARGUMENT', `${field} 必须是正整数`);
  }
  return value;
}

function assertNonNegativeInt(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    fail('E_INVALID_ARGUMENT', `${field} 必须是非负整数`);
  }
  return value;
}

/* ------------------------------------------------------------------ */
/* 1. 分页 Pagination                                                  */
/* ------------------------------------------------------------------ */

export interface PaginationState {
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
}

export interface PaginationView extends PaginationState {
  readonly pageCount: number;
  readonly offset: number;
  readonly hasPrev: boolean;
  readonly hasNext: boolean;
  readonly rangeStart: number;
  readonly rangeEnd: number;
  readonly pages: readonly number[];
}

export interface PaginationOptions {
  readonly page?: number;
  readonly pageSize?: number;
  readonly total?: number;
  readonly maxPageButtons?: number;
}

export function computePageCount(total: number, pageSize: number): number {
  assertNonNegativeInt(total, 'total');
  assertPositiveInt(pageSize, 'pageSize');
  return total === 0 ? 0 : Math.ceil(total / pageSize);
}

/** 把页码夹到 [1, pageCount]（pageCount 为 0 时返回 1）。 */
export function clampPage(page: number, pageCount: number): number {
  assertPositiveInt(page, 'page');
  assertNonNegativeInt(pageCount, 'pageCount');
  if (pageCount === 0) return 1;
  if (page < 1) return 1;
  if (page > pageCount) return pageCount;
  return page;
}

function buildPageButtons(page: number, pageCount: number, maxButtons: number): number[] {
  if (pageCount <= 0) return [];
  const size = Math.min(Math.max(maxButtons, 1), pageCount);
  let start = page - Math.floor(size / 2);
  if (start < 1) start = 1;
  if (start + size - 1 > pageCount) start = pageCount - size + 1;
  const out: number[] = [];
  for (let i = 0; i < size; i += 1) out.push(start + i);
  return out;
}

export function createPagination(options: PaginationOptions = {}): PaginationView {
  const pageSize = options.pageSize === undefined ? 10 : assertPositiveInt(options.pageSize, 'pageSize');
  const total = options.total === undefined ? 0 : assertNonNegativeInt(options.total, 'total');
  const maxPageButtons =
    options.maxPageButtons === undefined ? 7 : assertPositiveInt(options.maxPageButtons, 'maxPageButtons');
  const pageCount = computePageCount(total, pageSize);
  const page = clampPage(options.page === undefined ? 1 : options.page, pageCount);
  const offset = (page - 1) * pageSize;
  const rangeStart = total === 0 ? 0 : offset + 1;
  const rangeEnd = total === 0 ? 0 : Math.min(offset + pageSize, total);
  return {
    page,
    pageSize,
    total,
    pageCount,
    offset,
    hasPrev: page > 1,
    hasNext: page < pageCount,
    rangeStart,
    rangeEnd,
    pages: buildPageButtons(page, pageCount, maxPageButtons),
  };
}

/** 纯函数：翻页 / 改页大小 / 改总数，返回新的视图模型。 */
export function paginate(
  current: PaginationView,
  patch: { page?: number; pageSize?: number; total?: number },
): PaginationView {
  if (typeof current !== 'object' || current === null) {
    fail('E_INVALID_ARGUMENT', 'current 必须是分页视图对象');
  }
  return createPagination({
    page: patch.page === undefined ? current.page : patch.page,
    pageSize: patch.pageSize === undefined ? current.pageSize : patch.pageSize,
    total: patch.total === undefined ? current.total : patch.total,
  });
}

/* ------------------------------------------------------------------ */
/* 2. 标签 Tabs                                                        */
/* ------------------------------------------------------------------ */

export interface TabItem {
  readonly id: string;
  readonly label: string;
  readonly disabled?: boolean;
  readonly badge?: number;
}

export interface TabsState {
  readonly items: readonly TabItem[];
  readonly activeId: string;
}

export interface TabsView extends TabsState {
  readonly activeIndex: number;
  readonly active: TabItem;
}

export function createTabs(items: readonly TabItem[], activeId?: string): TabsView {
  if (!Array.isArray(items) || items.length === 0) {
    fail('E_INVALID_ARGUMENT', 'items 必须是非空数组');
  }
  const seen = new Set<string>();
  const normalized: TabItem[] = items.map((item, idx) => {
    if (typeof item !== 'object' || item === null) {
      fail('E_INVALID_ARGUMENT', `items[${idx}] 必须是对象`);
    }
    const id = assertNonEmptyString(item.id, `items[${idx}].id`);
    const label = assertNonEmptyString(item.label, `items[${idx}].label`);
    if (seen.has(id)) fail('E_DUPLICATE_ID', `标签 id 重复: ${id}`);
    seen.add(id);
    if (item.badge !== undefined) assertNonNegativeInt(item.badge, `items[${idx}].badge`);
    const out: TabItem = { id, label };
    if (item.disabled !== undefined) (out as { disabled?: boolean }).disabled = item.disabled === true;
    if (item.badge !== undefined) (out as { badge?: number }).badge = item.badge;
    return out;
  });

  let resolvedId: string;
  if (activeId === undefined) {
    const firstEnabled = normalized.find((t) => t.disabled !== true);
    if (firstEnabled === undefined) fail('E_INVALID_STATE', '所有标签均不可用');
    resolvedId = firstEnabled.id;
  } else {
    assertNonEmptyString(activeId, 'activeId');
    const target = normalized.find((t) => t.id === activeId);
    if (target === undefined) fail('E_NOT_FOUND', `标签不存在: ${activeId}`);
    if (target.disabled === true) fail('E_INVALID_STATE', `标签不可用: ${activeId}`);
    resolvedId = target.id;
  }

  const activeIndex = normalized.findIndex((t) => t.id === resolvedId);
  return { items: normalized, activeId: resolvedId, activeIndex, active: normalized[activeIndex] as TabItem };
}

/** 纯函数：切换激活标签（幂等：切到当前标签返回等价视图）。 */
export function activateTab(current: TabsView, id: string): TabsView {
  if (typeof current !== 'object' || current === null) {
    fail('E_INVALID_ARGUMENT', 'current 必须是标签视图对象');
  }
  assertNonEmptyString(id, 'id');
  if (current.activeId === id) return current;
  return createTabs(current.items, id);
}

/* ------------------------------------------------------------------ */
/* 3. 步骤条 Steps                                                     */
/* ------------------------------------------------------------------ */

export type StepStatus = 'pending' | 'active' | 'done' | 'error';

export interface StepItem {
  readonly id: string;
  readonly title: string;
  readonly description?: string;
}

export interface StepView extends StepItem {
  readonly index: number;
  readonly status: StepStatus;
}

export interface StepsView {
  readonly steps: readonly StepView[];
  readonly current: number;
  readonly total: number;
  readonly isFirst: boolean;
  readonly isLast: boolean;
  readonly percent: number;
}

export function createSteps(steps: readonly StepItem[], current = 0): StepsView {
  if (!Array.isArray(steps) || steps.length === 0) {
    fail('E_INVALID_ARGUMENT', 'steps 必须是非空数组');
  }
  const seen = new Set<string>();
  const normalized: StepItem[] = steps.map((step, idx) => {
    if (typeof step !== 'object' || step === null) {
      fail('E_INVALID_ARGUMENT', `steps[${idx}] 必须是对象`);
    }
    const id = assertNonEmptyString(step.id, `steps[${idx}].id`);
    const title = assertNonEmptyString(step.title, `steps[${idx}].title`);
    if (seen.has(id)) fail('E_DUPLICATE_ID', `步骤 id 重复: ${id}`);
    seen.add(id);
    const out: StepItem = { id, title };
    if (step.description !== undefined) {
      (out as { description?: string }).description = assertNonEmptyString(
        step.description,
        `steps[${idx}].description`,
      );
    }
    return out;
  });

  assertNonNegativeInt(current, 'current');
  if (current >= normalized.length) {
    fail('E_OUT_OF_RANGE', `current 越界: ${current} >= ${normalized.length}`);
  }

  const views: StepView[] = normalized.map((step, index) => {
    let status: StepStatus;
    if (index < current) status = 'done';
    else if (index === current) status = 'active';
    else status = 'pending';
    return { ...step, index, status };
  });

  const total = normalized.length;
  return {
    steps: views,
    current,
    total,
    isFirst: current === 0,
    isLast: current === total - 1,
    percent: total <= 1 ? 100 : Math.round((current / (total - 1)) * 100),
  };
}

/** 纯函数：前进/后退/跳转；越界抛 E_OUT_OF_RANGE。 */
export function goToStep(current: StepsView, target: number): StepsView {
  if (typeof current !== 'object' || current === null) {
    fail('E_INVALID_ARGUMENT', 'current 必须是步骤视图对象');
  }
  assertNonNegativeInt(target, 'target');
  if (target >= current.total) {
    fail('E_OUT_OF_RANGE', `target 越界: ${target} >= ${current.total}`);
  }
  if (target === current.current) return current;
  return createSteps(
    current.steps.map((s) => {
      const item: StepItem = { id: s.id, title: s.title };
      if (s.description !== undefined) (item as { description?: string }).description = s.description;
      return item;
    }),
    target,
  );
}

/* ------------------------------------------------------------------ */
/* 4. 位置 Location                                                    */
/* ------------------------------------------------------------------ */

export interface GeoPoint {
  readonly lat: number;
  readonly lng: number;
}

export interface LocationState {
  readonly point: GeoPoint;
  readonly label?: string;
  readonly accuracy?: number;
}

export interface LocationView extends LocationState {
  readonly formatted: string;
  readonly valid: boolean;
}

export function assertGeoPoint(point: unknown, field = 'point'): GeoPoint {
  if (typeof point !== 'object' || point === null) {
    fail('E_INVALID_ARGUMENT', `${field} 必须是对象`);
  }
  const { lat, lng } = point as { lat?: unknown; lng?: unknown };
  if (typeof lat !== 'number' || !Number.isFinite(lat) || lat < -90 || lat > 90) {
    fail('E_OUT_OF_RANGE', `${field}.lat 必须在 [-90, 90]`);
  }
  if (typeof lng !== 'number' || !Number.isFinite(lng) || lng < -180 || lng > 180) {
    fail('E_OUT_OF_RANGE', `${field}.lng 必须在 [-180, 180]`);
  }
  return { lat, lng };
}

export function formatGeoPoint(point: GeoPoint, digits = 6): string {
  const p = assertGeoPoint(point);
  assertNonNegativeInt(digits, 'digits');
  const d = Math.min(digits, 10);
  return `${p.lat.toFixed(d)}, ${p.lng.toFixed(d)}`;
}

export function createLocation(state: LocationState): LocationView {
  if (typeof state !== 'object' || state === null) {
    fail('E_INVALID_ARGUMENT', 'state 必须是对象');
  }
  const point = assertGeoPoint(state.point);
  const out: LocationState = { point };
  if (state.label !== undefined) {
    (out as { label?: string }).label = assertNonEmptyString(state.label, 'label');
  }
  if (state.accuracy !== undefined) {
    if (typeof state.accuracy !== 'number' || !Number.isFinite(state.accuracy) || state.accuracy < 0) {
      fail('E_OUT_OF_RANGE', 'accuracy 必须是非负有限数');
    }
    (out as { accuracy?: number }).accuracy = state.accuracy;
  }
  return {
    ...out,
    formatted: formatGeoPoint(point),
    valid: true,
  };
}

/** 纯函数：两点间球面距离（米），Haversine。 */
export function distanceMeters(a: GeoPoint, b: GeoPoint): number {
  const p1 = assertGeoPoint(a, 'a');
  const p2 = assertGeoPoint(b, 'b');
  const R = 6371000;
  const toRad = (deg: number): number => (deg * Math.PI) / 180;
  const dLat = toRad(p2.lat - p1.lat);
  const dLng = toRad(p2.lng - p1.lng);
  const s =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(p1.lat)) * Math.cos(toRad(p2.lat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(s))));
}

/* ------------------------------------------------------------------ */
/* 5. AI 审阅 AiReview                                                 */
/* ------------------------------------------------------------------ */

export type ReviewSeverity = 'info' | 'warning' | 'error';

export interface ReviewFinding {
  readonly id: string;
  readonly severity: ReviewSeverity;
  readonly message: string;
  readonly suggestion?: string;
}

export interface AiReviewInput {
  readonly reviewId: string;
  readonly findings: readonly ReviewFinding[];
}

export interface AiReviewView {
  readonly reviewId: string;
  readonly findings: readonly ReviewFinding[];
  readonly counts: Readonly<Record<ReviewSeverity, number>>;
  readonly passed: boolean;
  readonly summary: string;
}

const SEVERITIES: readonly ReviewSeverity[] = ['info', 'warning', 'error'];

function isSeverity(value: unknown): value is ReviewSeverity {
  return typeof value === 'string' && (SEVERITIES as readonly string[]).includes(value);
}

export function createAiReview(input: AiReviewInput): AiReviewView {
  if (typeof input !== 'object' || input === null) {
    fail('E_INVALID_ARGUMENT', 'input 必须是对象');
  }
  const reviewId = assertNonEmptyString(input.reviewId, 'reviewId');
  if (!Array.isArray(input.findings)) {
    fail('E_INVALID_ARGUMENT', 'findings 必须是数组');
  }
  const seen = new Set<string>();
  const findings: ReviewFinding[] = input.findings.map((f, idx) => {
    if (typeof f !== 'object' || f === null) {
      fail('E_INVALID_ARGUMENT', `findings[${idx}] 必须是对象`);
    }
    const id = assertNonEmptyString(f.id, `findings[${idx}].id`);
    if (seen.has(id)) fail('E_DUPLICATE_ID', `审阅项 id 重复: ${id}`);
    seen.add(id);
    if (!isSeverity(f.severity)) {
      fail('E_INVALID_ARGUMENT', `findings[${idx}].severity 非法: ${String(f.severity)}`);
    }
    const message = assertNonEmptyString(f.message, `findings[${idx}].message`);
    const out: ReviewFinding = { id, severity: f.severity, message };
    if (f.suggestion !== undefined) {
      (out as { suggestion?: string }).suggestion = assertNonEmptyString(
        f.suggestion,
        `findings[${idx}].suggestion`,
      );
    }
    return out;
  });

  const counts: Record<ReviewSeverity, number> = { info: 0, warning: 0, error: 0 };
  for (const f of findings) counts[f.severity] += 1;

  const passed = counts.error === 0;
  const summary = passed
    ? `审阅通过：${counts.info} 条提示，${counts.warning} 条警告`
    : `审阅未通过：${counts.error} 条错误，${counts.warning} 条警告，${counts.info} 条提示`;

  return { reviewId, findings, counts, passed, summary };
}

/** 纯函数：按严重度过滤审阅项（幂等）。 */
export function filterFindings(view: AiReviewView, severity: ReviewSeverity): readonly ReviewFinding[] {
  if (typeof view !== 'object' || view === null) {
    fail('E_INVALID_ARGUMENT', 'view 必须是审阅视图对象');
  }
  if (!isSeverity(severity)) {
    fail('E_INVALID_ARGUMENT', `severity 非法: ${String(severity)}`);
  }
  return view.findings.filter((f) => f.severity === severity);
}

/* ------------------------------------------------------------------ */
/* 统一导出                                                            */
/* ------------------------------------------------------------------ */

export const uiKit = {
  createPagination,
  paginate,
  computePageCount,
  clampPage,
  createTabs,
  activateTab,
  createSteps,
  goToStep,
  createLocation,
  formatGeoPoint,
  distanceMeters,
  createAiReview,
  filterFindings,
} as const;

export default uiKit;
