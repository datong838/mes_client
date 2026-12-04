import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { statusLabel } from '../../../lib/statusLabel.js';

export type HandoffTaskStatus = 'pending' | 'in_progress' | 'done';

export interface HandoffTask {
  id: string;
  title: string;
  sourceStation: string;
  targetStation: string;
  status: HandoffTaskStatus;
  priority: 'low' | 'normal' | 'high';
  createdAt: string;
  note?: string;
}

export interface HandoffDraftPayload {
  taskId: string;
  targetStation: string;
  note: string;
  idempotencyKey: string;
}

export interface HandoffDraftResult {
  draftId: string;
  taskId: string;
  accepted: boolean;
  createdAt: string;
}

export interface HandoffApiClient {
  listPendingTasks(): Promise<HandoffTask[]>;
  submitHandoffDraft(payload: HandoffDraftPayload): Promise<HandoffDraftResult>;
}

export type HandoffErrorCode =
  | 'INVALID_TASK_ID'
  | 'INVALID_TARGET_STATION'
  | 'INVALID_NOTE'
  | 'DUPLICATE_SUBMIT'
  | 'NETWORK_ERROR';

export interface HandoffError {
  code: HandoffErrorCode;
  message: string;
}

export class HandoffValidationError extends Error {
  readonly code: HandoffErrorCode;
  constructor(code: HandoffErrorCode, message: string) {
    super(message);
    this.name = 'HandoffValidationError';
    this.code = code;
  }
}

const TASK_ID_PATTERN = /^[A-Za-z0-9_-]{3,64}$/;
const STATION_PATTERN = /^[A-Za-z0-9_-]{2,32}$/;
const NOTE_MAX_LENGTH = 200;

export function validateHandoffDraftInput(input: {
  taskId: string;
  targetStation: string;
  note: string;
}): HandoffError | null {
  if (!TASK_ID_PATTERN.test(input.taskId)) {
    return { code: 'INVALID_TASK_ID', message: '任务编号格式非法' };
  }
  if (!STATION_PATTERN.test(input.targetStation)) {
    return { code: 'INVALID_TARGET_STATION', message: '目标工位格式非法' };
  }
  if (input.note.length > NOTE_MAX_LENGTH) {
    return { code: 'INVALID_NOTE', message: `备注不能超过 ${NOTE_MAX_LENGTH} 字` };
  }
  return null;
}

export function buildIdempotencyKey(taskId: string, targetStation: string): string {
  return `${taskId}::${targetStation}`;
}

export interface HandoffDraftServiceOptions {
  client: HandoffApiClient;
  submittedKeys?: Set<string>;
}

export class HandoffDraftService {
  private readonly client: HandoffApiClient;
  private readonly submittedKeys: Set<string>;

  constructor(options: HandoffDraftServiceOptions) {
    this.client = options.client;
    this.submittedKeys = options.submittedKeys ?? new Set<string>();
  }

  async listPendingTasks(): Promise<HandoffTask[]> {
    return this.client.listPendingTasks();
  }

  async submitDraft(input: {
    taskId: string;
    targetStation: string;
    note: string;
  }): Promise<HandoffDraftResult> {
    const validationError = validateHandoffDraftInput(input);
    if (validationError) {
      throw new HandoffValidationError(validationError.code, validationError.message);
    }
    const idempotencyKey = buildIdempotencyKey(input.taskId, input.targetStation);
    if (this.submittedKeys.has(idempotencyKey)) {
      throw new HandoffValidationError('DUPLICATE_SUBMIT', '该任务已提交接力草稿，请勿重复提交');
    }
    const result = await this.client.submitHandoffDraft({
      taskId: input.taskId,
      targetStation: input.targetStation,
      note: input.note,
      idempotencyKey,
    });
    this.submittedKeys.add(idempotencyKey);
    return result;
  }
}

export interface MobileTaskHandoffDraftProps {
  client: HandoffApiClient;
}

type LoadState = 'idle' | 'loading' | 'ready' | 'error';

export function MobileTaskHandoffDraft(props: MobileTaskHandoffDraftProps): React.ReactElement {
  const service = useMemo(() => new HandoffDraftService({ client: props.client }), [props.client]);
  const [tasks, setTasks] = useState<HandoffTask[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('idle');
  const [loadError, setLoadError] = useState<string>('');
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [targetStation, setTargetStation] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [submitError, setSubmitError] = useState<string>('');
  const [submitSuccess, setSubmitSuccess] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const loadTasks = useCallback(async () => {
    setLoadState('loading');
    setLoadError('');
    try {
      const list = await service.listPendingTasks();
      setTasks(list);
      setLoadState('ready');
    } catch (err) {
      setLoadState('error');
      setLoadError(err instanceof Error ? err.message : '加载待核任务失败');
    }
  }, [service]);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId],
  );

  const handleSelectTask = useCallback((task: HandoffTask) => {
    setSelectedTaskId(task.id);
    setTargetStation(task.targetStation);
    setSubmitError('');
    setSubmitSuccess('');
  }, []);

  const handleSubmit = useCallback(async () => {
    setSubmitError('');
    setSubmitSuccess('');
    setSubmitting(true);
    try {
      const result = await service.submitDraft({
        taskId: selectedTaskId,
        targetStation,
        note,
      });
      setSubmitSuccess(`接力草稿已提交：${result.draftId}`);
      setNote('');
    } catch (err) {
      if (err instanceof HandoffValidationError) {
        setSubmitError(`[${err.code}] ${err.message}`);
      } else {
        setSubmitError(err instanceof Error ? err.message : '提交失败');
      }
    } finally {
      setSubmitting(false);
    }
  }, [service, selectedTaskId, targetStation, note]);

  return (
    <div className="mobile-task-handoff-draft" data-testid="mobile-task-handoff-draft">
      <header className="mobile-task-handoff-draft__header">
        <h1>来料待核任务接力</h1>
        <button type="button" onClick={() => void loadTasks()} disabled={loadState === 'loading'}>
          刷新
        </button>
      </header>

      {loadState === 'loading' && <p data-testid="loading">加载中…</p>}
      {loadState === 'error' && (
        <p data-testid="load-error" role="alert">
          {loadError}
        </p>
      )}

      {loadState === 'ready' && tasks.length === 0 && (
        <p data-testid="empty">暂无待核任务</p>
      )}

      {loadState === 'ready' && tasks.length > 0 && (
        <ul className="mobile-task-handoff-draft__list" data-testid="task-list">
          {tasks.map((task) => (
            <li
              key={task.id}
              data-testid={`task-item-${task.id}`}
              className={task.id === selectedTaskId ? 'is-selected' : ''}
              onClick={() => handleSelectTask(task)}
            >
              <span className="title">{task.title}</span>
              <span className="meta">
                {task.sourceStation} → {task.targetStation}
              </span>
              <span className={`status status--${task.status}`}>{statusLabel(task.status)}</span>
            </li>
          ))}
        </ul>
      )}

      {selectedTask && (
        <section className="mobile-task-handoff-draft__form" data-testid="handoff-form">
          <h2>接力草稿</h2>
          <label>
            任务编号
            <input type="text" value={selectedTaskId} readOnly data-testid="input-task-id" />
          </label>
          <label>
            目标工位
            <input
              type="text"
              value={targetStation}
              onChange={(e) => setTargetStation(e.target.value)}
              data-testid="input-target-station"
            />
          </label>
          <label>
            备注
            <textarea
              value={note}
              maxLength={NOTE_MAX_LENGTH}
              onChange={(e) => setNote(e.target.value)}
              data-testid="input-note"
            />
          </label>
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={submitting}
            data-testid="submit-button"
          >
            {submitting ? '提交中…' : '提交接力'}
          </button>
          {submitError && (
            <p data-testid="submit-error" role="alert">
              {submitError}
            </p>
          )}
          {submitSuccess && <p data-testid="submit-success">{submitSuccess}</p>}
        </section>
      )}
    </div>
  );
}

export default MobileTaskHandoffDraft;
