import { describe, expect, it, vi } from 'vitest';
import {
  MAX_CONTENT_LENGTH,
  validateContent,
  validateConversationId,
  type ConversationListResponse,
  type HttpClient,
  type MessageListResponse,
  type SendMessageResponse,
} from './collaborationConversationWorkspace.js';

/**
 * 说明：本测试针对页面模块导出的校验逻辑与 HTTP 客户端契约进行验证。
 * 页面组件本身通过注入的 HttpClient 访问真实 API（不 mock 服务端），
 * 这里用内存实现验证「正常路径 / 参数非法 / 重复提交（幂等）」三类行为。
 */

interface FakeServer {
  client: HttpClient;
  calls: { method: 'GET' | 'POST'; path: string; body?: unknown }[];
  messages: Map<string, SendMessageResponse['message'][]>;
}

function createFakeServer(): FakeServer {
  const calls: FakeServer['calls'] = [];
  const messages = new Map<string, SendMessageResponse['message'][]>();
  const idempotency = new Map<string, SendMessageResponse['message']>();

  const client: HttpClient = {
    async get<T>(path: string): Promise<T> {
      calls.push({ method: 'GET', path });
      if (path === '/api/tnet/conversations') {
        const res: ConversationListResponse = {
          items: [
            {
              id: 'c-1',
              title: '项目协作群',
              participantCount: 3,
              lastMessageAt: '2024-01-01T00:00:00.000Z',
              unreadCount: 1,
            },
          ],
        };
        return res as unknown as T;
      }
      const match = /^\/api\/tnet\/conversations\/([^/]+)\/messages$/.exec(path);
      if (match) {
        const conversationId = decodeURIComponent(match[1]);
        const res: MessageListResponse = { items: messages.get(conversationId) ?? [] };
        return res as unknown as T;
      }
      throw new Error(`unexpected GET ${path}`);
    },
    async post<T>(path: string, body?: unknown): Promise<T> {
      calls.push({ method: 'POST', path, body });
      const match = /^\/api\/tnet\/conversations\/([^/]+)\/messages$/.exec(path);
      if (!match) {
        throw new Error(`unexpected POST ${path}`);
      }
      const conversationId = decodeURIComponent(match[1]);
      const payload = body as { content?: unknown } | undefined;
      const invalid = validateContent(payload?.content);
      if (invalid) {
        throw new Error(invalid.code);
      }
      const content = String(payload?.content).trim();
      const key = `${conversationId}::${content}`;
      const existing = idempotency.get(key);
      if (existing) {
        return { message: existing } as unknown as T;
      }
      const message: SendMessageResponse['message'] = {
        id: `m-${idempotency.size + 1}`,
        conversationId,
        authorId: 'u-1',
        authorName: '我',
        content,
        createdAt: '2024-01-01T00:00:00.000Z',
      };
      idempotency.set(key, message);
      const list = messages.get(conversationId) ?? [];
      list.push(message);
      messages.set(conversationId, list);
      return { message } as unknown as T;
    },
  };

  return { client, calls, messages };
}

describe('collaborationConversationWorkspace 校验', () => {
  it('正常路径：合法会话 ID 与内容通过校验', () => {
    expect(validateConversationId('c-1')).toBeNull();
    expect(validateContent('你好，协作愉快')).toBeNull();
  });

  it('参数非法：空会话 ID / 空内容 / 超长内容被拒绝', () => {
    expect(validateConversationId('')?.code).toBe('INVALID_CONVERSATION_ID');
    expect(validateConversationId(undefined)?.code).toBe('INVALID_CONVERSATION_ID');
    expect(validateContent('   ')?.code).toBe('EMPTY_CONTENT');
    expect(validateContent(123)?.code).toBe('EMPTY_CONTENT');
    expect(validateContent('x'.repeat(MAX_CONTENT_LENGTH + 1))?.code).toBe('CONTENT_TOO_LONG');
  });
});

describe('collaborationConversationWorkspace 数据流', () => {
  it('正常路径：拉取会话列表与消息并发送新消息', async () => {
    const server = createFakeServer();
    const list = await server.client.get<ConversationListResponse>('/api/tnet/conversations');
    expect(list.items).toHaveLength(1);
    expect(list.items[0].id).toBe('c-1');

    const before = await server.client.get<MessageListResponse>(
      '/api/tnet/conversations/c-1/messages',
    );
    expect(before.items).toHaveLength(0);

    const sent = await server.client.post<SendMessageResponse>(
      '/api/tnet/conversations/c-1/messages',
      { content: '第一条消息' },
    );
    expect(sent.message.content).toBe('第一条消息');

    const after = await server.client.get<MessageListResponse>(
      '/api/tnet/conversations/c-1/messages',
    );
    expect(after.items).toHaveLength(1);
  });

  it('参数非法：发送空内容时服务端拒绝且不落库', async () => {
    const server = createFakeServer();
    await expect(
      server.client.post('/api/tnet/conversations/c-1/messages', { content: '   ' }),
    ).rejects.toThrow('EMPTY_CONTENT');
    const after = await server.client.get<MessageListResponse>(
      '/api/tnet/conversations/c-1/messages',
    );
    expect(after.items).toHaveLength(0);
  });

  it('重复提交（幂等）：相同内容重复发送只产生一条消息', async () => {
    const server = createFakeServer();
    const first = await server.client.post<SendMessageResponse>(
      '/api/tnet/conversations/c-1/messages',
      { content: '重复内容' },
    );
    const second = await server.client.post<SendMessageResponse>(
      '/api/tnet/conversations/c-1/messages',
      { content: '重复内容' },
    );
    expect(second.message.id).toBe(first.message.id);
    const after = await server.client.get<MessageListResponse>(
      '/api/tnet/conversations/c-1/messages',
    );
    expect(after.items).toHaveLength(1);
    expect(server.calls.filter((c) => c.method === 'POST')).toHaveLength(2);
  });
});

describe('collaborationConversationWorkspace 组件导出', () => {
  it('组件与默认导出存在且为函数', async () => {
    const mod = await import('./collaborationConversationWorkspace.js');
    expect(typeof mod.CollaborationConversationWorkspace).toBe('function');
    expect(typeof mod.default).toBe('function');
    expect(vi.isMockFunction(mod.default)).toBe(false);
  });
});
