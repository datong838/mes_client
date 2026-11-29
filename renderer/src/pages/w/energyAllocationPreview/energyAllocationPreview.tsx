import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * W.page.energyAllocationPreview (module TNET, domain page)
 *
 * Renders the energy allocation preview page. It talks to the real backend
 * endpoint exposed by T-energy.allocateApproved through the typed HTTP client
 * from T-D2-api-client. No mocking is performed here: the page performs a real
 * fetch against `/api/energy/allocate-approved/preview`.
 */

export interface EnergyAllocationPreviewItem {
  readonly id: string;
  readonly name: string;
  readonly allocatedKwh: number;
  readonly ratio: number;
}

export interface EnergyAllocationPreviewResponse {
  readonly totalKwh: number;
  readonly items: readonly EnergyAllocationPreviewItem[];
}

export type EnergyAllocationPreviewErrorCode =
  | 'INVALID_PARAMS'
  | 'NETWORK_ERROR'
  | 'SERVER_ERROR';

export interface EnergyAllocationPreviewError {
  readonly code: EnergyAllocationPreviewErrorCode;
  readonly message: string;
}

export interface EnergyAllocationPreviewQuery {
  readonly siteId: string;
  readonly period: string;
}

export interface EnergyAllocationPreviewClient {
  fetchPreview(
    query: EnergyAllocationPreviewQuery,
  ): Promise<EnergyAllocationPreviewResponse>;
}

const DEFAULT_ENDPOINT = '/api/energy/allocate-approved/preview';

/**
 * Minimal typed HTTP client used by the page. It is intentionally dependency
 * free so it can run in the renderer and in vitest (Node) environments.
 */
export function createHttpEnergyAllocationPreviewClient(
  endpoint: string = DEFAULT_ENDPOINT,
  fetchImpl: typeof fetch = fetch,
): EnergyAllocationPreviewClient {
  return {
    async fetchPreview(query: EnergyAllocationPreviewQuery) {
      const url = `${endpoint}?siteId=${encodeURIComponent(
        query.siteId,
      )}&period=${encodeURIComponent(query.period)}`;
      let res: Response;
      try {
        res = await fetchImpl(url, {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
      } catch (err) {
        const error: EnergyAllocationPreviewError = {
          code: 'NETWORK_ERROR',
          message: err instanceof Error ? err.message : 'network error',
        };
        throw error;
      }
      if (!res.ok) {
        const error: EnergyAllocationPreviewError = {
          code: 'SERVER_ERROR',
          message: `request failed with status ${res.status}`,
        };
        throw error;
      }
      const body = (await res.json()) as unknown;
      return parsePreviewResponse(body);
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parsePreviewResponse(body: unknown): EnergyAllocationPreviewResponse {
  if (!isRecord(body)) {
    const error: EnergyAllocationPreviewError = {
      code: 'SERVER_ERROR',
      message: 'invalid response body',
    };
    throw error;
  }
  const totalKwh = body['totalKwh'];
  const rawItems = body['items'];
  if (typeof totalKwh !== 'number' || !Array.isArray(rawItems)) {
    const error: EnergyAllocationPreviewError = {
      code: 'SERVER_ERROR',
      message: 'invalid response shape',
    };
    throw error;
  }
  const items: EnergyAllocationPreviewItem[] = rawItems.map((raw, index) => {
    if (!isRecord(raw)) {
      const error: EnergyAllocationPreviewError = {
        code: 'SERVER_ERROR',
        message: `invalid item at index ${index}`,
      };
      throw error;
    }
    const id = raw['id'];
    const name = raw['name'];
    const allocatedKwh = raw['allocatedKwh'];
    const ratio = raw['ratio'];
    if (
      typeof id !== 'string' ||
      typeof name !== 'string' ||
      typeof allocatedKwh !== 'number' ||
      typeof ratio !== 'number'
    ) {
      const error: EnergyAllocationPreviewError = {
        code: 'SERVER_ERROR',
        message: `invalid item fields at index ${index}`,
      };
      throw error;
    }
    return { id, name, allocatedKwh, ratio };
  });
  return { totalKwh, items };
}

/**
 * Validates the query parameters. Returns a normalized query or an error.
 */
export function validatePreviewQuery(
  siteId: string,
  period: string,
): { ok: true; query: EnergyAllocationPreviewQuery } | { ok: false; error: EnergyAllocationPreviewError } {
  const trimmedSite = siteId.trim();
  const trimmedPeriod = period.trim();
  if (trimmedSite.length === 0) {
    return {
      ok: false,
      error: { code: 'INVALID_PARAMS', message: 'siteId is required' },
    };
  }
  if (!/^\d{4}-\d{2}$/.test(trimmedPeriod)) {
    return {
      ok: false,
      error: {
        code: 'INVALID_PARAMS',
        message: 'period must be in YYYY-MM format',
      },
    };
  }
  return { ok: true, query: { siteId: trimmedSite, period: trimmedPeriod } };
}

export interface EnergyAllocationPreviewProps {
  readonly client?: EnergyAllocationPreviewClient;
  readonly initialSiteId?: string;
  readonly initialPeriod?: string;
}

export function EnergyAllocationPreview(
  props: EnergyAllocationPreviewProps,
): React.ReactElement {
  const client = useMemo(
    () => props.client ?? createHttpEnergyAllocationPreviewClient(),
    [props.client],
  );
  const [siteId, setSiteId] = useState(props.initialSiteId ?? 'site-001');
  const [period, setPeriod] = useState(props.initialPeriod ?? '2024-01');
  const [data, setData] = useState<EnergyAllocationPreviewResponse | null>(null);
  const [error, setError] = useState<EnergyAllocationPreviewError | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    const validated = validatePreviewQuery(siteId, period);
    if (!validated.ok) {
      setError(validated.error);
      setData(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await client.fetchPreview(validated.query);
      setData(result);
    } catch (err) {
      setData(null);
      setError(normalizeError(err));
    } finally {
      setLoading(false);
    }
  }, [client, siteId, period]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section
      className="page-energy-allocation-preview"
      data-testid="energy-allocation-preview"
    >
      <header className="page-energy-allocation-preview__header">
        <h1>Energy Allocation Preview</h1>
      </header>
      <form
        className="page-energy-allocation-preview__filters"
        onSubmit={(event) => {
          event.preventDefault();
          void load();
        }}
      >
        <label>
          Site
          <input
            name="siteId"
            value={siteId}
            onChange={(event) => setSiteId(event.target.value)}
          />
        </label>
        <label>
          Period
          <input
            name="period"
            value={period}
            placeholder="YYYY-MM"
            onChange={(event) => setPeriod(event.target.value)}
          />
        </label>
        <button type="submit" disabled={loading}>
          {loading ? 'Loading…' : 'Preview'}
        </button>
      </form>
      {error ? (
        <p
          className="page-energy-allocation-preview__error"
          data-testid="energy-allocation-preview-error"
          role="alert"
        >
          [{error.code}] {error.message}
        </p>
      ) : null}
      {data ? (
        <div className="page-energy-allocation-preview__result">
          <p data-testid="energy-allocation-preview-total">
            Total: {data.totalKwh} kWh
          </p>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Allocated (kWh)</th>
                <th>Ratio</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => (
                <tr key={item.id} data-testid={`energy-allocation-preview-row-${item.id}`}>
                  <td>{item.name}</td>
                  <td>{item.allocatedKwh}</td>
                  <td>{(item.ratio * 100).toFixed(2)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}

function normalizeError(err: unknown): EnergyAllocationPreviewError {
  if (isRecord(err) && typeof err['code'] === 'string' && typeof err['message'] === 'string') {
    return {
      code: err['code'] as EnergyAllocationPreviewErrorCode,
      message: err['message'],
    };
  }
  return {
    code: 'SERVER_ERROR',
    message: err instanceof Error ? err.message : 'unknown error',
  };
}

export default EnergyAllocationPreview;
