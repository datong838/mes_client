import { describe, expect, it, vi } from 'vitest';
import {
  ERROR_CODES,
  MATERIAL_SELECTOR_REVIEW_ROUTE,
  createHttpMaterialApiClient,
  validateQuery,
  validateSelection,
  type MaterialApiClient,
  type MaterialItem,
  type MaterialPage,
  type SelectionResult,
} from './materialSelectorReview.js';

function makeItem(id: string): MaterialItem {
  return {
    id,
    code: `M-${id}`,
    name: `物料${id}`,
    spec: '10mm',
    unit: 'pcs',
    supplier: 'SUP-A',
    price: 12.5,
    currency: 'CNY',
    status: 'active',
  };
}

function makePage(items: MaterialItem[]): MaterialPage {
  return { items, total: items.length, page: 1, pageSize: 20 };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('materialSelectorReview route', () => {
  it('exposes the expected route', () => {
    expect(MATERIAL_SELECTOR_REVIEW_ROUTE).toBe('/w/materialSelectorReview');
  });
});

describe('validateQuery', () => {
  it('accepts a valid query with defaults', () => {
    const result = validateQuery({});
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.page).toBe(1);
      expect(result.data.pageSize).toBe(20);
      expect(result.data.status).toBe('all');
    }
  });

  it('rejects invalid page and status', () => {
    const badPage = validateQuery({ page: 0 });
    expect(badPage.ok).toBe(false);
    if (!badPage.ok) expect(badPage.error.code).toBe(ERROR_CODES.INVALID_QUERY);

    const badStatus = validateQuery({ status: 'unknown' });
    expect(badStatus.ok).toBe(false);
    if (!badStatus.ok) expect(badStatus.error.code).toBe(ERROR_CODES.INVALID_QUERY);
  });

  it('rejects non-object input', () => {
    const result = validateQuery(null);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe(ERROR_CODES.INVALID_QUERY);
  });
});

describe('validateSelection', () => {
  it('deduplicates material ids', () => {
    const result = validateSelection({ requestId: 'R1', materialIds: ['a', 'a', 'b'] });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.materialIds).toEqual(['a', 'b']);
  });

  it('rejects empty selection', () => {
    const result = validateSelection({ requestId: 'R1', materialIds: [] });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe(ERROR_CODES.INVALID_SELECTION);
  });

  it('rejects missing requestId', () => {
    const result = validateSelection({ materialIds: ['a'] });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe(ERROR_CODES.INVALID_SELECTION);
  });
});

describe('createHttpMaterialApiClient', () => {
  it('lists materials via real HTTP call', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(makePage([makeItem('1')])));
    const client = createHttpMaterialApiClient('http://localhost:3000/', fetchMock as unknown as typeof fetch);
    const result = await client.listMaterials({ keyword: 'M', status: 'active', page: 1, pageSize: 20 });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.items).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const url = String((fetchMock.mock.calls[0] as unknown[])[0]);
    expect(url.startsWith('http://localhost:3000/api/tnet/materials?')).toBe(true);
  });

  it('returns validation error without calling fetch', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(makePage([])));
    const client = createHttpMaterialApiClient('http://localhost:3000', fetchMock as unknown as typeof fetch);
    const result = await client.listMaterials({ page: -1 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe(ERROR_CODES.INVALID_QUERY);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('maps 409 to duplicate submit error', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ message: 'dup' }, 409));
    const client = createHttpMaterialApiClient('http://localhost:3000', fetchMock as unknown as typeof fetch);
    const result = await client.submitSelection({ requestId: 'R1', materialIds: ['a'] });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe(ERROR_CODES.DUPLICATE_SUBMIT);
  });
});

describe('MaterialApiClient contract', () => {
  it('supports a fake client implementing the interface', async () => {
    const submitted: SelectionResult = { requestId: 'R9', accepted: 2, submittedAt: '2024-01-01T00:00:00Z' };
    const client: MaterialApiClient = {
      async listMaterials() {
        return { ok: true, data: makePage([makeItem('1'), makeItem('2')]) };
      },
      async submitSelection(payload) {
        return { ok: true, data: { ...submitted, requestId: payload.requestId, accepted: payload.materialIds.length } };
      },
    };
    const page = await client.listMaterials({});
    expect(page.ok).toBe(true);
    const res = await client.submitSelection({ requestId: 'R9', materialIds: ['1', '2'] });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data.accepted).toBe(2);
  });
});
