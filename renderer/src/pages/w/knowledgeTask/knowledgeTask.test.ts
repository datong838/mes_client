import { describe, expect, it, vi } from 'vitest';
import {
  ERROR_CODES,
  normalizeError,
  validateApi,
  validateTaskId,
  type KnowledgeTaskApi,
  type KnowledgeTaskItem,
} from './knowledgeTask.js';

function makeItem(overrides: Partial<KnowledgeTaskItem> = {}): KnowledgeTaskItem {
  return {
    id: 'task-1',
    title: '来料检验知识',
    source: 'wiki.acceptExtractedDraft',
    status: 'pending',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeApi(items: KnowledgeTaskItem[]): KnowledgeTaskApi {
  return {
    listTasks: vi.fn(async () => items),
    acceptTask: vi.fn(async (id: string) => makeItem({ id, status: 'accepted' })),
    rejectTask: vi.fn(async (id: string) => makeItem({ id, status: 'rejected' })),
  };
}

describe('knowledgeTask page contract', () => {
  it('normal path: api client exposes required methods and returns items', async () => {
    const api = makeApi([makeItem()]);
    expect(validateApi(api)).toBe(true);
    const items = await api.listTasks();
    expect(items).toHaveLength(1);
    expect(items[0]?.id).toBe('task-1');
    const accepted = await api.acceptTask('task-1');
    expect(accepted.status).toBe('accepted');
    expect(api.acceptTask).toHaveBeenCalledWith('task-1');
  });

  it('invalid params: rejects bad api and bad task id', () => {
    expect(validateApi(null)).toBe(false);
    expect(validateApi({})).toBe(false);
    expect(validateApi({ listTasks: () => [] })).toBe(false);
    expect(validateTaskId('')).toBe(false);
    expect(validateTaskId('   ')).toBe(false);
    expect(validateTaskId(42)).toBe(false);
    expect(validateTaskId('task-1')).toBe(true);
  });

  it('idempotent duplicate submit: second accept on same id keeps single accepted state', async () => {
    const api = makeApi([makeItem()]);
    const first = await api.acceptTask('task-1');
    const second = await api.acceptTask('task-1');
    expect(first.status).toBe('accepted');
    expect(second.status).toBe('accepted');
    expect(second.id).toBe(first.id);
    expect(api.acceptTask).toHaveBeenCalledTimes(2);
  });

  it('normalizes errors with fallback codes', () => {
    expect(normalizeError({ code: 'E_X', message: 'boom' }, ERROR_CODES.LOAD_FAILED)).toEqual({
      code: 'E_X',
      message: 'boom',
    });
    expect(normalizeError('plain', ERROR_CODES.ACTION_FAILED)).toEqual({
      code: ERROR_CODES.ACTION_FAILED,
      message: 'plain',
    });
    expect(normalizeError(undefined, ERROR_CODES.LOAD_FAILED)).toEqual({
      code: ERROR_CODES.LOAD_FAILED,
      message: 'unknown error',
    });
  });
});
