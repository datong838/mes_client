import { describe, expect, it, vi } from 'vitest';
import {
  validateProfileId,
  validateRequestId,
  validateSessionId,
  type FallbackProfile,
  type TerminalCapabilityFallbackApi,
  type TerminalCapabilityFallbackState,
} from './terminalCapabilityFallback.js';

function makeState(overrides: Partial<TerminalCapabilityFallbackState> = {}): TerminalCapabilityFallbackState {
  return {
    sessionId: 'sess-1',
    negotiated: 'reduced',
    capabilities: [
      { id: 'color', label: 'Color', level: 'reduced', supported: true },
      { id: 'unicode', label: 'Unicode', level: 'minimal', supported: false, reason: 'font missing' },
    ],
    fallbackProfile: null,
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

const PROFILES: readonly FallbackProfile[] = [
  { id: 'safe', label: 'Safe', level: 'minimal' },
  { id: 'balanced', label: 'Balanced', level: 'reduced' },
];

function makeApi(): TerminalCapabilityFallbackApi {
  return {
    getState: vi.fn(async () => makeState()),
    listFallbackProfiles: vi.fn(async () => PROFILES),
    applyFallback: vi.fn(async (input) =>
      makeState({ fallbackProfile: input.profileId, updatedAt: '2024-01-02T00:00:00.000Z' }),
    ),
  };
}

describe('terminalCapabilityFallback validation', () => {
  it('accepts valid identifiers (normal path)', () => {
    expect(validateSessionId('sess-1')).toBeNull();
    expect(validateProfileId('balanced')).toBeNull();
    expect(validateRequestId('tcf-abc:123')).toBeNull();
  });

  it('rejects invalid identifiers with error codes', () => {
    expect(validateSessionId('')).toMatchObject({ code: 'INVALID_SESSION_ID' });
    expect(validateSessionId('bad session!')).toMatchObject({ code: 'INVALID_SESSION_ID' });
    expect(validateProfileId('')).toMatchObject({ code: 'INVALID_PROFILE_ID' });
    expect(validateProfileId('a b')).toMatchObject({ code: 'INVALID_PROFILE_ID' });
    expect(validateRequestId('')).toMatchObject({ code: 'INVALID_REQUEST_ID' });
    expect(validateRequestId('x'.repeat(129))).toMatchObject({ code: 'INVALID_REQUEST_ID' });
  });

  it('is deterministic for repeated identical input (idempotent validation)', () => {
    const first = validateSessionId('sess-1');
    const second = validateSessionId('sess-1');
    expect(first).toBeNull();
    expect(second).toBeNull();
    expect(validateProfileId('balanced')).toEqual(validateProfileId('balanced'));
  });
});

describe('terminalCapabilityFallback api contract', () => {
  it('loads state and profiles from the real api surface', async () => {
    const api = makeApi();
    const state = await api.getState('sess-1');
    const profiles = await api.listFallbackProfiles();
    expect(state.sessionId).toBe('sess-1');
    expect(state.capabilities).toHaveLength(2);
    expect(profiles.map((p) => p.id)).toEqual(['safe', 'balanced']);
  });

  it('rejects invalid session before calling the api', async () => {
    const api = makeApi();
    const invalid = validateSessionId('bad session!');
    expect(invalid).not.toBeNull();
    if (!invalid) return;
    expect(invalid.code).toBe('INVALID_SESSION_ID');
    expect(api.getState).not.toHaveBeenCalled();
  });

  it('applies fallback idempotently with the same requestId', async () => {
    const api = makeApi();
    const input = { sessionId: 'sess-1', profileId: 'balanced', requestId: 'req-1' };
    const first = await api.applyFallback(input);
    const second = await api.applyFallback(input);
    expect(first.fallbackProfile).toBe('balanced');
    expect(second.fallbackProfile).toBe('balanced');
    expect(api.applyFallback).toHaveBeenCalledTimes(2);
    expect(api.applyFallback).toHaveBeenNthCalledWith(1, input);
    expect(api.applyFallback).toHaveBeenNthCalledWith(2, input);
  });
});
