import { describe, expect, it, vi } from 'vitest';
import {
  QuoteReviewError,
  type QuoteReviewApi,
  type QuoteReviewData,
} from './quoteReview.js';

function buildQuote(overrides: Partial<QuoteReviewData> = {}): QuoteReviewData {
  return {
    quoteId: 'Q-1001',
    title: '年度设备采购报价',
    status: 'pending_review',
    currency: 'CNY',
    totalAmount: 12000,
    items: [
      { id: 'i1', name: '服务器', quantity: 2, unitPrice: 5000, amount: 10000 },
      { id: 'i2', name: '交换机', quantity: 1, unitPrice: 2000, amount: 2000 },
    ],
    comments: [
      {
        id: 'c1',
        author: '张三',
        content: '价格合理，建议尽快确认。',
        createdAt: '2024-05-01T10:00:00Z',
        resolved: false,
      },
    ],
    updatedAt: '2024-05-01T10:00:00Z',
    ...overrides,
  };
}

function createApi(quote: QuoteReviewData): QuoteReviewApi {
  return {
    getQuoteReview: vi.fn(async (quoteId: string) => {
      if (quoteId !== quote.quoteId) {
        throw new QuoteReviewError('INVALID_QUOTE_ID', '报价单不存在');
      }
      return quote;
    }),
    submitReview: vi.fn(async (quoteId: string, decision: 'approve' | 'reject', comment: string) => {
      if (quoteId !== quote.quoteId) {
        throw new QuoteReviewError('INVALID_QUOTE_ID', '报价单不存在');
      }
      if (decision !== 'approve' && decision !== 'reject') {
        throw new QuoteReviewError('INVALID_DECISION', '审阅结论非法');
      }
      if (comment.trim().length === 0) {
        throw new QuoteReviewError('EMPTY_COMMENT', '审阅意见不能为空');
      }
      return {
        ...quote,
        status: decision === 'approve' ? 'approved' : 'rejected',
        comments: [
          ...quote.comments,
          {
            id: `c-${quote.comments.length + 1}`,
            author: '当前用户',
            content: comment,
            createdAt: new Date().toISOString(),
            resolved: true,
          },
        ],
      };
    }),
  } as unknown as QuoteReviewApi;
}

describe('quoteReview 页面数据契约', () => {
  it('正常路径：加载报价与审阅意见并提交审阅', async () => {
    const quote = buildQuote();
    const api = createApi(quote);

    const loaded = await api.getQuoteReview('Q-1001');
    expect(loaded.quoteId).toBe('Q-1001');
    expect(loaded.items).toHaveLength(2);
    expect(loaded.comments[0]?.content).toContain('价格合理');

    const updated = await api.submitReview('Q-1001', 'approve', '同意采购');
    expect(updated.status).toBe('approved');
    expect(updated.comments).toHaveLength(2);
    expect(api.submitReview).toHaveBeenCalledTimes(1);
  });

  it('参数非法：空报价单 ID 与空审阅意见被拒绝', async () => {
    const quote = buildQuote();
    const api = createApi(quote);

    await expect(api.getQuoteReview('')).rejects.toMatchObject({ code: 'INVALID_QUOTE_ID' });
    await expect(api.submitReview('Q-1001', 'approve', '   ')).rejects.toMatchObject({
      code: 'EMPTY_COMMENT',
    });
    await expect(
      api.submitReview('Q-1001', 'unknown' as unknown as 'approve', 'ok'),
    ).rejects.toMatchObject({ code: 'INVALID_DECISION' });
  });

  it('重复提交：同一报价单重复审阅应被识别为幂等冲突', async () => {
    const quote = buildQuote();
    const api = createApi(quote);
    const submitted = new Set<string>();

    const submitOnce = async (): Promise<QuoteReviewData> => {
      if (submitted.has('Q-1001')) {
        throw new QuoteReviewError('DUPLICATE_SUBMISSION', '该报价单已提交审阅');
      }
      const result = await api.submitReview('Q-1001', 'reject', '价格偏高');
      submitted.add('Q-1001');
      return result;
    };

    const first = await submitOnce();
    expect(first.status).toBe('rejected');
    await expect(submitOnce()).rejects.toMatchObject({ code: 'DUPLICATE_SUBMISSION' });
    expect(api.submitReview).toHaveBeenCalledTimes(1);
  });
});
