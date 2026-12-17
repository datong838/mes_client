import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

export interface ShiftHandoffItem {
  id: string;
  taskNo: string;
  productName: string;
  workCenter: string;
  quantity: number;
  unit: string;
  status: 'pending' | 'in_progress' | 'done';
  note: string;
}

export interface ShiftHandoffRecord {
  id: string;
  shiftDate: string;
  fromShift: string;
  toShift: string;
  operator: string;
  items: ShiftHandoffItem[];
  createdAt: string;
}

export interface ShiftHandoffListResponse {
  records: ShiftHandoffRecord[];
  total: number;
}

export interface ShiftHandoffCreatePayload {
  shiftDate: string;
  fromShift: string;
  toShift: string;
  operator: string;
  items: Array<{
    taskNo: string;
    productName: string;
    workCenter: string;
    quantity: number;
    unit: string;
    status: ShiftHandoffItem['status'];
    note: string;
  }>;
}

export interface ApiClientLike {
  get<T>(path: string, params?: Record<string, unknown>): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export type ShiftHandoffErrorCode =
  | 'INVALID_SHIFT_DATE'
  | 'INVALID_SHIFT'
  | 'INVALID_OPERATOR'
  | 'EMPTY_ITEMS'
  | 'INVALID_ITEM'
  | 'DUPLICATE_SUBMIT'
  | 'API_ERROR';

export interface ShiftHandoffError {
  code: ShiftHandoffErrorCode;
  message: string;
}

export interface ShiftHandoffPageProps {
  /** 旧明细编辑器需要注入的客户端；真数据版（默认导出）不依赖它 */
  apiClient?: ApiClientLike;
}

const SHIFT_OPTIONS = ['早班', '中班', '夜班'] as const;
const STATUS_OPTIONS: Array<{ value: ShiftHandoffItem['status']; label: string }> = [
  { value: 'pending', label: '待处理' },
  { value: 'in_progress', label: '进行中' },
  { value: 'done', label: '已完成' },
];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

function isValidDate(v: unknown): v is string {
  if (!isNonEmptyString(v) || !DATE_RE.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

function isShift(v: unknown): v is string {
  return typeof v === 'string' && (SHIFT_OPTIONS as readonly string[]).includes(v);
}

function isStatus(v: unknown): v is ShiftHandoffItem['status'] {
  return v === 'pending' || v === 'in_progress' || v === 'done';
}

export function validateCreatePayload(payload: unknown): ShiftHandoffError | null {
  if (typeof payload !== 'object' || payload === null) {
    return { code: 'INVALID_ITEM', message: '提交内容不能为空' };
  }
  const p = payload as Partial<ShiftHandoffCreatePayload>;
  if (!isValidDate(p.shiftDate)) {
    return { code: 'INVALID_SHIFT_DATE', message: '交接日期格式必须为 YYYY-MM-DD' };
  }
  if (!isShift(p.fromShift) || !isShift(p.toShift)) {
    return { code: 'INVALID_SHIFT', message: '班次必须为早班/中班/夜班' };
  }
  if (p.fromShift === p.toShift) {
    return { code: 'INVALID_SHIFT', message: '交接班次不能相同' };
  }
  if (!isNonEmptyString(p.operator)) {
    return { code: 'INVALID_OPERATOR', message: '交接人不能为空' };
  }
  if (!Array.isArray(p.items) || p.items.length === 0) {
    return { code: 'EMPTY_ITEMS', message: '至少需要一条交接任务' };
  }
  for (const item of p.items) {
    if (typeof item !== 'object' || item === null) {
      return { code: 'INVALID_ITEM', message: '交接任务格式非法' };
    }
    const it = item as Partial<ShiftHandoffCreatePayload['items'][number]>;
    if (!isNonEmptyString(it.taskNo)) {
      return { code: 'INVALID_ITEM', message: '任务编号不能为空' };
    }
    if (!isNonEmptyString(it.productName)) {
      return { code: 'INVALID_ITEM', message: '产品名称不能为空' };
    }
    if (!isNonEmptyString(it.workCenter)) {
      return { code: 'INVALID_ITEM', message: '工作中心不能为空' };
    }
    if (typeof it.quantity !== 'number' || !Number.isFinite(it.quantity) || it.quantity <= 0) {
      return { code: 'INVALID_ITEM', message: '数量必须为正数' };
    }
    if (!isNonEmptyString(it.unit)) {
      return { code: 'INVALID_ITEM', message: '单位不能为空' };
    }
    if (!isStatus(it.status)) {
      return { code: 'INVALID_ITEM', message: '任务状态非法' };
    }
  }
  return null;
}

export function buildIdempotencyKey(payload: ShiftHandoffCreatePayload): string {
  const items = payload.items
    .map((i) => `${i.taskNo}:${i.quantity}:${i.status}`)
    .sort()
    .join('|');
  return `${payload.shiftDate}#${payload.fromShift}->${payload.toShift}#${payload.operator}#${items}`;
}

/**
 * 旧「交接单明细编辑器」。
 *
 * 2026-12-04：老库没有「交接明细条目」这张表，`/api/tnet/shift-handoff` 只返回
 * 按班次聚合的 { shiftDate, recordCount, totalHours, voucherCount, status }。
 * 这个组件按 `items[]` 建模，渲染时读 `r.items.length` 会直接抛
 * TypeError（/page/shift-handoff 白屏变成"本页暂时打不开"就是这么来的）。
 * 已从路由上摘除，仅供留存参考；正式入口用下方 ShiftHandoffLivePage（按班次汇总）。
 */
export function ShiftHandoffDraftEditor({ apiClient }: ShiftHandoffPageProps): React.ReactElement {
  if (!apiClient) {
    // 路由已不再注入客户端；真数据版见 ShiftHandoffLivePage。这里给出可读提示而不是崩页面。
    return (
      <div className="shift-handoff-page">
        <p className="subtle">该编辑器需要注入 API 客户端；正式入口请用「班次交接（按班次汇总）」。</p>
      </div>
    );
  }
  const [records, setRecords] = useState<ShiftHandoffRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<ShiftHandoffError | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submittedKeys, setSubmittedKeys] = useState<Record<string, true>>({});

  const [shiftDate, setShiftDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [fromShift, setFromShift] = useState<string>('早班');
  const [toShift, setToShift] = useState<string>('中班');
  const [operator, setOperator] = useState<string>('');
  const [items, setItems] = useState<ShiftHandoffCreatePayload['items']>([
    { taskNo: '', productName: '', workCenter: '', quantity: 1, unit: '件', status: 'pending', note: '' },
  ]);

  const loadRecords = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get<ShiftHandoffListResponse & { items?: ShiftHandoffRecord[] }>(
        '/api/tnet/shift-handoff',
        { shiftDate },
      );
      // 服务端返回 { items, total, note }；老写法只认 records，接口一对齐就静默成空表
      const list = Array.isArray(res.records) ? res.records : Array.isArray(res.items) ? res.items : [];
      setRecords(list);
    } catch (e) {
      setError({ code: 'API_ERROR', message: e instanceof Error ? e.message : '加载交接记录失败' });
    } finally {
      setLoading(false);
    }
  }, [apiClient, shiftDate]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const updateItem = useCallback(
    (index: number, patch: Partial<ShiftHandoffCreatePayload['items'][number]>): void => {
      setItems((prev) => prev.map((it, i) => (i === index ? { ...it, ...patch } : it)));
    },
    [],
  );

  const addItem = useCallback((): void => {
    setItems((prev) => [
      ...prev,
      { taskNo: '', productName: '', workCenter: '', quantity: 1, unit: '件', status: 'pending', note: '' },
    ]);
  }, []);

  const removeItem = useCallback((index: number): void => {
    setItems((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));
  }, []);

  const payload = useMemo<ShiftHandoffCreatePayload>(
    () => ({ shiftDate, fromShift, toShift, operator, items }),
    [shiftDate, fromShift, toShift, operator, items],
  );

  const handleSubmit = useCallback(async (): Promise<void> => {
    const validation = validateCreatePayload(payload);
    if (validation) {
      setError(validation);
      return;
    }
    const key = buildIdempotencyKey(payload);
    if (submittedKeys[key]) {
      setError({ code: 'DUPLICATE_SUBMIT', message: '该交接单已提交，请勿重复提交' });
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await apiClient.post<ShiftHandoffRecord>('/api/tnet/shift-handoff', payload);
      setSubmittedKeys((prev) => ({ ...prev, [key]: true }));
      setOperator('');
      setItems([
        { taskNo: '', productName: '', workCenter: '', quantity: 1, unit: '件', status: 'pending', note: '' },
      ]);
      await loadRecords();
    } catch (e) {
      setError({ code: 'API_ERROR', message: e instanceof Error ? e.message : '提交交接单失败' });
    } finally {
      setSubmitting(false);
    }
  }, [apiClient, payload, submittedKeys, loadRecords]);

  return (
    <div className="shift-handoff-page" data-testid="shift-handoff-page">
      <header className="shift-handoff-header">
        <h1>生产任务交接</h1>
        <p className="shift-handoff-subtitle">TNET · 班次任务交接与确认</p>
      </header>

      {error ? (
        <div className="shift-handoff-error" role="alert" data-testid="shift-handoff-error">
          [{error.code}] {error.message}
        </div>
      ) : null}

      <section className="shift-handoff-form" aria-label="交接单填写">
        <div className="shift-handoff-row">
          <label>
            交接日期
            <input
              type="date"
              value={shiftDate}
              onChange={(e) => setShiftDate(e.target.value)}
              data-testid="shift-date-input"
            />
          </label>
          <label>
            交班班次
            <select
              value={fromShift}
              onChange={(e) => setFromShift(e.target.value)}
              data-testid="from-shift-select"
            >
              {SHIFT_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label>
            接班班次
            <select
              value={toShift}
              onChange={(e) => setToShift(e.target.value)}
              data-testid="to-shift-select"
            >
              {SHIFT_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label>
            交接人
            <input
              type="text"
              value={operator}
              placeholder="请输入交接人"
              onChange={(e) => setOperator(e.target.value)}
              data-testid="operator-input"
            />
          </label>
        </div>

        <table className="shift-handoff-items">
          <thead>
            <tr>
              <th>任务编号</th>
              <th>产品名称</th>
              <th>工作中心</th>
              <th>数量</th>
              <th>单位</th>
              <th>状态</th>
              <th>备注</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr key={index}>
                <td>
                  <input
                    type="text"
                    value={item.taskNo}
                    onChange={(e) => updateItem(index, { taskNo: e.target.value })}
                    data-testid={`item-taskNo-${index}`}
                  />
                </td>
                <td>
                  <input
                    type="text"
                    value={item.productName}
                    onChange={(e) => updateItem(index, { productName: e.target.value })}
                    data-testid={`item-productName-${index}`}
                  />
                </td>
                <td>
                  <input
                    type="text"
                    value={item.workCenter}
                    onChange={(e) => updateItem(index, { workCenter: e.target.value })}
                    data-testid={`item-workCenter-${index}`}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    min={0}
                    value={item.quantity}
                    onChange={(e) => updateItem(index, { quantity: Number(e.target.value) })}
                    data-testid={`item-quantity-${index}`}
                  />
                </td>
                <td>
                  <input
                    type="text"
                    value={item.unit}
                    onChange={(e) => updateItem(index, { unit: e.target.value })}
                    data-testid={`item-unit-${index}`}
                  />
                </td>
                <td>
                  <select
                    value={item.status}
                    onChange={(e) =>
                      updateItem(index, { status: e.target.value as ShiftHandoffItem['status'] })
                    }
                    data-testid={`item-status-${index}`}
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <input
                    type="text"
                    value={item.note}
                    onChange={(e) => updateItem(index, { note: e.target.value })}
                    data-testid={`item-note-${index}`}
                  />
                </td>
                <td>
                  <button type="button" onClick={() => removeItem(index)} data-testid={`item-remove-${index}`}>
                    删除
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="shift-handoff-actions">
          <button type="button" onClick={addItem} data-testid="add-item-button">
            新增任务
          </button>
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={submitting}
            data-testid="submit-button"
          >
            {submitting ? '提交中…' : '提交交接单'}
          </button>
        </div>
      </section>

      <section className="shift-handoff-list" aria-label="交接记录">
        <h2>交接记录</h2>
        {loading ? <p data-testid="loading-indicator">加载中…</p> : null}
        {!loading && records.length === 0 ? (
          <p data-testid="empty-indicator">暂无交接记录</p>
        ) : null}
        {records.length > 0 ? (
          <ul>
            {records.map((r) => (
              <li key={r.id} data-testid={`record-${r.id}`}>
                <strong>
                  {r.shiftDate} {r.fromShift} → {r.toShift}
                </strong>
                <span> 交接人：{r.operator}</span>
                <span> 任务数：{r.items?.length ?? 0}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}

/* 默认导出留给路由/懒加载用，指向真数据版（见文件末尾定义）。 */

/* ---------------------------------------------------------------------------
 * 真数据版：班次交接按「班次汇总」展示
 * 服务端 /api/tnet/shift-handoff 返回 { items: [{ id, shiftDate, recordCount, totalHours, voucherCount, status }] }
 * 老库没有「交接明细条目」，只有按班次聚合的报工记录与工时，故按真实口径出列。
 * ------------------------------------------------------------------------- */
interface HandoffSummaryRow {
  id: string;
  shiftDate: string;
  recordCount: number;
  totalHours: number;
  voucherCount: number;
  status: string;
}

export const ShiftHandoffLivePage: React.FC = () => {
  const [rows, setRows] = React.useState<HandoffSummaryRow[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    let alive = true;
    setLoading(true);
    fetch('/api/tnet/shift-handoff?limit=60', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((b: { items?: HandoffSummaryRow[] }) => alive && setRows(Array.isArray(b.items) ? b.items : []))
      .catch((e: Error) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div>
      <ProtoPage
        eyebrow="PROD-08 / 班次交接与现场观察"
        title="班次交接"
        hint={
          <>
            按班次聚合的报工记录、工时与凭证。交班要交代清楚设备到底占没占——
            排程假设机器是空的，现场观察负责证明它到底空不空。
          </>
        }
        tabs={[
          { label: '班次交接（本步骤）', path: '/more/shift-handoff', current: true },
          { label: '班组产出与工时', path: '/more/shift-task-progress' },
          { label: '现场观察', path: '/production/actual-observation' },
          { label: '生产日报', path: '/production/output-history' },
        ]}
        stepLabel={{ title: '生产链', note: '排程 → 开工 → 报工 → 观察 → 交班' }}
        steps={[
          { title: '排程与开工', owner: '计划 / 车间', state: 'done' },
          { title: '现场执行', owner: '操作工', state: 'done' },
          { title: '实际报工', owner: '操作工', state: 'done' },
          { title: '现场观察', owner: '班组长', state: 'current' },
          { title: '交班接力', owner: '交接双方' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '班次', value: `${rows.length} 班` },
              { label: '数据口径', value: '按班次聚合报工' },
              {
                label: '逐条明细',
                value: '来源缺失',
                tone: 'amber',
              },
            ]}
          />
        }
      >
        {error ? (
          <div className="notice" role="alert">
            <span>{error}</span>
          </div>
        ) : null}
        <ProtoSection
          title="班次交接汇总"
          meta={`${rows.length} 班`}
          lead="按班次看报工记录数、工时与凭证——这是交接的数字底账。真实的交班还要交代设备占用与未完事项：上一班没说完，下一班就会以为机器是空的。"
        >
          <div className="table-scroll">
          <table>
        <thead>
          <tr>
            <th>班次日期</th>
            <th>报工记录</th>
            <th>工时(小时)</th>
            <th>凭证数</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={5}>{loading ? '加载中…' : '暂无班次数据'}</td></tr>
          ) : (
            rows.map((r) => (
              <tr key={r.id}>
                <td>{r.shiftDate}</td>
                <td>{r.recordCount}</td>
                <td>{r.totalHours ? r.totalHours.toFixed(2) : '—'}</td>
                <td>{r.voucherCount}</td>
                <td>{r.status === 'closed' ? '已交接' : r.status || '—'}</td>
              </tr>
            ))
          )}
        </tbody>
          </table>
          </div>
        </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>设备占用交班前必须说清。</strong> 这台机还挂着上一单，不说，下一班以为机器是空的——排程的假设和现场的事实就对不上。
          </p>
          <p>
            <strong>事实与判断分开记。</strong> 几点、什么现象、影响哪张单是事实；「轴承坏了」是判断，可以写，但要和观察分开。看不清的记「未知」，不猜。
          </p>
          <p>
            <strong>交班的产出是下一班能接着干。</strong> 每一条交班事项都要有责任人和下一步，不是记完就算。逐条明细现有数据没有对应表，标「来源缺失」，不填 0。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
};

/**
 * /page/shift-handoff 与 /more/shift-handoff 一起指向「按班次汇总」的真数据视图。
 * 两个路由原本一个用旧明细编辑器（会崩）、一个用汇总版，现在统一到同一个组件，
 * 避免同一个业务页两个入口两种表现。
 */
export function ShiftHandoffPage(_props?: ShiftHandoffPageProps): React.ReactElement {
  return <ShiftHandoffLivePage />;
}

export default ShiftHandoffPage;
