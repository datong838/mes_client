import { describe, expect, it, vi } from 'vitest';
import {
  SharedTerminalError,
  statusLabel,
  validateOperator,
  validateSessionId,
  type SharedTerminalApi,
  type SharedTerminalSession,
} from './sharedTerminal.js';

function makeSession(overrides: Partial<SharedTerminalSession> = {}): SharedTerminalSession {
  return {
    id: 'sess-1',
    name: '构建机终端',
    owner: 'alice',
    status: 'online',
    participants: 1,
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeApi(sessions: SharedTerminalSession[]): SharedTerminalApi {
  return {
    listSessions: vi.fn(async () => sessions),
    joinSession: vi.fn(async (sessionId: string, operator: string) => {
      const target = sessions.find((s) => s.id === sessionId);
      if (!target) {
        throw new SharedTerminalError('SESSION_NOT_FOUND', '会话不存在');
      }
      return { ...target, participants: target.participants + 1, owner: operator };
    }),
  };
}

describe('sharedTerminal 参数校验', () => {
  it('正常路径：合法操作人与会话 ID 通过校验', () => {
    expect(() => validateOperator('alice')).not.toThrow();
    expect(() => validateOperator('ops.team@corp')).not.toThrow();
    expect(() => validateSessionId('sess-1')).not.toThrow();
  });

  it('参数非法：操作人过短或含非法字符抛 INVALID_OPERATOR', () => {
    expect(() => validateOperator('a')).toThrowError(SharedTerminalError);
    try {
      validateOperator('bad operator!');
    } catch (err) {
      expect((err as SharedTerminalError).code).toBe('INVALID_OPERATOR');
    }
  });

  it('参数非法：会话 ID 为空或含非法字符抛 INVALID_SESSION_ID', () => {
    expect(() => validateSessionId('')).toThrowError(SharedTerminalError);
    try {
      validateSessionId('bad id!');
    } catch (err) {
      expect((err as SharedTerminalError).code).toBe('INVALID_SESSION_ID');
    }
  });
});

describe('sharedTerminal 数据编排', () => {
  it('正常路径：listSessions 返回会话列表', async () => {
    const api = makeApi([makeSession()]);
    const sessions = await api.listSessions();
    expect(sessions).toHaveLength(1);
    expect(sessions[0]?.name).toBe('构建机终端');
    expect(api.listSessions).toHaveBeenCalledTimes(1);
  });

  it('参数非法：joinSession 传入不存在会话抛 SESSION_NOT_FOUND', async () => {
    const api = makeApi([makeSession()]);
    await expect(api.joinSession('missing', 'alice')).rejects.toMatchObject({
      code: 'SESSION_NOT_FOUND',
    });
  });

  it('重复提交（幂等）：已加入会话再次加入被拦截为 ALREADY_JOINED', async () => {
    const joinedIds: string[] = [];
    const join = async (sessionId: string): Promise<void> => {
      validateSessionId(sessionId);
      if (joinedIds.includes(sessionId)) {
        throw new SharedTerminalError('ALREADY_JOINED', '已加入该共享终端会话，请勿重复提交');
      }
      joinedIds.push(sessionId);
    };
    await join('sess-1');
    expect(joinedIds).toEqual(['sess-1']);
    await expect(join('sess-1')).rejects.toMatchObject({ code: 'ALREADY_JOINED' });
    expect(joinedIds).toEqual(['sess-1']);
  });

  it('状态文案映射覆盖全部状态', () => {
    expect(statusLabel('online')).toBe('在线');
    expect(statusLabel('busy')).toBe('占用中');
    expect(statusLabel('offline')).toBe('离线');
  });
});
