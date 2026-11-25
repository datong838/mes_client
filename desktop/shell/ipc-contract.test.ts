import { describe, expect, it } from 'vitest';

import {
  PingService,
  SHELL_VERSION,
  ShellError,
  parseOpenExternalRequest,
  parseWindowControlRequest,
} from './ipc-contract.js';

function errorCodeOf(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    if (error instanceof ShellError) {
      return error.code;
    }
    throw error;
  }
  throw new Error('期望抛出 ShellError，但没有任何异常');
}

describe('parseOpenExternalRequest', () => {
  it('正常路径：接受 http/https/mailto 并去掉首尾空白', () => {
    expect(parseOpenExternalRequest({ url: '  https://mes.example.com/work-order/42  ' })).toEqual({
      url: 'https://mes.example.com/work-order/42',
    });
    expect(parseOpenExternalRequest({ url: 'http://mes.example.com' })).toEqual({
      url: 'http://mes.example.com',
    });
    expect(parseOpenExternalRequest({ url: 'mailto:ops@example.com' })).toEqual({
      url: 'mailto:ops@example.com',
    });
  });

  it('参数非法：非对象 / 空串 / 缺主机 / 非白名单协议都返回明确错误码', () => {
    expect(errorCodeOf(() => parseOpenExternalRequest(undefined))).toBe('E_INVALID_ARGUMENT');
    expect(errorCodeOf(() => parseOpenExternalRequest({ url: 42 }))).toBe('E_INVALID_ARGUMENT');
    expect(errorCodeOf(() => parseOpenExternalRequest({ url: '   ' }))).toBe('E_INVALID_ARGUMENT');
    expect(errorCodeOf(() => parseOpenExternalRequest({ url: 'https://' }))).toBe('E_INVALID_ARGUMENT');
    expect(errorCodeOf(() => parseOpenExternalRequest({ url: 'file:///etc/passwd' }))).toBe(
      'E_UNSUPPORTED_SCHEME',
    );
    expect(errorCodeOf(() => parseOpenExternalRequest({ url: 'javascript:alert(1)' }))).toBe(
      'E_UNSUPPORTED_SCHEME',
    );
  });

  it('重复提交：同一入参多次解析结果完全一致（幂等）', () => {
    const payload = { url: 'https://mes.example.com/dashboard' };
    const first = parseOpenExternalRequest(payload);
    const second = parseOpenExternalRequest(payload);
    const third = parseOpenExternalRequest(payload);
    expect(second).toEqual(first);
    expect(third).toEqual(first);
  });
});

describe('PingService', () => {
  it('正常路径：返回 shell 版本与 pong 标记', () => {
    const service = new PingService(() => 1_700_000_000_000);
    const result = service.handle({ requestId: 'req-normal' });
    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error('ping 应当成功');
    }
    expect(result.data).toMatchObject({
      requestId: 'req-normal',
      pong: true,
      shell: 'desktop',
      version: SHELL_VERSION,
    });
    expect(result.data.timestamp).toBe(1_700_000_000_000);
  });

  it('参数非法：requestId 非字符串返回 E_INVALID_ARGUMENT', () => {
    const service = new PingService(() => 1);
    const result = service.handle({ requestId: 123 });
    expect(result).toEqual({
      ok: false,
      code: 'E_INVALID_ARGUMENT',
      message: expect.any(String),
    });
  });

  it('重复提交：相同 requestId 返回首次结果（幂等）', () => {
    const service = new PingService(() => 1_700_000_000_123);
    const first = service.handle({ requestId: 'dup-1' });
    const second = service.handle({ requestId: 'dup-1' });
    expect(first.ok).toBe(true);
    if (!first.ok) {
      throw new Error('首次 ping 应当成功');
    }
    expect(second).toEqual(first);

    const other = service.handle({ requestId: 'dup-2' });
    if (!other.ok) {
      throw new Error('其它 requestId 的 ping 应当成功');
    }
    expect(other.data.requestId).toBe('dup-2');
    expect(other.data).not.toEqual(first.data);
  });
});

describe('parseWindowControlRequest', () => {
  it('正常路径：动作大小写与空白归一', () => {
    expect(parseWindowControlRequest({ action: 'MAXIMIZE' })).toEqual({ action: 'maximize' });
    expect(parseWindowControlRequest({ action: ' close ' })).toEqual({ action: 'close' });
    expect(parseWindowControlRequest({ action: 'minimize' })).toEqual({ action: 'minimize' });
  });

  it('参数非法：未知动作 / 非字符串 / 非对象', () => {
    expect(errorCodeOf(() => parseWindowControlRequest({ action: 'explode' }))).toBe('E_INVALID_ARGUMENT');
    expect(errorCodeOf(() => parseWindowControlRequest({ action: 1 }))).toBe('E_INVALID_ARGUMENT');
    expect(errorCodeOf(() => parseWindowControlRequest(null))).toBe('E_INVALID_ARGUMENT');
  });

  it('重复提交：同参数多次解析结果一致（幂等）', () => {
    const payload = { action: 'unmaximize' };
    expect(parseWindowControlRequest(payload)).toEqual(parseWindowControlRequest(payload));
  });
});
