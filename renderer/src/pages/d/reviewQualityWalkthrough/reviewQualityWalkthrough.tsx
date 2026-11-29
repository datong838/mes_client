import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface QualityWalkthroughStep {
  id: string;
  stage: 'inspection' | 'qualityCase' | 'consumerSelection' | 'improvement';
  title: string;
  status: 'pending' | 'in_progress' | 'done' | 'blocked';
  owner: string;
  updatedAt: string;
  note?: string;
}

export interface QualityWalkthroughPayload {
  walkthroughId: string;
  productLine: string;
  batchNo: string;
  steps: QualityWalkthroughStep[];
}

export interface QualityWalkthroughApi {
  fetchWalkthrough(walkthroughId: string): Promise<QualityWalkthroughPayload>;
  advanceStep(walkthroughId: string, stepId: string, note: string): Promise<QualityWalkthroughPayload>;
}

export interface ReviewQualityWalkthroughProps {
  api: QualityWalkthroughApi;
  walkthroughId: string;
}

export type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; data: QualityWalkthroughPayload }
  | { kind: 'error'; code: string; message: string };

export const STAGE_LABELS: Record<QualityWalkthroughStep['stage'], string> = {
  inspection: '检验',
  qualityCase: '质量事件',
  consumerSelection: '客诉选件',
  improvement: '改进',
};

export const STATUS_LABELS: Record<QualityWalkthroughStep['status'], string> = {
  pending: '待处理',
  in_progress: '进行中',
  done: '已完成',
  blocked: '阻塞',
};

export function validateWalkthroughId(walkthroughId: string): string | null {
  if (typeof walkthroughId !== 'string' || walkthroughId.trim().length === 0) {
    return 'E_INVALID_WALKTHROUGH_ID';
  }
  if (!/^[A-Za-z0-9_-]{3,64}$/.test(walkthroughId)) {
    return 'E_INVALID_WALKTHROUGH_ID';
  }
  return null;
}

export function validateAdvanceInput(stepId: string, note: string): string | null {
  if (typeof stepId !== 'string' || stepId.trim().length === 0) {
    return 'E_INVALID_STEP_ID';
  }
  if (typeof note !== 'string' || note.trim().length === 0) {
    return 'E_INVALID_NOTE';
  }
  if (note.length > 500) {
    return 'E_NOTE_TOO_LONG';
  }
  return null;
}

export function ReviewQualityWalkthrough(props: ReviewQualityWalkthroughProps): JSX.Element {
  const { api, walkthroughId } = props;
  const [state, setState] = useState<LoadState>({ kind: 'idle' });
  const [noteDraft, setNoteDraft] = useState<string>('');
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    const idError = validateWalkthroughId(walkthroughId);
    if (idError !== null) {
      setState({ kind: 'error', code: idError, message: '走查单号非法' });
      return;
    }
    setState({ kind: 'loading' });
    try {
      const data = await api.fetchWalkthrough(walkthroughId);
      setState({ kind: 'ready', data });
    } catch (err) {
      const code = err instanceof Error && err.message.length > 0 ? err.message : 'E_FETCH_FAILED';
      setState({ kind: 'error', code, message: '加载走查数据失败' });
    }
  }, [api, walkthroughId]);

  useEffect(() => {
    void load();
  }, [load]);

  const steps = useMemo<QualityWalkthroughStep[]>(() => {
    return state.kind === 'ready' ? state.data.steps : [];
  }, [state]);

  const handleAdvance = useCallback(async (): Promise<void> => {
    if (selectedStepId === null) {
      setActionError('E_INVALID_STEP_ID');
      return;
    }
    const inputError = validateAdvanceInput(selectedStepId, noteDraft);
    if (inputError !== null) {
      setActionError(inputError);
      return;
    }
    if (submitting) {
      return;
    }
    setSubmitting(true);
    setActionError(null);
    try {
      const data = await api.advanceStep(walkthroughId, selectedStepId, noteDraft.trim());
      setState({ kind: 'ready', data });
      setNoteDraft('');
      setSelectedStepId(null);
    } catch (err) {
      const code = err instanceof Error && err.message.length > 0 ? err.message : 'E_ADVANCE_FAILED';
      setActionError(code);
    } finally {
      setSubmitting(false);
    }
  }, [api, noteDraft, selectedStepId, submitting, walkthroughId]);

  if (state.kind === 'loading' || state.kind === 'idle') {
    return (
      <section data-testid="review-quality-walkthrough" data-state="loading">
        <h2>检验到客诉改进走查</h2>
        <p>加载中…</p>
      </section>
    );
  }

  if (state.kind === 'error') {
    return (
      <section data-testid="review-quality-walkthrough" data-state="error">
        <h2>检验到客诉改进走查</h2>
        <p data-testid="error-code">{state.code}</p>
        <p>{state.message}</p>
        <button type="button" onClick={() => void load()}>
          重试
        </button>
      </section>
    );
  }

  const { data } = state;

  return (
    <section data-testid="review-quality-walkthrough" data-state="ready">
      <header>
        <h2>检验到客诉改进走查</h2>
        <dl>
          <dt>走查单号</dt>
          <dd data-testid="walkthrough-id">{data.walkthroughId}</dd>
          <dt>产品线</dt>
          <dd>{data.productLine}</dd>
          <dt>批次</dt>
          <dd>{data.batchNo}</dd>
        </dl>
      </header>
      <ol data-testid="step-list">
        {steps.map((step) => (
          <li
            key={step.id}
            data-testid={`step-${step.id}`}
            data-status={step.status}
            aria-selected={selectedStepId === step.id}
            onClick={() => setSelectedStepId(step.id)}
          >
            <span>{STAGE_LABELS[step.stage]}</span>
            <strong>{step.title}</strong>
            <span>{STATUS_LABELS[step.status]}</span>
            <span>{step.owner}</span>
            <time>{step.updatedAt}</time>
            {step.note !== undefined ? <p>{step.note}</p> : null}
          </li>
        ))}
      </ol>
      <div>
        <label htmlFor="advance-note">推进说明</label>
        <textarea
          id="advance-note"
          value={noteDraft}
          maxLength={500}
          onChange={(e) => setNoteDraft(e.target.value)}
        />
        <button type="button" disabled={submitting} onClick={() => void handleAdvance()}>
          {submitting ? '提交中…' : '推进步骤'}
        </button>
        {actionError !== null ? <p data-testid="action-error">{actionError}</p> : null}
      </div>
    </section>
  );
}

export default ReviewQualityWalkthrough;
