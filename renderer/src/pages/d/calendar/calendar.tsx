import { useCallback, useEffect, useMemo, useState } from 'react';
import type { JSX } from 'react';

export interface CalendarEvent {
  id: string;
  title: string;
  /** ISO date, e.g. 2024-06-01 */
  date: string;
  /** 材质标签，例如 'metal' | 'glass' | 'wood' */
  material: string;
  /** 色质标签，例如 '#c0c0c0' */
  color: string;
  note?: string;
}

export interface CreateEventInput {
  title: string;
  date: string;
  material: string;
  color: string;
  note?: string;
}

export interface ApiClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

export interface CalendarPageProps {
  /** 注入的类型化 HTTP 客户端；未注入时使用全局 fetch 适配器。 */
  api?: ApiClient;
  /** 初始展示月份，格式 YYYY-MM，默认当前月。 */
  initialMonth?: string;
}

export const CalendarErrorCode = {
  INVALID_INPUT: 'INVALID_INPUT',
  INVALID_MONTH: 'INVALID_MONTH',
  DUPLICATE_EVENT: 'DUPLICATE_EVENT',
  NETWORK_ERROR: 'NETWORK_ERROR',
  SERVER_ERROR: 'SERVER_ERROR',
} as const;

export type CalendarErrorCodeType =
  (typeof CalendarErrorCode)[keyof typeof CalendarErrorCode];

export class CalendarError extends Error {
  readonly code: CalendarErrorCodeType;

  constructor(code: CalendarErrorCodeType, message: string) {
    super(message);
    this.name = 'CalendarError';
    this.code = code;
  }
}

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATE_PATTERN = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const COLOR_PATTERN = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function validateCreateInput(input: CreateEventInput): void {
  if (input == null || typeof input !== 'object') {
    throw new CalendarError(CalendarErrorCode.INVALID_INPUT, 'input must be an object');
  }
  if (typeof input.title !== 'string' || input.title.trim().length === 0) {
    throw new CalendarError(CalendarErrorCode.INVALID_INPUT, 'title is required');
  }
  if (typeof input.date !== 'string' || !DATE_PATTERN.test(input.date)) {
    throw new CalendarError(CalendarErrorCode.INVALID_INPUT, 'date must be YYYY-MM-DD');
  }
  if (typeof input.material !== 'string' || input.material.trim().length === 0) {
    throw new CalendarError(CalendarErrorCode.INVALID_INPUT, 'material is required');
  }
  if (typeof input.color !== 'string' || !COLOR_PATTERN.test(input.color)) {
    throw new CalendarError(CalendarErrorCode.INVALID_INPUT, 'color must be a hex color');
  }
  if (input.note !== undefined && typeof input.note !== 'string') {
    throw new CalendarError(CalendarErrorCode.INVALID_INPUT, 'note must be a string');
  }
}

export function createFetchApiClient(baseUrl = ''): ApiClient {
  const join = (path: string): string => {
    if (baseUrl.length === 0) return path;
    const trimmed = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
    return path.startsWith('/') ? `${trimmed}${path}` : `${trimmed}/${path}`;
  };

  const parse = async <T,>(res: Response): Promise<T> => {
    if (!res.ok) {
      throw new CalendarError(
        CalendarErrorCode.SERVER_ERROR,
        `request failed with status ${res.status}`,
      );
    }
    return (await res.json()) as T;
  };

  return {
    async get<T>(path: string): Promise<T> {
      const res = await fetch(join(path), { method: 'GET' });
      return parse<T>(res);
    },
    async post<T>(path: string, body: unknown): Promise<T> {
      const res = await fetch(join(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      return parse<T>(res);
    },
  };
}

export function monthOf(date: Date): string {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  return `${y}-${m < 10 ? `0${m}` : `${m}`}`;
}

export function buildMonthGrid(month: string): string[] {
  if (!MONTH_PATTERN.test(month)) {
    throw new CalendarError(CalendarErrorCode.INVALID_MONTH, 'month must be YYYY-MM');
  }
  const [yearStr, monthStr] = month.split('-');
  const year = Number(yearStr);
  const monthIndex = Number(monthStr) - 1;
  const first = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const leading = first.getDay();
  const cells: string[] = [];
  for (let i = 0; i < leading; i += 1) {
    cells.push('');
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    const mm = monthIndex + 1 < 10 ? `0${monthIndex + 1}` : `${monthIndex + 1}`;
    const dd = d < 10 ? `0${d}` : `${d}`;
    cells.push(`${year}-${mm}-${dd}`);
  }
  while (cells.length % 7 !== 0) {
    cells.push('');
  }
  return cells;
}

export function isDuplicateEvent(
  existing: readonly CalendarEvent[],
  input: CreateEventInput,
): boolean {
  return existing.some(
    (e) =>
      e.date === input.date &&
      e.title.trim() === input.title.trim() &&
      e.material === input.material,
  );
}

interface EventsResponse {
  events: CalendarEvent[];
}

interface CreateResponse {
  event: CalendarEvent;
}

const EVENTS_PATH = '/api/tnet/calendar/events';

function isCalendarError<T>(v: T | CalendarError): v is CalendarError {
  return v instanceof CalendarError;
}

function errorMessage(err: unknown): string {
  if (isCalendarError(err)) return err.message;
  if (err instanceof Error) return err.message;
  return 'unknown error';
}

export function CalendarPage(props: CalendarPageProps): JSX.Element {
  const api = useMemo<ApiClient>(() => props.api ?? createFetchApiClient(), [props.api]);
  const [month, setMonth] = useState<string>(() => props.initialMonth ?? monthOf(new Date()));
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<CreateEventInput>({
    title: '',
    date: '',
    material: 'metal',
    color: '#c0c0c0',
    note: '',
  });

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<EventsResponse>(`${EVENTS_PATH}?month=${month}`);
      setEvents(Array.isArray(res.events) ? res.events : []);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [api, month]);

  useEffect(() => {
    void load();
  }, [load]);

  const grid = useMemo<string[]>(() => {
    try {
      return buildMonthGrid(month);
    } catch {
      return [];
    }
  }, [month]);

  const byDate = useMemo<Map<string, CalendarEvent[]>>(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of events) {
      const list = map.get(ev.date);
      if (list) list.push(ev);
      else map.set(ev.date, [ev]);
    }
    return map;
  }, [events]);

  const submit = useCallback(async (): Promise<void> => {
    setError(null);
    const payload: CreateEventInput = {
      title: form.title,
      date: form.date,
      material: form.material,
      color: form.color,
      ...(form.note !== undefined && form.note.length > 0 ? { note: form.note } : {}),
    };
    try {
      validateCreateInput(payload);
      if (isDuplicateEvent(events, payload)) {
        throw new CalendarError(
          CalendarErrorCode.DUPLICATE_EVENT,
          'duplicate event for the same date/title/material',
        );
      }
      const res = await api.post<CreateResponse>(EVENTS_PATH, payload);
      setEvents((prev) => [...prev, res.event]);
      setForm({ title: '', date: '', material: 'metal', color: '#c0c0c0', note: '' });
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [api, events, form]);

  return (
    <div className="calendar-page" data-testid="calendar-page">
      <header className="calendar-header">
        <h1>材质与色质日历</h1>
        <p style={{ fontSize: 12, color: '#666' }}>
          数据口径：老库无日历/排程概念，事件为**自建新台账**（calendarEvent，不回写老库）；
          同日同标题同材质去重（重复创建报 409）。
        </p>
        <label>
          月份
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            aria-label="month"
          />
        </label>
        <button type="button" onClick={() => void load()} disabled={loading}>
          {loading ? '加载中…' : '刷新'}
        </button>
      </header>

      {error !== null ? (
        <p className="calendar-error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="calendar-grid" role="grid">
        {['日', '一', '二', '三', '四', '五', '六'].map((w) => (
          <div key={w} className="calendar-weekday" role="columnheader">
            {w}
          </div>
        ))}
        {grid.map((cell, idx) => (
          <div
            key={cell.length > 0 ? cell : `empty-${idx}`}
            className="calendar-cell"
            role="gridcell"
            data-date={cell}
          >
            {cell.length > 0 ? <span className="calendar-day">{cell.slice(8)}</span> : null}
            {(byDate.get(cell) ?? []).map((ev) => (
              <div
                key={ev.id}
                className="calendar-event"
                style={{ borderLeft: `4px solid ${ev.color}` }}
                title={`${ev.material} ${ev.color}`}
              >
                {ev.title}
              </div>
            ))}
          </div>
        ))}
      </div>

      <form
        className="calendar-form"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <input
          type="text"
          placeholder="标题"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          aria-label="title"
        />
        <input
          type="date"
          value={form.date}
          onChange={(e) => setForm({ ...form, date: e.target.value })}
          aria-label="date"
        />
        <input
          type="text"
          placeholder="材质"
          value={form.material}
          onChange={(e) => setForm({ ...form, material: e.target.value })}
          aria-label="material"
        />
        <input
          type="color"
          value={form.color}
          onChange={(e) => setForm({ ...form, color: e.target.value })}
          aria-label="color"
        />
        <input
          type="text"
          placeholder="备注"
          value={form.note ?? ''}
          onChange={(e) => setForm({ ...form, note: e.target.value })}
          aria-label="note"
        />
        <button type="submit">新增</button>
      </form>
    </div>
  );
}

export default CalendarPage;
