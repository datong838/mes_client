import { describe, expect, it, vi } from 'vitest';
import {
  ERROR_CODES,
  validateScope,
  validateToggleInput,
  type QualityScopeApi,
  type QualityScopeItem,
} from './qualityScope.js';

function makeItem(overrides: Partial<QualityScopeItem> = {}): QualityScopeItem {
  return {
    id: 'q-1',
    code: 'QS-001',
    name: '免检物料A',
    scope: 'exempt',
    enabled: true,
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeApi(items: QualityScopeItem[]): QualityScopeApi {
  return {
    list: vi.fn(async () => items),
    toggle: vi.fn(async ({ id, enabled }) => {
      const found = items.find((it) => it.id === id);
      if (!found) {
        throw new Error(ERROR_CODES.INVALID_ID);
      }
      return { ...found, enabled };
    }),
  };
}

describe('qualityScope validation', () => {
  it('accepts valid scope values', () => {
    expect(validateScope('exempt')).toBe('exempt');
    expect(validateScope('piece')).toBe('piece');
  });

  it('rejects invalid scope values', () => {
    expect(() => validateScope('other')).toThrow(ERROR_CODES.INVALID_SCOPE);
    expect(() => validateScope(undefined)).toThrow(ERROR_CODES.INVALID_SCOPE);
  });

  it('validates toggle input and rejects bad payloads', () => {
    expect(validateToggleInput({ id: ' q-1 ', enabled: false })).toEqual({
      id: 'q-1',
      enabled: false,
    });
    expect(() => validateToggleInput({ id: '', enabled: true })).toThrow(
      ERROR_CODES.INVALID_ID,
    );
    expect(() => validateToggleInput({ id: 'q-1', enabled: 'yes' })).toThrow(
      ERROR_CODES.INVALID_ENABLED,
    );
  });
});

describe('qualityScope api contract', () => {
  it('lists items for a scope (normal path)', async () => {
    const items = [makeItem(), makeItem({ id: 'q-2', scope: 'piece' })];
    const api = makeApi(items);
    const result = await api.list({ scope: 'exempt' });
    expect(result).toHaveLength(2);
    expect(api.list).toHaveBeenCalledWith({ scope: 'exempt' });
  });

  it('rejects invalid scope before calling api', async () => {
    const api = makeApi([makeItem()]);
    expect(() => validateScope('bad')).toThrow(ERROR_CODES.INVALID_SCOPE);
    expect(api.list).not.toHaveBeenCalled();
  });

  it('is idempotent for repeated toggle submissions', async () => {
    const items = [makeItem({ enabled: true })];
    const api = makeApi(items);
    const first = await api.toggle({ id: 'q-1', enabled: false });
    const second = await api.toggle({ id: 'q-1', enabled: false });
    expect(first.enabled).toBe(false);
    expect(second.enabled).toBe(false);
    expect(api.toggle).toHaveBeenCalledTimes(2);
  });
});
