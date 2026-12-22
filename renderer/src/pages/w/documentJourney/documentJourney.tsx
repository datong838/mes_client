import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ProtoPage, ProtoSection } from '../../../components/ProtoLayout.js';

/**
 * W.page.documentJourney —— 文档流转轨迹
 *
 * 2026-12-02 以老库为准改造（接线台账 §6.4）：
 *   服务端 `GET page/documentJourney?fileId=…` 必须带 fileId（否则 400），返回
 *   { flowId, caption, versions[]（同 docFlowId 的全部版本：state/fileName/publishedBy/
 *   uploadedAt/effectiveDate）, tasks[]（该文档派生的任务） }。
 *   原页面按「documentId + 抽象 steps」设计，老库没有"步骤"这种结构 ——
 *   改为：输入 fileId → 版本链（每一步=一个版本）+ 任务列表。
 *   版本状态文案**显示原值**（已审/待审…），只为样式映射 done/pending，不猜语义。
 */

export interface DocumentJourneyVersion {
  key: string;
  version: string;
  state: string;
  fileName: string;
  publishedBy: string;
  uploadedAt: string;
  effectiveDate: string;
}

export interface DocumentJourneyTask {
  id: string;
  taskType: string;
  assignee: string;
  status: string;
  dueDate: string | null;
  note: string;
}

export interface DocumentJourneyData {
  flowId: string;
  caption: string;
  versions: DocumentJourneyVersion[];
  tasks: DocumentJourneyTask[];
}

export interface DocumentJourneyApi {
  getJourney(fileId: string): Promise<DocumentJourneyData>;
}

export interface DocumentJourneyProps {
  /** 合并页内渲染：撤跨页页签与自写文档链，段导航由合并页统一给出 */
  embedded?: boolean;
  api: DocumentJourneyApi;
  /** 可选的初始 fileId（等价于 docFileDetails 的 key） */
  documentId?: string;
  initialFileId?: string;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; code: string; message: string }
  | { kind: 'ready'; data: DocumentJourneyData };

export const ERR_INVALID_DOCUMENT_ID = 'E_INVALID_DOCUMENT_ID';

export function validateDocumentId(documentId: unknown): string {
  if (typeof documentId !== 'string' || documentId.trim().length === 0) {
    throw new Error(ERR_INVALID_DOCUMENT_ID);
  }
  return documentId.trim();
}

/** 只为样式：已审=done、待审=pending，其它 active（文案始终显示原值）。 */
export function statusOfState(state: string): 'pending' | 'active' | 'done' | 'failed' {
  if (state.includes('已审') || state.includes('通过')) return 'done';
  if (state.includes('待审') || state.includes('草稿')) return 'pending';
  if (state.includes('失败') || state.includes('驳回')) return 'failed';
  return 'active';
}

export function statusLabel(status: 'pending' | 'active' | 'done' | 'failed'): string {
  switch (status) {
    case 'pending':
      return '待处理';
    case 'active':
      return '进行中';
    case 'done':
      return '已完成';
    case 'failed':
      return '失败';
    default:
      return '未知';
  }
}

export function DocumentJourney(props: DocumentJourneyProps): React.ReactElement {
  const embedded = Boolean(props.embedded);
  const { api } = props;
  const [fileId, setFileId] = useState<string>(props.initialFileId ?? props.documentId ?? '');
  const [state, setState] = useState<LoadState>({ kind: 'idle' });

  const load = useCallback(
    async (target?: string): Promise<void> => {
      const raw = target ?? fileId;
      let id: string;
      try {
        id = validateDocumentId(raw);
      } catch (err) {
        setState({
          kind: 'error',
          code: ERR_INVALID_DOCUMENT_ID,
          message: err instanceof Error ? err.message : String(err),
        });
        return;
      }
      setState({ kind: 'loading' });
      try {
        const data = await api.getJourney(id);
        setState({ kind: 'ready', data });
      } catch (err) {
        setState({
          kind: 'error',
          code: 'E_LOAD_FAILED',
          message: err instanceof Error ? err.message : String(err),
        });
      }
    },
    [api, fileId],
  );

  useEffect(() => {
    const initial = props.initialFileId ?? props.documentId ?? '';
    if (initial.trim().length > 0) {
      void load(initial);
    }
    // 只在挂载时自动加载一次，后续由表单触发
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const versions = useMemo<DocumentJourneyVersion[]>(
    () => (state.kind === 'ready' ? state.data.versions : []),
    [state],
  );
  const tasks = useMemo<DocumentJourneyTask[]>(
    () => (state.kind === 'ready' ? state.data.tasks : []),
    [state],
  );

  return (
    <div className="document-journey" data-testid="document-journey">
      <ProtoPage
        eyebrow="文档流转轨迹"
        title="文档流转轨迹"
        hint={<>谁什么时候看过、改了哪一版、审阅人是谁——受控读取的轨迹在这里。四个页签是四个阶段，切页签只改变显示，不改读取范围。</>}
        tabs={embedded ? undefined : [
          { label: '文档任务派发', path: '/documents/task-route' },
          { label: '文档旅程（本步骤）', path: '/documents/journey', current: true },
          { label: '知识文档清单', path: '/documents/knowledge' },
        ]}
        stepLabel={embedded ? undefined : { title: '文档链', note: '上传检疫 → 修订审阅 → 权限治理 → 受控读取' }}
        steps={embedded ? undefined : [
          { title: '上传与检疫', owner: '文档岗', state: 'done' },
          { title: '修订发布审阅', owner: '文档岗 / 审阅人', state: 'done' },
          { title: '权限治理', owner: '文档岗', state: 'done' },
          { title: '受控读取', owner: '全员', state: 'current' },
          { title: '版本追溯', owner: '文档岗' },
        ]}
      >
        <ProtoSection title="按文档 fileId 查轨迹" bleed={false} meta="docFileDetails 的 key">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void load(fileId);
          }}
        >
          <label htmlFor="dj-file-id">文档 fileId</label>
          <input
            id="dj-file-id"
            data-testid="document-journey-file-id"
            value={fileId}
            onChange={(e) => setFileId(e.target.value)}
            placeholder="docFileDetails 的 key，如 2023050001#1"
          />
          <button type="submit" data-testid="document-journey-load-btn">查询</button>
        </form>
        {state.kind === 'ready' ? (
          <p className="document-journey__title" data-testid="document-journey-title">
            {state.data.caption || '(无标题)'} · 文档流 {state.data.flowId}
          </p>
        ) : null}
        </ProtoSection>

      {state.kind === 'loading' ? <p data-testid="document-journey-loading">加载中…</p> : null}

      {state.kind === 'error' ? (
        <div className="document-journey__error" data-testid="document-journey-error">
          <span data-testid="document-journey-error-code">{state.code}</span>
          <span data-testid="document-journey-error-message">{state.message}</span>
          <button type="button" onClick={() => void load(fileId)}>重试</button>
        </div>
      ) : null}

      {state.kind === 'ready' ? (
        <ol className="document-journey__steps" data-testid="document-journey-steps">
          {versions.length === 0 ? (
            <li data-testid="document-journey-empty">该文档没有版本记录</li>
          ) : null}
          {versions.map((v) => {
            const status = statusOfState(v.state);
            return (
              <li
                key={v.key}
                className={`document-journey__step document-journey__step--${status}`}
                data-testid={`document-journey-step-${v.key}`}
                data-status={status}
              >
                <span className="document-journey__step-title">
                  版本 {v.version || '—'} · {v.fileName || '（无文件名）'}
                </span>
                <span className="document-journey__step-status">{v.state || '—'}</span>
                {v.uploadedAt ? <time className="document-journey__step-at">上传 {v.uploadedAt}</time> : null}
                {v.effectiveDate ? <time className="document-journey__step-at">生效 {v.effectiveDate}</time> : null}
                {v.publishedBy ? <span className="document-journey__step-note">发布人 {v.publishedBy}</span> : null}
              </li>
            );
          })}
        </ol>
      ) : null}

      {state.kind === 'ready' && tasks.length > 0 ? (
        <ProtoSection
          title="文档任务轨迹"
          meta="版本 / 任务 / 状态"
          lead={<>文件三样必须写清才能发：版本号、修订说明、审阅人。受控读取要能回答「谁什么时候看过」。</>}
          aside={
            <>
              <small>下一步</small>
              <strong>回看文档清单</strong>
              <p>分类树（docCata）现有数据为空，清单页不提供按分类浏览；要看某份文档的版本轨迹用本页按 fileId 查。</p>
              <a className="button" href="#/documents/knowledge">看知识文档清单</a>
            </>
          }
        >
        <div className="table-scroll">
        <table className="document-journey__tasks" data-testid="document-journey-tasks">
          <thead>
            <tr>
              <th>任务类型</th>
              <th>指派人</th>
              <th>状态</th>
              <th>截止</th>
              <th>备注</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((t) => (
              <tr key={t.id} data-testid={`document-journey-task-${t.id}`}>
                <td>{t.taskType}</td>
                <td>{t.assignee}</td>
                <td>{t.status}</td>
                <td>{t.dueDate ?? '—'}</td>
                <td>{t.note || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
        </ProtoSection>
      ) : null}
      </ProtoPage>
    </div>
  );
}

export default DocumentJourney;

// ── 真服务接线（GET page/documentJourney?fileId=…）───────────────────────────
export interface HttpDocumentJourneyApiOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

export function createHttpDocumentJourneyApi(
  options: HttpDocumentJourneyApiOptions,
): DocumentJourneyApi {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = options.baseUrl.replace(/\/+$/, '');

  return {
    async getJourney(fileId: string): Promise<DocumentJourneyData> {
      const id = validateDocumentId(fileId);
      const qs = new URLSearchParams({ fileId: id });
      let res: Response;
      try { res = await fetchImpl(`${baseUrl}/api/tnet/page/documentJourney?${qs.toString()}`, { headers: { Accept: 'application/json' } }); }
      catch (err) { throw new Error(`网络请求失败：${err instanceof Error ? err.message : String(err)}`); }
      let body: unknown;
      try { body = await res.json(); } catch { throw new Error('响应不是合法 JSON'); }
      const o = (body ?? {}) as Record<string, unknown>;
      if (!res.ok) throw new Error(String(o.message ?? `服务端错误：HTTP ${res.status}`));
      if (typeof o.code === 'number' && o.code !== 0) throw new Error(String(o.message ?? `业务错误码 ${o.code}`));
      const payload = (typeof o.code === 'number' ? o.data : body) as Record<string, unknown>;

      const rawVersions = Array.isArray(payload.versions) ? payload.versions as Array<Record<string, unknown>> : [];
      const rawTasks = Array.isArray(payload.tasks) ? payload.tasks as Array<Record<string, unknown>> : [];
      return {
        flowId: String(payload.flowId ?? ''),
        caption: String(payload.caption ?? ''),
        versions: rawVersions.map((v) => ({
          key: String(v.key ?? ''),
          version: String(v.version ?? ''),
          state: String(v.state ?? ''),
          fileName: String(v.fileName ?? ''),
          publishedBy: String(v.publishedBy ?? ''),
          uploadedAt: String(v.uploadedAt ?? ''),
          effectiveDate: String(v.effectiveDate ?? ''),
        })),
        tasks: rawTasks.map((t) => ({
          id: String(t.taskId ?? t.id ?? ''),
          taskType: String(t.taskType ?? ''),
          assignee: String(t.assignee ?? ''),
          status: String(t.status ?? ''),
          dueDate: t.dueDate == null ? null : String(t.dueDate),
          note: String(t.note ?? ''),
        })),
      };
    },
  };
}
