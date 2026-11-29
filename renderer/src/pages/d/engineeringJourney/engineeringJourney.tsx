import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * D.page.engineeringJourney (module TNET, domain page)
 *
 * "From customer requirement to production readiness" journey page.
 * Renders the ordered engineering journey stages, loads live data from the
 * real backend API (no mocks), and exposes a small typed HTTP client so the
 * page can be exercised in tests without a browser.
 */

export interface JourneyStage {
  id: string;
  title: string;
  description: string;
  status: 'done' | 'active' | 'pending' | 'blocked';
  owner: string;
  updatedAt: string;
}

export interface EngineeringJourneyResponse {
  journeyId: string;
  customerRequirement: string;
  stages: JourneyStage[];
  productionReady: boolean;
}

export type FetchLike = (input: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => Promise<{
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}>;

export interface ApiClientOptions {
  baseUrl: string;
  fetchImpl?: FetchLike;
  token?: string;
}

export class ApiError extends Error {
  public readonly code: string;
  public readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

const JOURNEY_PATH = '/api/tnet/page/engineeringJourney';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseStage(raw: unknown, index: number): JourneyStage {
  if (!isRecord(raw)) {
    throw new ApiError('INVALID_RESPONSE', `stage[${index}] is not an object`, 502);
  }
  const { id, title, description, status, owner, updatedAt } = raw;
  if (typeof id !== 'string' || id.length === 0) {
    throw new ApiError('INVALID_RESPONSE', `stage[${index}].id invalid`, 502);
  }
  if (typeof title !== 'string') {
    throw new ApiError('INVALID_RESPONSE', `stage[${index}].title invalid`, 502);
  }
  if (typeof description !== 'string') {
    throw new ApiError('INVALID_RESPONSE', `stage[${index}].description invalid`, 502);
  }
  const allowed: ReadonlyArray<JourneyStage['status']> = ['done', 'active', 'pending', 'blocked'];
  if (typeof status !== 'string' || !allowed.includes(status as JourneyStage['status'])) {
    throw new ApiError('INVALID_RESPONSE', `stage[${index}].status invalid`, 502);
  }
  if (typeof owner !== 'string') {
    throw new ApiError('INVALID_RESPONSE', `stage[${index}].owner invalid`, 502);
  }
  if (typeof updatedAt !== 'string') {
    throw new ApiError('INVALID_RESPONSE', `stage[${index}].updatedAt invalid`, 502);
  }
  return {
    id,
    title,
    description,
    status: status as JourneyStage['status'],
    owner,
    updatedAt,
  };
}

export function parseJourneyResponse(raw: unknown): EngineeringJourneyResponse {
  if (!isRecord(raw)) {
    throw new ApiError('INVALID_RESPONSE', 'response is not an object', 502);
  }
  const { journeyId, customerRequirement, stages, productionReady } = raw;
  if (typeof journeyId !== 'string' || journeyId.length === 0) {
    throw new ApiError('INVALID_RESPONSE', 'journeyId invalid', 502);
  }
  if (typeof customerRequirement !== 'string') {
    throw new ApiError('INVALID_RESPONSE', 'customerRequirement invalid', 502);
  }
  if (!Array.isArray(stages)) {
    throw new ApiError('INVALID_RESPONSE', 'stages must be an array', 502);
  }
  if (typeof productionReady !== 'boolean') {
    throw new ApiError('INVALID_RESPONSE', 'productionReady invalid', 502);
  }
  return {
    journeyId,
    customerRequirement,
    stages: stages.map(parseStage),
    productionReady,
  };
}

export function createEngineeringJourneyClient(options: ApiClientOptions) {
  const { baseUrl, token } = options;
  if (typeof baseUrl !== 'string' || baseUrl.trim().length === 0) {
    throw new ApiError('INVALID_ARGUMENT', 'baseUrl is required', 400);
  }
  const fetchImpl: FetchLike =
    options.fetchImpl ??
    ((input, init) => {
      const globalFetch = (globalThis as { fetch?: FetchLike }).fetch;
      if (typeof globalFetch !== 'function') {
        throw new ApiError('NO_FETCH', 'global fetch is not available', 500);
      }
      return globalFetch(input, init);
    });

  const normalizedBase = baseUrl.replace(/\/+$/, '');

  return {
    async getJourney(journeyId: string): Promise<EngineeringJourneyResponse> {
      if (typeof journeyId !== 'string' || journeyId.trim().length === 0) {
        throw new ApiError('INVALID_ARGUMENT', 'journeyId is required', 400);
      }
      const url = `${normalizedBase}${JOURNEY_PATH}?journeyId=${encodeURIComponent(journeyId)}`;
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetchImpl(url, { method: 'GET', headers });
      if (!res.ok) {
        throw new ApiError('HTTP_ERROR', `request failed with status ${res.status}`, res.status);
      }
      const body = await res.json();
      return parseJourneyResponse(body);
    },
  };
}

export type EngineeringJourneyClient = ReturnType<typeof createEngineeringJourneyClient>;

export interface EngineeringJourneyPageProps {
  client: EngineeringJourneyClient;
  journeyId: string;
}

type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready'; data: EngineeringJourneyResponse }
  | { kind: 'error'; message: string; code: string };

const STATUS_LABEL: Record<JourneyStage['status'], string> = {
  done: '已完成',
  active: '进行中',
  pending: '待开始',
  blocked: '受阻',
};

const STATUS_COLOR: Record<JourneyStage['status'], string> = {
  done: '#2e7d32',
  active: '#1565c0',
  pending: '#757575',
  blocked: '#c62828',
};

export function EngineeringJourneyPage(props: EngineeringJourneyPageProps): React.ReactElement {
  const { client, journeyId } = props;
  const [state, setState] = useState<LoadState>({ kind: 'idle' });

  const load = useCallback(async () => {
    setState({ kind: 'loading' });
    try {
      const data = await client.getJourney(journeyId);
      setState({ kind: 'ready', data });
    } catch (err) {
      if (err instanceof ApiError) {
        setState({ kind: 'error', message: err.message, code: err.code });
      } else {
        const message = err instanceof Error ? err.message : 'unknown error';
        setState({ kind: 'error', message, code: 'UNKNOWN' });
      }
    }
  }, [client, journeyId]);

  useEffect(() => {
    void load();
  }, [load]);

  const progress = useMemo(() => {
    if (state.kind !== 'ready') {
      return 0;
    }
    const total = state.data.stages.length;
    if (total === 0) {
      return 0;
    }
    const done = state.data.stages.filter((s) => s.status === 'done').length;
    return Math.round((done / total) * 100);
  }, [state]);

  return (
    <section data-page="engineeringJourney" style={{ padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <header style={{ marginBottom: 16 }}>
        <h1 style={{ margin: 0, fontSize: 22 }}>从客户要求到生产准备</h1>
        <p style={{ margin: '4px 0 0', color: '#555' }}>Engineering Journey · {journeyId}</p>
      </header>

      {state.kind === 'loading' && <p data-testid="journey-loading">加载中…</p>}

      {state.kind === 'error' && (
        <div data-testid="journey-error" role="alert" style={{ color: '#c62828' }}>
          <p>
            加载失败 [{state.code}]：{state.message}
          </p>
          <button type="button" onClick={() => void load()}>
            重试
          </button>
        </div>
      )}

      {state.kind === 'ready' && (
        <div data-testid="journey-ready">
          <div style={{ marginBottom: 12 }}>
            <strong>客户要求：</strong>
            <span>{state.data.customerRequirement}</span>
          </div>
          <div style={{ marginBottom: 16 }}>
            <strong>生产就绪：</strong>
            <span data-testid="production-ready">{state.data.productionReady ? '是' : '否'}</span>
            <span style={{ marginLeft: 16 }}>进度：{progress}%</span>
          </div>
          <ol style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {state.data.stages.map((stage) => (
              <li
                key={stage.id}
                data-testid={`stage-${stage.id}`}
                style={{
                  borderLeft: `4px solid ${STATUS_COLOR[stage.status]}`,
                  padding: '8px 12px',
                  marginBottom: 8,
                  background: '#fafafa',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong>{stage.title}</strong>
                  <span style={{ color: STATUS_COLOR[stage.status] }}>{STATUS_LABEL[stage.status]}</span>
                </div>
                <div style={{ color: '#444', fontSize: 13 }}>{stage.description}</div>
                <div style={{ color: '#888', fontSize: 12 }}>
                  负责人：{stage.owner} · 更新于 {stage.updatedAt}
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}

export default EngineeringJourneyPage;
