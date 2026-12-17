import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { ProtoPage, ProtoSection, ProtoStatus } from '../../../components/ProtoLayout.js';

/**
 * W.page.collaborationConversationWorkspace
 * 模块 TNET / 域 page
 *
 * 协作对话工作区页面：会话列表 + 消息流 + 发送框。
 * 数据访问通过注入的 HTTP 客户端（T-D2-api-client 类型化客户端）访问真实 API，不做 mock。
 */

export interface HttpClient {
  get<T>(path: string, init?: { query?: Record<string, string | number | undefined> }): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
}

export interface ConversationSummary {
  id: string;
  title: string;
  participantCount: number;
  lastMessageAt: string;
  unreadCount: number;
}

export interface ConversationMessage {
  id: string;
  conversationId: string;
  authorId: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export interface ConversationListResponse {
  items: ConversationSummary[];
}

export interface MessageListResponse {
  items: ConversationMessage[];
}

export interface SendMessageResponse {
  message: ConversationMessage;
}

export type WorkspaceErrorCode =
  | 'INVALID_CONVERSATION_ID'
  | 'EMPTY_CONTENT'
  | 'CONTENT_TOO_LONG'
  | 'NETWORK_ERROR';

export interface WorkspaceError {
  code: WorkspaceErrorCode;
  message: string;
}

export const MAX_CONTENT_LENGTH = 2000;

export function validateConversationId(value: unknown): WorkspaceError | null {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return { code: 'INVALID_CONVERSATION_ID', message: '会话 ID 不能为空' };
  }
  return null;
}

export function validateContent(value: unknown): WorkspaceError | null {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return { code: 'EMPTY_CONTENT', message: '消息内容不能为空' };
  }
  if (value.length > MAX_CONTENT_LENGTH) {
    return { code: 'CONTENT_TOO_LONG', message: `消息内容不能超过 ${MAX_CONTENT_LENGTH} 字符` };
  }
  return null;
}

export interface CollaborationConversationWorkspaceProps {
  client: HttpClient;
  /** 初始选中的会话，可选 */
  initialConversationId?: string;
  /** 当前用户 ID，用于区分自己发送的消息 */
  currentUserId?: string;
}

export function CollaborationConversationWorkspace(
  props: CollaborationConversationWorkspaceProps,
): React.ReactElement {
  const { client, initialConversationId, currentUserId } = props;

  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(initialConversationId ?? null);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [draft, setDraft] = useState<string>('');
  const [error, setError] = useState<WorkspaceError | null>(null);
  const [loadingList, setLoadingList] = useState<boolean>(false);
  const [loadingMessages, setLoadingMessages] = useState<boolean>(false);
  const [sending, setSending] = useState<boolean>(false);
  const inFlightRef = useRef<Set<string>>(new Set());

  const loadConversations = useCallback(async (): Promise<void> => {
    setLoadingList(true);
    setError(null);
    try {
      const res = await client.get<ConversationListResponse>('/api/tnet/conversations');
      setConversations(res.items);
      setActiveId((prev) => {
        if (prev !== null && res.items.some((c) => c.id === prev)) {
          return prev;
        }
        return res.items.length > 0 ? res.items[0].id : null;
      });
    } catch (e) {
      setError({ code: 'NETWORK_ERROR', message: toMessage(e) });
    } finally {
      setLoadingList(false);
    }
  }, [client]);

  const loadMessages = useCallback(
    async (conversationId: string): Promise<void> => {
      const invalid = validateConversationId(conversationId);
      if (invalid) {
        setError(invalid);
        return;
      }
      setLoadingMessages(true);
      setError(null);
      try {
        const res = await client.get<MessageListResponse>(
          `/api/tnet/conversations/${encodeURIComponent(conversationId)}/messages`,
        );
        setMessages(res.items);
      } catch (e) {
        setError({ code: 'NETWORK_ERROR', message: toMessage(e) });
      } finally {
        setLoadingMessages(false);
      }
    },
    [client],
  );

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (activeId !== null) {
      void loadMessages(activeId);
    } else {
      setMessages([]);
    }
  }, [activeId, loadMessages]);

  const handleSend = useCallback(async (): Promise<void> => {
    if (activeId === null) {
      setError({ code: 'INVALID_CONVERSATION_ID', message: '请先选择会话' });
      return;
    }
    const invalid = validateContent(draft);
    if (invalid) {
      setError(invalid);
      return;
    }
    const content = draft.trim();
    const dedupeKey = `${activeId}::${content}`;
    if (inFlightRef.current.has(dedupeKey)) {
      return;
    }
    inFlightRef.current.add(dedupeKey);
    setSending(true);
    setError(null);
    try {
      const res = await client.post<SendMessageResponse>(
        `/api/tnet/conversations/${encodeURIComponent(activeId)}/messages`,
        { content },
      );
      setMessages((prev) => {
        if (prev.some((m) => m.id === res.message.id)) {
          return prev;
        }
        return [...prev, res.message];
      });
      setDraft('');
    } catch (e) {
      setError({ code: 'NETWORK_ERROR', message: toMessage(e) });
    } finally {
      inFlightRef.current.delete(dedupeKey);
      setSending(false);
    }
  }, [activeId, client, draft]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId],
  );

  return (
    <div className="collaboration-conversation-workspace" data-testid="collaboration-conversation-workspace">
      <ProtoPage
        eyebrow="SYS-10 / 协作对话"
        title="协作对话"
        hint={
          <>
            按会话看跨岗沟通记录。<strong>对话只是留痕，不是决策</strong>——「在聊天里说好了」不等于单子改了，
            该走的单据还是要走。
          </>
        }
        tabs={[
          { label: '跨岗协同', path: '/page/collaboration' },
          { label: '协作对话（本步骤）', path: '/page/collaboration-conversation-workspace', current: true },
          { label: '操作日志', path: '/page/operation-log' },
          { label: '职务体系', path: '/page/job-system' },
        ]}
        steps={[
          { title: '识别协同点', owner: '任一岗' },
          { title: '发起协同', owner: '发起岗' },
          { title: '对方处理', owner: '协同岗', state: 'current' },
          { title: '确认闭环', owner: '发起岗' },
          { title: '归档', owner: '系统' },
        ]}
        status={
          <ProtoStatus
            items={[
              { label: '会话', value: `${conversations.length} 个` },
              { label: '当前会话', value: activeConversation ? activeConversation.title : '未选择' },
              { label: '本会话消息', value: `${messages.length} 条` },
            ]}
          />
        }
      >
      {error ? (
        <div className="notice" role="alert" data-testid="ccw-error">
          <span>[{error.code}] {error.message}</span>
        </div>
      ) : null}

      <ProtoSection
        title={activeConversation ? activeConversation.title : '协作对话'}
        meta={`${messages.length} 条消息`}
        lead="左栏选会话，右栏看记录并继续对话。讨论结论要落回单据，否则只留在聊天里，过两天谁也找不到。"
        aside={
      <aside className="ccw-sidebar" data-testid="ccw-sidebar">
        <header className="ccw-sidebar-header">
          <h2>会话列表</h2>
          <button type="button" onClick={() => void loadConversations()} disabled={loadingList}>
            {loadingList ? '刷新中…' : '刷新'}
          </button>
        </header>
        {conversations.length === 0 && !loadingList ? (
          <p className="ccw-empty" data-testid="ccw-empty-conversations">
            暂无会话
          </p>
        ) : (
          <ul className="ccw-conversation-list" data-testid="ccw-conversation-list">
            {conversations.map((c) => (
              <li
                key={c.id}
                className={c.id === activeId ? 'ccw-conversation active' : 'ccw-conversation'}
                data-testid={`ccw-conversation-${c.id}`}
                onClick={() => setActiveId(c.id)}
              >
                <span className="ccw-conversation-title">{c.title}</span>
                <span className="ccw-conversation-meta">
                  {c.participantCount} 人 · {c.unreadCount} 未读
                </span>
              </li>
            ))}
          </ul>
        )}
      </aside>
        }
      >
      <main className="ccw-main" data-testid="ccw-main">
        <section className="ccw-messages" data-testid="ccw-messages">
          {loadingMessages ? <p>加载消息中…</p> : null}
          {!loadingMessages && messages.length === 0 ? (
            <p className="ccw-empty" data-testid="ccw-empty-messages">
              还没有消息，开始对话吧
            </p>
          ) : null}
          <ul>
            {messages.map((m) => (
              <li
                key={m.id}
                className={m.authorId === currentUserId ? 'ccw-message self' : 'ccw-message'}
                data-testid={`ccw-message-${m.id}`}
              >
                <span className="ccw-message-author">{m.authorName}</span>
                <span className="ccw-message-content">{m.content}</span>
                <time className="ccw-message-time">{m.createdAt}</time>
              </li>
            ))}
          </ul>
        </section>

        <footer className="ccw-composer">
          <textarea
            data-testid="ccw-composer-input"
            value={draft}
            maxLength={MAX_CONTENT_LENGTH}
            placeholder="输入消息…"
            onChange={(e) => setDraft(e.target.value)}
          />
          <button
            type="button"
            data-testid="ccw-composer-send"
            disabled={sending || activeId === null}
            onClick={() => void handleSend()}
          >
            {sending ? '发送中…' : '发送'}
          </button>
        </footer>
      </main>
      </ProtoSection>

        <ProtoSection title="这页的口径" bleed={false} meta="口径说明">
          <p>
            <strong>对话不改变单据状态。</strong> 聊天里说「这批可以先发」，不等于发货单已改。要改单还得在发货页改，否则仓库按原单备货，最后还是错。
          </p>
          <p>
            <strong>结论要落文字。</strong> 口头达成的一致，最迟当天在会话里复述一遍并 @ 对方确认。事后追责时，只有文字记录能查。
          </p>
        </ProtoSection>
      </ProtoPage>
    </div>
  );
}

function toMessage(e: unknown): string {
  if (e instanceof Error) {
    return e.message;
  }
  return String(e);
}

export default CollaborationConversationWorkspace;
