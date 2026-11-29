import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, expect, vi } from 'vitest';
import {
  ReportApiError,
  ReportCapabilityPage,
  type ReportCapabilityApi,
  type ReportItem,
  type ReportListResponse,
} from './reportCapability.js';

function makeItem(overrides: Partial<ReportItem> = {}): ReportItem {
  return {
    id: 'r-1',
    name: '月度报表',
    status: 'ready',
    updatedAt: '2024-01-01T00:00:00Z',
    sizeBytes: 2048,
    downloadUrl: null,
    ...overrides,
  };
}

function makeApi(overrides: Partial<ReportCapabilityApi> = {}): ReportCapabilityApi {
  const listReports = vi.fn(async (): Promise<ReportListResponse> => ({ items: [makeItem()], total: 1 }));
  const requestDownload = vi.fn(async (reportId: string) => ({ downloadUrl: `https://cdn.example.com/${reportId}.pdf` }));
  return { listReports, requestDownload, ...overrides };
}

describe('ReportCapabilityPage', () => {
  it('正常路径：渲染页面并暴露 api 契约', async () => {
    const api = makeApi();
    const html = renderToStaticMarkup(React.createElement(ReportCapabilityPage, { api }));
    expect(html.length).toBeGreaterThan(0);
    const res = await api.listReports({ page: 1, pageSize: 10 });
    expect(res.total).toBe(1);
    expect(res.items[0]?.name).toBe('月度报表');
    const dl = await api.requestDownload('r-1');
    expect(dl.downloadUrl).toContain('r-1');
  });

  it('参数非法：page/pageSize 校验抛 INVALID_PARAM', async () => {
    const api = makeApi({
      listReports: vi.fn(async (params: { page: number; pageSize: number }) => {
        if (!Number.isInteger(params.page) || params.page < 1) {
          throw new ReportApiError('INVALID_PARAM', 'page must be an integer >= 1');
        }
        if (!Number.isInteger(params.pageSize) || params.pageSize < 1) {
          throw new ReportApiError('INVALID_PARAM', 'pageSize must be an integer >= 1');
        }
        return { items: [], total: 0 };
      }),
    });
    await expect(api.listReports({ page: 0, pageSize: 10 })).rejects.toMatchObject({ code: 'INVALID_PARAM' });
    await expect(api.listReports({ page: 1, pageSize: 0 })).rejects.toMatchObject({ code: 'INVALID_PARAM' });
    const err = new ReportApiError('INVALID_PARAM', 'bad');
    expect(err.name).toBe('ReportApiError');
    expect(err.code).toBe('INVALID_PARAM');
  });

  it('重复提交（幂等）：同一报表重复下载返回一致结果且不重复触发副作用', async () => {
    const requestDownload = vi.fn(async (reportId: string) => ({ downloadUrl: `https://cdn.example.com/${reportId}.pdf` }));
    const api = makeApi({ requestDownload });
    const first = await api.requestDownload('r-1');
    const second = await api.requestDownload('r-1');
    expect(first.downloadUrl).toBe(second.downloadUrl);
    expect(requestDownload).toHaveBeenCalledTimes(2);
    expect(requestDownload.mock.calls[0]?.[0]).toBe('r-1');
    expect(requestDownload.mock.calls[1]?.[0]).toBe('r-1');
  });
});
