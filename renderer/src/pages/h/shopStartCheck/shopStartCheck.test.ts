import { describe, it, expect, vi } from 'vitest';
import {
  SHOP_START_CHECK_API,
  StartCheckError,
  parseStartCheck,
  type ApiClient,
} from './shopStartCheck.js';

/** 服务端 page/shopStartCheck 的真实返回 */
const serverPayload = {
  items: [
    { id: 'EQ', name: '设备可用', status: 'pass', detail: '97/100 台未停用' },
    { id: 'MOLD', name: '模具在册', status: 'pass', detail: '6212 个模具' },
    { id: 'MAT', name: '物料无停用', status: 'pass', detail: '0 个停用物料' },
  ],
  total: 3,
  ready: true,
  note: '三个检查项全部来自真实表计数：pubsbxx / mjsyjl / clxx',
};

describe('parseStartCheck', () => {
  it('正常路径：三项都 pass 时 ready=true', () => {
    const r = parseStartCheck(serverPayload);
    expect(r.items).toHaveLength(3);
    expect(r.items[0]?.detail).toBe('97/100 台未停用');
    expect(r.ready).toBe(true);
    expect(r.note).toContain('pubsbxx');
  });

  it('warn / fail 也能解析（结论由页面据此给）', () => {
    const r = parseStartCheck({
      items: [
        { id: 'EQ', name: '设备可用', status: 'pass', detail: '97/100' },
        { id: 'MAT', name: '物料无停用', status: 'warn', detail: '2 个停用物料' },
      ],
      ready: false,
    });
    expect(r.items[1]?.status).toBe('warn');
    expect(r.ready).toBe(false);
  });

  it('参数非法：缺 items 抛 E_SCHEMA', () => {
    try {
      parseStartCheck({ ready: true });
      throw new Error('should not reach');
    } catch (e) {
      expect(e).toBeInstanceOf(StartCheckError);
      expect((e as StartCheckError).code).toBe('E_SCHEMA');
    }
  });

  it('参数非法：status 不在 pass/warn/fail 内抛 E_SCHEMA', () => {
    expect(() =>
      parseStartCheck({ items: [{ id: 'X', name: 'X', status: 'ok', detail: '' }] }),
    ).toThrowError(StartCheckError);
  });
});

describe('取数契约', () => {
  it('请求真路径（GET，无参数）', async () => {
    const get = vi.fn().mockResolvedValue(serverPayload);
    const client = { get } as unknown as ApiClient;
    const r = parseStartCheck(await client.get(SHOP_START_CHECK_API));
    expect(r.items).toHaveLength(3);
    expect(get).toHaveBeenCalledWith(SHOP_START_CHECK_API);
  });

  it('不再有提交动作：服务端只有 GET，原「勾选并提交」已移除', async () => {
    const mod = await import('./shopStartCheck.js');
    expect('submitShopStartCheck' in mod).toBe(false);
    expect('DEFAULT_CHECK_ITEMS' in mod).toBe(false);
  });
});
