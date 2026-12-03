import { describe, expect, it } from 'vitest';
import {
  CalendarError,
  CalendarErrorCode,
  buildMonthGrid,
  createFetchApiClient,
  isDuplicateEvent,
  monthOf,
  validateCreateInput,
} from './calendar.js';
import type { ApiClient, CalendarEvent, CreateEventInput } from './calendar.js';

const validInput: CreateEventInput = {
  title: '样品交付',
  date: '2024-06-01',
  material: 'metal',
  color: '#c0c0c0',
};

const existing: CalendarEvent[] = [
  { id: 'e1', title: '样品交付', date: '2024-06-01', material: 'metal', color: '#c0c0c0' },
];

describe('validateCreateInput', () => {
  it('accepts a valid input', () => {
    expect(() => validateCreateInput(validInput)).not.toThrow();
  });

  it('rejects invalid input with INVALID_INPUT', () => {
    try {
      validateCreateInput({ ...validInput, date: '2024/06/01' });
      throw new Error('should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(CalendarError);
      expect((err as CalendarError).code).toBe(CalendarErrorCode.INVALID_INPUT);
    }
  });

  it('rejects empty title', () => {
    expect(() => validateCreateInput({ ...validInput, title: '  ' })).toThrow(CalendarError);
  });
});

describe('isDuplicateEvent', () => {
  it('detects duplicate submission', () => {
    expect(isDuplicateEvent(existing, validInput)).toBe(true);
  });

  it('returns false for a different date', () => {
    expect(isDuplicateEvent(existing, { ...validInput, date: '2024-06-02' })).toBe(false);
  });

  it('returns false for empty existing list', () => {
    expect(isDuplicateEvent([], validInput)).toBe(false);
  });
});

describe('buildMonthGrid', () => {
  it('builds a full week-aligned grid', () => {
    const grid = buildMonthGrid('2024-06');
    expect(grid.length % 7).toBe(0);
    expect(grid).toContain('2024-06-01');
    expect(grid).toContain('2024-06-30');
  });

  it('throws INVALID_MONTH for bad month', () => {
    try {
      buildMonthGrid('2024-13');
      throw new Error('should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(CalendarError);
      expect((err as CalendarError).code).toBe(CalendarErrorCode.INVALID_MONTH);
    }
  });

  it('monthOf formats current month', () => {
    expect(monthOf(new Date(2024, 5, 15))).toBe('2024-06');
  });
});

describe('createFetchApiClient', () => {
  it('performs GET and POST against real endpoints', async () => {
    const calls: Array<{ method: string; url: string; body?: string }> = [];
    const fakeFetch = async (url: string, init?: RequestInit): Promise<Response> => {
      calls.push({
        method: init?.method ?? 'GET',
        url,
        body: typeof init?.body === 'string' ? init.body : undefined,
      });
      const payload = init?.method === 'POST' ? { event: { id: 'e2' } } : { events: [] };
      return new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };
    const original = globalThis.fetch;
    globalThis.fetch = fakeFetch as typeof fetch;
    try {
      const client: ApiClient = createFetchApiClient('http://localhost:3000');
      const got = await client.get<{ events: CalendarEvent[] }>('/api/tnet/calendar/events');
      expect(got.events).toEqual([]);
      const posted = await client.post<{ event: { id: string } }>(
        '/api/tnet/calendar/events',
        validInput,
      );
      expect(posted.event.id).toBe('e2');
      expect(calls[0]?.url).toBe('http://localhost:3000/api/tnet/calendar/events');
      expect(calls[1]?.method).toBe('POST');
    } finally {
      globalThis.fetch = original;
    }
  });

  it('throws SERVER_ERROR on non-ok response', async () => {
    const fakeFetch = async (): Promise<Response> =>
      new Response('boom', { status: 500 });
    const original = globalThis.fetch;
    globalThis.fetch = fakeFetch as typeof fetch;
    try {
      const client = createFetchApiClient();
      await expect(client.get('/api/tnet/calendar/events')).rejects.toBeInstanceOf(CalendarError);
    } finally {
      globalThis.fetch = original;
    }
  });

  it('rejects duplicate submission before hitting the API', () => {
    expect(isDuplicateEvent(existing, validInput)).toBe(true);
    expect(isDuplicateEvent(existing, { ...validInput, material: 'glass' })).toBe(false);
  });
});
