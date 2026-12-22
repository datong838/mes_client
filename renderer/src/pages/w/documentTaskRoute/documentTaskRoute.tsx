import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

/**
 * W.page.documentTaskRoute —— 文档任务路由
 *
 * 2026-12-02 以老库为准改造（接线台账 §6.3）：
 *   服务端 `POST page/documentTaskRoute/draft` 要求 {fileId, taskType(review|revise|publish),
 *   assignee, dueDate?, note?} —— fileId 必须指向真实 docFileDetails，assignee 必填。
 *   原页面按设计稿的「标题/路由名/岗位/知识引用」组织，老库**没有**这四个字段的来源，已删除；
 *   任务标题改为服务端从 docFileDetails 带出的 fileCaption（caption）。
 *   列表 GET 返回 {id, ...doc}，doc 由草稿接口写入。
 */

export interface DocumentTaskRouteItem {
  id: string;
  fileId: string;
  /** 文档标题（服务端从 docFileDetails.fileCaption 带出） */
  caption: string;
  taskType: 'review' | 'revise' | 'publish';
  assignee: string;
  dueDate: string | null;
  note: string;
  status: 'open' | 'done' | 'cancelled';
  updatedAt: string | null;
}

export type DocumentTaskType = 'review' | 'revise' | 'publish';

export interface DocumentTaskDraftInput {
  fileId: string;
  taskType: DocumentTaskType;
  assignee: string;
  dueDate?: string;
  note?: string;
}

export interface DocumentTaskRouteApi {
  list(): Promise<DocumentTaskRouteItem[]>;
  createDraft(input: DocumentTaskDraftInput): Promise<DocumentTaskRouteItem>;
}

export interface DocumentTaskRouteProps {
  /** 合并页内渲染：撤跨页页签与自写文档链，段导航由合并页统一给出 */
  embedded?: boolean;
  api?: DocumentTaskRouteApi;
  client?: unknown;
  http?: unknown;
  baseUrl?: string;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; items: DocumentTaskRouteItem[] }
  | { kind: 'error'; code: string; message: string };

export interface DraftFormValues {
  fileId: string;
  taskType: string;
  assignee: string;
  dueDate: string;
  note: string;
}

export const EMPTY_FORM: DraftFormValues = {
  fileId: '',
  taskType: 'review',
  assignee: '',
  dueDate: '',
  note: '',
};

export const TASK_TYPES: ReadonlyArray<DocumentTaskType> = ['review', 'revise', 'publish'];
export const TASK_TYPE_LABELS: Record<DocumentTaskType, string> = {
  review: '审阅',
  revise: '修订',
  publish: '发布',
};

/** 状态码翻中文：不把 open/done/cancelled 直接摆给用户看 */
export const TASK_STATUS_LABELS: Record<DocumentTaskRouteItem['status'], string> = {
  open: '进行中',
  done: '已完成',
  cancelled: '已取消',
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export type ValidationResult =
  | { ok: true; value: DocumentTaskDraftInput }
  | { ok: false; code: string; message: string };

export function validateDraftForm(values: DraftFormValues): ValidationResult {
  const fileId = values.fileId.trim();
  const assignee = values.assignee.trim();
  const dueDate = values.dueDate.trim();
  const note = values.note.trim();
  if (fileId.length === 0) {
    return { ok: false, code: 'E_FILE_ID_REQUIRED', message: '文档 fileId 不能为空' };
  }
  if (!TASK_TYPES.includes(values.taskType as DocumentTaskType)) {
    return { ok: false, code: 'E_TASK_TYPE_INVALID', message: '任务类型只能是 review/revise/publish' };
  }
  if (assignee.length === 0) {
    return { ok: false, code: 'E_ASSIGNEE_REQUIRED', message: '指派人不能为空' };
  }
  if (dueDate !== '' && !DATE_PATTERN.test(dueDate)) {
    return { ok: false, code: 'E_DUE_DATE_INVALID', message: '截止日期格式必须为 YYYY-MM-DD' };
  }
  const value: DocumentTaskDraftInput = {
    fileId,
    taskType: values.taskType as DocumentTaskType,
    assignee,
  };
  if (dueDate !== '') value.dueDate = dueDate;
  if (note !== '') value.note = note;
  return { ok: true, value };
}

export function draftKey(values: DraftFormValues): string {
  return [values.fileId.trim(), values.taskType.trim(), values.assignee.trim(), values.dueDate.trim()].join('|');
}

export function DocumentTaskRoute(props: DocumentTaskRouteProps): React.ReactElement {
  const embedded = Boolean(props.embedded);
  const api = React.useMemo<DocumentTaskRouteApi>(() => {
    if (props.api && typeof props.api.list === 'function') {
      return props.api;
    }
    return createHttpDocumentTaskRouteApi({ baseUrl: props.baseUrl ?? '' });
  }, [props.api, props.baseUrl]);
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [form, setForm] = useState<DraftFormValues>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedKeys, setSubmittedKeys] = useState<string[]>([]);

  const load = useCallback(async (): Promise<void> => {
    setState({ kind: 'loading' });
    try {
      const items = await api.list();
      setState({ kind: 'ready', items });
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载失败';
      setState({ kind: 'error', code: 'E_LIST_FAILED', message });
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const onChange = useCallback((field: keyof DraftFormValues, value: string): void => {
    setForm((prev) => ({ ...prev, [field]: value }));
  }, []);

  const onSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
      event.preventDefault();
      if (submitting) {
        return;
      }
      const validation = validateDraftForm(form);
      if (!validation.ok) {
        setSubmitError(`${validation.code}: ${validation.message}`);
        return;
      }
      const key = draftKey(form);
      if (submittedKeys.includes(key)) {
        setSubmitError('E_DUPLICATE_SUBMIT: 相同文档/类型/指派人已提交，请勿重复提交');
        return;
      }
      setSubmitting(true);
      setSubmitError(null);
      try {
        const created = await api.createDraft(validation.value);
        setSubmittedKeys((prev) => [...prev, key]);
        setForm(EMPTY_FORM);
        setState((prev) =>
          prev.kind === 'ready' ? { kind: 'ready', items: [created, ...prev.items] } : prev,
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : '创建草稿失败';
        setSubmitError(`E_CREATE_FAILED: ${message}`);
      } finally {
        setSubmitting(false);
      }
    },
    [api, form, submittedKeys, submitting],
  );

  const items = useMemo<DocumentTaskRouteItem[]>(() => (state.kind === 'ready' ? state.items : []), [state]);

  return (
    <div data-testid="document-task-route-page">
      <ProtoPage
        eyebrow="文档任务派发"
        title="文档任务路由"
        hint={<>基于真实文档（<code>文档文件明细</code>）派发审阅 / 修订 / 发布任务；文档标题由服务端带出。<strong>上传与检疫最容易被跳过，也最容易出事</strong>：带宏的表格、带外链的图纸，一进厂就是风险。</>}
        tabs={embedded ? undefined : [
          { label: '文档任务派发（本步骤）', path: '/documents/task-route', current: true },
          { label: '文档旅程', path: '/documents/journey' },
          { label: '知识文档清单', path: '/documents/knowledge' },
        ]}
        stepLabel={embedded ? undefined : { title: '文档链', note: '上传检疫 → 修订审阅 → 权限治理 → 受控读取' }}
        steps={embedded ? undefined : [
          { title: '上传与检疫', owner: '文档岗', state: 'current' },
          { title: '修订发布审阅', owner: '文档岗 / 审阅人' },
          { title: '权限治理', owner: '文档岗' },
          { title: '受控读取', owner: '全员' },
          { title: '版本追溯', owner: '文档岗' },
        ]}
      >
        <ProtoSection title="派发文档任务" bleed={false} meta="写新任务台账">
      <form onSubmit={(e) => void onSubmit(e)} style={{ display: 'grid', gap: 8, marginBottom: 24 }}>
        <label>
          文档 fileId
          <input
            data-testid="field-fileId"
            value={form.fileId}
            onChange={(e) => onChange('fileId', e.target.value)}
            placeholder="docFileDetails 的 key"
            style={{ display: 'block', width: '100%' }}
          />
        </label>
        <label>
          任务类型
          <select
            data-testid="field-taskType"
            value={form.taskType}
            onChange={(e) => onChange('taskType', e.target.value)}
            style={{ display: 'block', width: '100%' }}
          >
            {TASK_TYPES.map((t) => (
              <option key={t} value={t}>{TASK_TYPE_LABELS[t]}（{t}）</option>
            ))}
          </select>
        </label>
        <label>
          指派人
          <input
            data-testid="field-assignee"
            value={form.assignee}
            onChange={(e) => onChange('assignee', e.target.value)}
            style={{ display: 'block', width: '100%' }}
          />
        </label>
        <label>
          截止日期（可空）
          <input
            data-testid="field-dueDate"
            value={form.dueDate}
            onChange={(e) => onChange('dueDate', e.target.value)}
            placeholder="YYYY-MM-DD"
            style={{ display: 'block', width: '100%' }}
          />
        </label>
        <label>
          备注（可空）
          <input
            data-testid="field-note"
            value={form.note}
            onChange={(e) => onChange('note', e.target.value)}
            style={{ display: 'block', width: '100%' }}
          />
        </label>
        <button type="submit" data-testid="submit-draft" disabled={submitting}>
          {submitting ? '提交中…' : '创建任务'}
        </button>
        {submitError !== null ? (
          <p data-testid="submit-error" style={{ color: '#c00', margin: 0 }}>
            {submitError}
          </p>
        ) : null}
      </form>
        </ProtoSection>

      {state.kind === 'loading' ? <p data-testid="state-loading">加载中…</p> : null}
      {state.kind === 'error' ? (
        <p data-testid="state-error" style={{ color: '#c00' }}>
          {state.code}: {state.message}
        </p>
      ) : null}
      {state.kind === 'ready' ? (
        <ProtoSection
          title="文档任务清单"
          meta="审阅 / 修订 / 发布"
          lead={<>文件这一块，版本号、修订说明、审阅人三样必须写清，缺一样就不能发；派发任务要把这三样带出来。</>}
          aside={
            <>
              <small>下一步</small>
              <strong>看文件流转轨迹</strong>
              <p>四个页签是文件四个阶段：上传检疫 → 修订发布审阅 → 权限治理 → 受控读取；任务派出去后到旅程页看走到哪了。</p>
              <a className="button" href="#/documents/journey">看文档旅程</a>
            </>
          }
        >
        <ul data-testid="task-route-list" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {items.length === 0 ? <li data-testid="empty">暂无文档任务（任务由本页创建）</li> : null}
          {items.map((item) => (
            <li
              key={item.id}
              data-testid={`task-route-item-${item.id}`}
              style={{ border: '1px solid #ddd', borderRadius: 6, padding: 12, marginBottom: 8 }}
            >
              <strong>{item.caption || item.fileId}</strong>
              <div style={{ color: '#555', fontSize: 13 }}>
                类型 {TASK_TYPE_LABELS[item.taskType] ?? item.taskType} · 指派 {item.assignee}
                {item.dueDate ? ` · 截止 ${item.dueDate}` : ''}
              </div>
              <div style={{ fontSize: 12, color: '#888' }}>
                状态 {TASK_STATUS_LABELS[item.status] ?? item.status} · 文档 {item.fileId}
                {item.note ? ` · 备注 ${item.note}` : ''}
                {item.updatedAt ? ` · 更新 ${item.updatedAt}` : ''}
              </div>
            </li>
          ))}
        </ul>
        </ProtoSection>
      ) : null}
      </ProtoPage>
    </div>
  );
}

export default DocumentTaskRoute;

// ── 真服务接线（GET page/documentTaskRoute + POST page/documentTaskRoute/draft）──
export interface HttpDocumentTaskRouteApiOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

export function createHttpDocumentTaskRouteApi(
  options: HttpDocumentTaskRouteApiOptions,
): DocumentTaskRouteApi {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl.replace(/\/+$/, '');

  async function call(path: string, init?: RequestInit): Promise<unknown> {
    let res: Response;
    try { res = await fetchImpl(`${baseUrl}${path}`, init); }
    catch (err) { throw new Error(`网络请求失败：${err instanceof Error ? err.message : String(err)}`); }
    let body: unknown;
    try { body = await res.json(); } catch { throw new Error('响应不是合法 JSON'); }
    const o = (body ?? {}) as Record<string, unknown>;
    if (typeof o.code === 'number') {
      if (o.code !== 0) throw new Error(String(o.message ?? `业务错误码 ${o.code}`));
      return o.data;
    }
    if (!res.ok) throw new Error(String(o.message ?? `服务端错误：HTTP ${res.status}`));
    return body;
  }

  const toItem = (r: Record<string, unknown>): DocumentTaskRouteItem => ({
    id: String(r.id ?? r.taskId ?? ''),
    fileId: String(r.fileId ?? ''),
    caption: String(r.caption ?? ''),
    taskType: (String(r.taskType ?? 'review') as DocumentTaskRouteItem['taskType']),
    assignee: String(r.assignee ?? ''),
    dueDate: r.dueDate == null ? null : String(r.dueDate),
    note: String(r.note ?? ''),
    status: (String(r.status ?? 'open') as DocumentTaskRouteItem['status']),
    updatedAt: r.updatedAt == null ? null : String(r.updatedAt),
  });

  return {
    async list(): Promise<DocumentTaskRouteItem[]> {
      const data = await call('/api/tnet/page/documentTaskRoute') as Record<string, unknown>;
      const raw = Array.isArray(data.items) ? data.items as Array<Record<string, unknown>> : [];
      return raw.map(toItem);
    },
    async createDraft(input: DocumentTaskDraftInput): Promise<DocumentTaskRouteItem> {
      const validation = validateDraftForm({
        fileId: input.fileId, taskType: input.taskType, assignee: input.assignee,
        dueDate: input.dueDate ?? '', note: input.note ?? '',
      });
      if (!validation.ok) throw new Error(validation.message);
      const data = await call('/api/tnet/page/documentTaskRoute/draft', {
        method: 'POST', headers: { 'content-type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(validation.value),
      }) as Record<string, unknown>;
      return toItem(data);
    },
  };
}
