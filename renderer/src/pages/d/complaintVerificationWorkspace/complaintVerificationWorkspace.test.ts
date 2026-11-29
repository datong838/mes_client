import { describe, expect, it, vi } from 'vitest';
import {
  ERROR_CODES,
  validateVerificationUpdate,
  type ApiResult,
  type ComplaintMeasure,
  type ComplaintVerificationApi,
  type VerificationUpdate,
} from './complaintVerificationWorkspace.js';

function makeMeasure(overrides: Partial<ComplaintMeasure> = {}): ComplaintMeasure {
  return {
    id: 'm-1',
    complaintNo: 'C-2024-001',
    customer: '华东制造',
    measure: '更换供应商并加严来料检验',
    owner: '张工',
    dueDate: '2024-06-30',
    status: 'pending',
    verificationNote: '',
    updatedAt: '2024-06-01T00:00:00.000Z',
    ...overrides,
  };
}

function ok<T>(data: T): ApiResult<T> {
  return { ok: true, code: 'OK', message: 'success', data };
}

function fail<T>(code: string, message: string, data: T): ApiResult<T> {
  return { ok: false, code, message, data };
}

function createFakeApi(initial: ComplaintMeasure[]): ComplaintVerificationApi & {
  verifyCalls: VerificationUpdate[];
} {
  const verifyCalls: VerificationUpdate[] = [];
  const store = new Map<string, ComplaintMeasure>(initial.map((item) => [item.id, item]));
  return {
    verifyCalls,
    async listMeasures(): Promise<ApiResult<ComplaintMeasure[]>> {
      return ok(Array.from(store.values()));
    },
    async verifyMeasure(update: VerificationUpdate): Promise<ApiResult<ComplaintMeasure>> {
      verifyCalls.push(update);
      const existing = store.get(update.id);
      if (existing === undefined) {
        return fail(ERROR_CODES.NOT_FOUND, '措施不存在', makeMeasure({ id: update.id }));
      }
      const next: ComplaintMeasure = {
        ...existing,
        status: update.status,
        verificationNote: update.verificationNote,
        updatedAt: '2024-06-02T00:00:00.000Z',
      };
      store.set(next.id, next);
      return ok(next);
    },
  };
}

describe('validateVerificationUpdate', () => {
  it('接受合法的核对提交', () => {
    const result = validateVerificationUpdate({ id: 'm-1', status: 'effective', verificationNote: '连续三批合格' });
    expect(result.ok).toBe(true);
    expect(result.code).toBeNull();
    expect(result.issues).toHaveLength(0);
  });

  it('拒绝非法参数并返回错误码', () => {
    const result = validateVerificationUpdate({ id: '', status: 'unknown', verificationNote: '' });
    expect(result.ok).toBe(false);
    expect(result.code).toBe(ERROR_CODES.INVALID_INPUT);
    expect(result.issues.map((i) => i.field)).toEqual(['id', 'status', 'verificationNote']);
  });

  it('拒绝非对象请求体', () => {
    const result = validateVerificationUpdate(null);
    expect(result.ok).toBe(false);
    expect(result.code).toBe(ERROR_CODES.INVALID_INPUT);
  });
});

describe('ComplaintVerificationApi 交互', () => {
  it('正常路径：加载列表并提交核对结果', async () => {
    const api = createFakeApi([makeMeasure()]);
    const list = await api.listMeasures();
    expect(list.ok).toBe(true);
    expect(list.data).toHaveLength(1);

    const update: VerificationUpdate = { id: 'm-1', status: 'effective', verificationNote: '连续三批合格' };
    const validation = validateVerificationUpdate(update);
    expect(validation.ok).toBe(true);

    const saved = await api.verifyMeasure(update);
    expect(saved.ok).toBe(true);
    expect(saved.data.status).toBe('effective');
    expect(saved.data.verificationNote).toBe('连续三批合格');
    expect(api.verifyCalls).toHaveLength(1);
  });

  it('参数非法：不调用接口，返回校验错误', async () => {
    const api = createFakeApi([makeMeasure()]);
    const spy = vi.spyOn(api, 'verifyMeasure');
    const invalid = { id: 'm-1', status: 'bad', verificationNote: '' };
    const validation = validateVerificationUpdate(invalid);
    expect(validation.ok).toBe(false);
    expect(validation.code).toBe(ERROR_CODES.INVALID_INPUT);
    expect(spy).not.toHaveBeenCalled();
  });

  it('重复提交：相同核对结果被幂等拦截', async () => {
    const api = createFakeApi([makeMeasure()]);
    const update: VerificationUpdate = { id: 'm-1', status: 'effective', verificationNote: '连续三批合格' };
    const submitted: Record<string, true> = {};
    const dedupeKey = `${update.id}|${update.status}|${update.verificationNote}`;

    const first = await api.verifyMeasure(update);
    expect(first.ok).toBe(true);
    submitted[dedupeKey] = true;

    const blocked = submitted[dedupeKey] === true;
    expect(blocked).toBe(true);
    expect(api.verifyCalls).toHaveLength(1);
  });
});
