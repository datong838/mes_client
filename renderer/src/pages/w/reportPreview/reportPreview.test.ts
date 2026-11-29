import { describe, expect, it, vi } from 'vitest';
import {
  fetchReportPreview,
  normalizePayload,
  ReportPreviewRequestError,
  validateQuery,
  type ReportPreviewApiClient,
} from './reportPreview.js';

function makeClient(payload: unknown): ReportPreviewApiClient {
  return {
    get: vi.fn(async () => payload),
  } as unknown as ReportPreviewApiClient;
}

const validPayload = {
  reportId: 'rpt-1',
  title: 'Daily Report',
  generatedAt: '2024-01-01T00:00:00Z',
  rows: [
    { id: 'a', name: 'Alpha', value: 12, unit: 'pcs', updatedAt: '2024-01-01T00:00:00Z' },
  ],
};

describe('validateQuery', () => {
  it('accepts a valid query', () => {
    expect(validateQuery({ reportId: 'rpt-1' })).toBeNull();
    expect(
      validateQuery({ reportId: 'rpt-1', from: '2024-01-01', to: '2024-01-02' }),
    ).toBeNull();
  });

  it('rejects an empty reportId', () => {
    const err = validateQuery({ reportId: '   ' });
    expect(err?.code).toBe('INVALID_REPORT_ID');
  });

  it('rejects an inverted date range', () => {
    const err = validateQuery({ reportId: 'rpt-1', from: '2024-02-01', to: '2024-01-01' });
    expect(err?.code).toBe('INVALID_RANGE');
  });
});

describe('normalizePayload', () => {
  it('normalizes a well-formed payload', () => {
    const out = normalizePayload(validPayload);
    expect(out.reportId).toBe('rpt-1');
    expect(out.rows).toHaveLength(1);
    expect(out.rows[0]?.value).toBe(12);
  });

  it('fills defaults for missing fields', () => {
    const out = normalizePayload({ rows: [{ name: 'X' }] });
    expect(out.title).toBe('Report Preview');
    expect(out.rows[0]?.id).toBe('row-0');
    expect(out.rows[0]?.value).toBe(0);
  });

  it('throws on non-object payload', () => {
    expect(() => normalizePayload(null)).toThrow(/malformed/);
  });
});

describe('fetchReportPreview', () => {
  it('fetches and normalizes from the real client', async () => {
    const client = makeClient(validPayload);
    const result = await fetchReportPreview(client, { reportId: 'rpt-1' });
    expect(result.title).toBe('Daily Report');
    expect(client.get).toHaveBeenCalledWith('/api/tnet/page/reportPreview', {
      reportId: 'rpt-1',
      from: undefined,
      to: undefined,
    });
  });

  it('rejects invalid input before calling the API', async () => {
    const client = makeClient(validPayload);
    await expect(fetchReportPreview(client, { reportId: '' })).rejects.toBeInstanceOf(
      ReportPreviewRequestError,
    );
    expect(client.get).not.toHaveBeenCalled();
  });

  it('is idempotent for repeated identical submissions', async () => {
    const client = makeClient(validPayload);
    const first = await fetchReportPreview(client, { reportId: 'rpt-1' });
    const second = await fetchReportPreview(client, { reportId: 'rpt-1' });
    expect(second).toEqual(first);
    expect(client.get).toHaveBeenCalledTimes(2);
  });
});
