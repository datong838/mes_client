import React, { useCallback, useEffect, useMemo, useState } from 'react';

export interface DocumentJourneyStep {
  id: string;
  title: string;
  status: 'pending' | 'active' | 'done' | 'failed';
  at?: string;
  note?: string;
}

export interface DocumentJourneyData {
  documentId: string;
  title: string;
  steps: DocumentJourneyStep[];
}

export interface DocumentJourneyApi {
  getJourney(documentId: string): Promise<DocumentJourneyData>;
}

export interface DocumentJourneyProps {
  api: DocumentJourneyApi;
  documentId: string;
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

export function statusLabel(status: DocumentJourneyStep['status']): string {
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

export function DocumentJourney({ api, documentId }: DocumentJourneyProps): React.ReactElement {
  const [state, setState] = useState<LoadState>({ kind: 'idle' });

  const load = useCallback(async (): Promise<void> => {
    let id: string;
    try {
      id = validateDocumentId(documentId);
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
  }, [api, documentId]);

  useEffect(() => {
    void load();
  }, [load]);

  const steps = useMemo<DocumentJourneyStep[]>(() => {
    return state.kind === 'ready' ? state.data.steps : [];
  }, [state]);

  return (
    <section className="document-journey" data-testid="document-journey">
      <header className="document-journey__header">
        <h2>文档流转轨迹</h2>
        {state.kind === 'ready' ? (
          <p className="document-journey__title" data-testid="document-journey-title">
            {state.data.title}
          </p>
        ) : null}
      </header>

      {state.kind === 'loading' ? (
        <p data-testid="document-journey-loading">加载中…</p>
      ) : null}

      {state.kind === 'error' ? (
        <div className="document-journey__error" data-testid="document-journey-error">
          <span data-testid="document-journey-error-code">{state.code}</span>
          <span data-testid="document-journey-error-message">{state.message}</span>
          <button type="button" onClick={() => void load()}>
            重试
          </button>
        </div>
      ) : null}

      {state.kind === 'ready' ? (
        <ol className="document-journey__steps" data-testid="document-journey-steps">
          {steps.map((step) => (
            <li
              key={step.id}
              className={`document-journey__step document-journey__step--${step.status}`}
              data-testid={`document-journey-step-${step.id}`}
              data-status={step.status}
            >
              <span className="document-journey__step-title">{step.title}</span>
              <span className="document-journey__step-status">{statusLabel(step.status)}</span>
              {step.at ? <time className="document-journey__step-at">{step.at}</time> : null}
              {step.note ? <p className="document-journey__step-note">{step.note}</p> : null}
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}

export default DocumentJourney;
