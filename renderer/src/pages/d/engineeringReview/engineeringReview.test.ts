import { describe, expect, it, vi } from 'vitest';
import {
  loadEngineeringPackage,
  validatePackageId,
  type EngineeringPackageDetail,
  type HttpClient,
} from './engineeringReview.js';

function makeClient(result: Awaited<ReturnType<HttpClient['get']>>): HttpClient {
  return {
    get: vi.fn(async () => result),
  } as unknown as HttpClient;
}

const sample: EngineeringPackageDetail = {
  packageId: 'PKG-001',
  packageName: '整机结构工程包',
  owner: '张三',
  status: 'reviewing',
  updatedAt: '2024-06-01T10:00:00Z',
  materials: [
    {
      id: 'M1',
      name: '总装图.dwg',
      type: 'DWG',
      revision: 'A',
      updatedAt: '2024-06-01T09:00:00Z',
      sizeBytes: 2048,
    },
  ],
};

describe('validatePackageId', () => {
  it('接受合法 ID', () => {
    expect(validatePackageId('PKG-001')).toBeNull();
  });

  it('拒绝空 ID', () => {
    const err = validatePackageId('   ');
    expect(err?.code).toBe('INVALID_PACKAGE_ID');
  });

  it('拒绝非法字符', () => {
    const err = validatePackageId('PKG 001/../x');
    expect(err?.code).toBe('INVALID_PACKAGE_ID');
  });
});

describe('loadEngineeringPackage', () => {
  it('正常路径：返回工程包资料', async () => {
    const client = makeClient({ ok: true, data: sample });
    const res = await loadEngineeringPackage(client, 'PKG-001');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.packageName).toBe('整机结构工程包');
      expect(res.data.materials).toHaveLength(1);
    }
    expect(client.get).toHaveBeenCalledWith('/api/engineering/bomRevision/get', {
      packageId: 'PKG-001',
    });
  });

  it('参数非法：不发起请求并返回错误码', async () => {
    const client = makeClient({ ok: true, data: sample });
    const res = await loadEngineeringPackage(client, '');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('INVALID_PACKAGE_ID');
    }
    expect(client.get).not.toHaveBeenCalled();
  });

  it('重复提交（幂等）：多次调用结果一致且请求参数相同', async () => {
    const client = makeClient({ ok: true, data: sample });
    const first = await loadEngineeringPackage(client, 'PKG-001');
    const second = await loadEngineeringPackage(client, 'PKG-001');
    expect(first).toEqual(second);
    expect(client.get).toHaveBeenCalledTimes(2);
    expect(client.get).toHaveBeenNthCalledWith(1, '/api/engineering/bomRevision/get', {
      packageId: 'PKG-001',
    });
    expect(client.get).toHaveBeenNthCalledWith(2, '/api/engineering/bomRevision/get', {
      packageId: 'PKG-001',
    });
  });

  it('服务端返回非法结构时归一为 INVALID_RESPONSE', async () => {
    const client = makeClient({ ok: true, data: {} as EngineeringPackageDetail });
    const res = await loadEngineeringPackage(client, 'PKG-001');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.code).toBe('INVALID_RESPONSE');
    }
  });
});
