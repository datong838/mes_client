import React, { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * U.page.terminalCapabilityFallback (module TNET, domain page)
 *
 * Terminal capability fallback page: shows the negotiated terminal
 * capabilities for a session and lets the operator pick a fallback profile
 * when the primary capability set cannot be honoured.
 *
 * Data is loaded from the real API through the typed HTTP client exposed by
 * the shell (T-D2-api-client / T-U1-shell). No mocking happens here.
 */

export type TerminalCapabilityLevel = 'full' | 'reduced' | 'minimal';

export interface TerminalCapability {
  readonly id: string;
  readonly label: string;
  readonly level: TerminalCapabilityLevel;
  readonly supported: boolean;
  readonly reason?: string;
}

export interface TerminalCapabilityFallbackState {
  readonly sessionId: string;
  readonly negotiated: TerminalCapabilityLevel;
  readonly capabilities: readonly TerminalCapability[];
  readonly fallbackProfile: string | null;
  readonly updatedAt: string;
}

export interface FallbackProfile {
  readonly id: string;
  readonly label: string;
  readonly level: TerminalCapabilityLevel;
}

export interface TerminalCapabilityFallbackApi {
  getState(sessionId: string): Promise<TerminalCapabilityFallbackState>;
  listFallbackProfiles(): Promise<readonly FallbackProfile[]>;
  applyFallback(input: {
    sessionId: string;
    profileId: string;
    requestId: string;
  }): Promise<TerminalCapabilityFallbackState>;
}

export type PageErrorCode =
  | 'INVALID_SESSION_ID'
  | 'INVALID_PROFILE_ID'
  | 'INVALID_REQUEST_ID'
  | 'LOAD_FAILED'
  | 'APPLY_FAILED';

export interface PageError {
  readonly code: PageErrorCode;
  readonly message: string;
}

export interface TerminalCapabilityFallbackProps {
  readonly api: TerminalCapabilityFallbackApi;
  readonly sessionId: string;
  /** Optional idempotency key factory, defaults to a time+random based key. */
  readonly createRequestId?: () => string;
}

const SESSION_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const PROFILE_ID_PATTERN = /^[A-Za-z0-9_.-]{1,64}$/;
const REQUEST_ID_PATTERN = /^[A-Za-z0-9_.:-]{1,128}$/;

export function validateSessionId(sessionId: unknown): PageError | null {
  if (typeof sessionId !== 'string' || !SESSION_ID_PATTERN.test(sessionId)) {
    return {
      code: 'INVALID_SESSION_ID',
      message: 'sessionId must be 1-64 chars of [A-Za-z0-9_-]',
    };
  }
  return null;
}

export function validateProfileId(profileId: unknown): PageError | null {
  if (typeof profileId !== 'string' || !PROFILE_ID_PATTERN.test(profileId)) {
    return {
      code: 'INVALID_PROFILE_ID',
      message: 'profileId must be 1-64 chars of [A-Za-z0-9_.-]',
    };
  }
  return null;
}

export function validateRequestId(requestId: unknown): PageError | null {
  if (typeof requestId !== 'string' || !REQUEST_ID_PATTERN.test(requestId)) {
    return {
      code: 'INVALID_REQUEST_ID',
      message: 'requestId must be 1-128 chars of [A-Za-z0-9_.:-]',
    };
  }
  return null;
}

function defaultCreateRequestId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `tcf-${Date.now().toString(36)}-${rand}`;
}

function toMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  return 'unknown error';
}

const LEVEL_LABEL: Record<TerminalCapabilityLevel, string> = {
  full: 'Full',
  reduced: 'Reduced',
  minimal: 'Minimal',
};

export function TerminalCapabilityFallback(
  props: TerminalCapabilityFallbackProps,
): React.ReactElement {
  const { api, sessionId } = props;
  const createRequestId = props.createRequestId ?? defaultCreateRequestId;

  const [state, setState] = useState<TerminalCapabilityFallbackState | null>(null);
  const [profiles, setProfiles] = useState<readonly FallbackProfile[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [applying, setApplying] = useState<boolean>(false);
  const [error, setError] = useState<PageError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const sessionError = useMemo(() => validateSessionId(sessionId), [sessionId]);

  const load = useCallback(async (): Promise<void> => {
    const invalid = validateSessionId(sessionId);
    if (invalid) {
      setError(invalid);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [nextState, nextProfiles] = await Promise.all([
        api.getState(sessionId),
        api.listFallbackProfiles(),
      ]);
      setState(nextState);
      setProfiles(nextProfiles);
      setSelectedProfileId((prev) => {
        if (prev && nextProfiles.some((p) => p.id === prev)) return prev;
        if (nextState.fallbackProfile) return nextState.fallbackProfile;
        return nextProfiles.length > 0 ? nextProfiles[0].id : '';
      });
    } catch (err) {
      setError({ code: 'LOAD_FAILED', message: toMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [api, sessionId]);

  useEffect(() => {
    void load();
  }, [load]);

  const onApply = useCallback(async (): Promise<void> => {
    const sessionInvalid = validateSessionId(sessionId);
    if (sessionInvalid) {
      setError(sessionInvalid);
      return;
    }
    const profileInvalid = validateProfileId(selectedProfileId);
    if (profileInvalid) {
      setError(profileInvalid);
      return;
    }
    const requestId = createRequestId();
    const requestInvalid = validateRequestId(requestId);
    if (requestInvalid) {
      setError(requestInvalid);
      return;
    }
    setApplying(true);
    setError(null);
    setNotice(null);
    try {
      const nextState = await api.applyFallback({
        sessionId,
        profileId: selectedProfileId,
        requestId,
      });
      setState(nextState);
      setNotice(`Fallback profile "${selectedProfileId}" applied.`);
    } catch (err) {
      setError({ code: 'APPLY_FAILED', message: toMessage(err) });
    } finally {
      setApplying(false);
    }
  }, [api, createRequestId, selectedProfileId, sessionId]);

  if (sessionError) {
    return (
      <section data-testid="tcf-page" data-state="invalid">
        <h1>Terminal Capability Fallback</h1>
        <p role="alert" data-testid="tcf-error">
          {sessionError.code}: {sessionError.message}
        </p>
      </section>
    );
  }

  return (
    <section data-testid="tcf-page" data-state={loading ? 'loading' : 'ready'}>
      <header>
        <h1>Terminal Capability Fallback</h1>
        <p data-testid="tcf-session">Session: {sessionId}</p>
        {state ? (
          <p data-testid="tcf-negotiated">
            Negotiated level: {LEVEL_LABEL[state.negotiated]}
          </p>
        ) : null}
      </header>

      {loading ? <p data-testid="tcf-loading">Loading capabilities…</p> : null}

      {error ? (
        <p role="alert" data-testid="tcf-error">
          {error.code}: {error.message}
        </p>
      ) : null}

      {notice ? <p data-testid="tcf-notice">{notice}</p> : null}

      {state ? (
        <table data-testid="tcf-capabilities">
          <thead>
            <tr>
              <th>Capability</th>
              <th>Level</th>
              <th>Supported</th>
              <th>Reason</th>
            </tr>
          </thead>
          <tbody>
            {state.capabilities.map((cap) => (
              <tr key={cap.id} data-testid={`tcf-cap-${cap.id}`}>
                <td>{cap.label}</td>
                <td>{LEVEL_LABEL[cap.level]}</td>
                <td>{cap.supported ? 'yes' : 'no'}</td>
                <td>{cap.reason ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}

      <div data-testid="tcf-fallback-controls">
        <label htmlFor="tcf-profile-select">Fallback profile</label>
        <select
          id="tcf-profile-select"
          data-testid="tcf-profile-select"
          value={selectedProfileId}
          onChange={(e) => setSelectedProfileId(e.target.value)}
          disabled={applying || profiles.length === 0}
        >
          {profiles.length === 0 ? <option value="">No profiles</option> : null}
          {profiles.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label} ({LEVEL_LABEL[p.level]})
            </option>
          ))}
        </select>
        <button
          type="button"
          data-testid="tcf-apply"
          onClick={() => void onApply()}
          disabled={applying || selectedProfileId === ''}
        >
          {applying ? 'Applying…' : 'Apply fallback'}
        </button>
        <button
          type="button"
          data-testid="tcf-refresh"
          onClick={() => void load()}
          disabled={loading || applying}
        >
          Refresh
        </button>
      </div>
    </section>
  );
}

export default TerminalCapabilityFallback;
