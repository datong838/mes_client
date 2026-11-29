import React from 'react';

/**
 * 自定义消息卡片渲染器。
 *
 * 该模块只负责：
 *  1. 对来自 IM 的自定义消息 payload 做严格校验（输入校验 + 错误码）；
 *  2. 将校验后的卡片数据渲染为 React 元素；
 *  3. 对重复提交（同一 messageId 重复渲染/重复触发 action）做幂等保护。
 *
 * 数据来源约定：T-Q2-collab-bridge 的 im-client 会把自定义消息 payload 透传到这里；
 * T-Q1-send-api 的 templates.ts 生成的结构与 card-schema.json 保持一致。
 */

export type CardType = 'text' | 'notice' | 'task' | 'link' | 'kv';
export type CardLevel = 'info' | 'success' | 'warning' | 'error';
export type CardActionStyle = 'default' | 'primary' | 'danger';

export interface CardField {
  key: string;
  value: string;
}

export interface CardAction {
  id: string;
  label: string;
  style?: CardActionStyle;
  url?: string;
}

export interface CustomCard {
  version: '1.0';
  type: CardType;
  title: string;
  subtitle?: string;
  body?: string;
  level?: CardLevel;
  fields?: CardField[];
  actions?: CardAction[];
  footer?: string;
  timestamp?: number;
}

/** 错误码：与 handler 层约定，便于上层统一提示。 */
export type CardErrorCode =
  | 'CARD_INVALID_PAYLOAD'
  | 'CARD_UNSUPPORTED_VERSION'
  | 'CARD_INVALID_TYPE'
  | 'CARD_MISSING_TITLE'
  | 'CARD_TITLE_TOO_LONG'
  | 'CARD_INVALID_LEVEL'
  | 'CARD_INVALID_FIELDS'
  | 'CARD_INVALID_ACTIONS';

export interface CardValidationError {
  ok: false;
  code: CardErrorCode;
  message: string;
  path?: string;
}

export interface CardValidationSuccess {
  ok: true;
  card: CustomCard;
}

export type CardValidationResult = CardValidationSuccess | CardValidationError;

const CARD_TYPES: readonly CardType[] = ['text', 'notice', 'task', 'link', 'kv'];
const CARD_LEVELS: readonly CardLevel[] = ['info', 'success', 'warning', 'error'];
const ACTION_STYLES: readonly CardActionStyle[] = ['default', 'primary', 'danger'];

const MAX_TITLE = 200;
const MAX_SUBTITLE = 500;
const MAX_BODY = 5000;
const MAX_FOOTER = 500;
const MAX_FIELDS = 50;
const MAX_ACTIONS = 10;
const MAX_FIELD_KEY = 100;
const MAX_FIELD_VALUE = 1000;
const MAX_ACTION_ID = 64;
const MAX_ACTION_LABEL = 64;
const MAX_ACTION_URL = 2048;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function fail(code: CardErrorCode, message: string, path?: string): CardValidationError {
  return path === undefined ? { ok: false, code, message } : { ok: false, code, message, path };
}

/**
 * 校验自定义卡片 payload。
 * 入参为 unknown（来自网络/本地回放），必须做完整校验后才能渲染。
 */
export function validateCustomCard(payload: unknown): CardValidationResult {
  if (!isPlainObject(payload)) {
    return fail('CARD_INVALID_PAYLOAD', 'card payload must be a plain object');
  }

  if (payload.version !== '1.0') {
    return fail('CARD_UNSUPPORTED_VERSION', 'unsupported card version', 'version');
  }

  const type = payload.type;
  if (typeof type !== 'string' || !CARD_TYPES.includes(type as CardType)) {
    return fail('CARD_INVALID_TYPE', 'invalid card type', 'type');
  }

  const title = payload.title;
  if (typeof title !== 'string' || title.trim().length === 0) {
    return fail('CARD_MISSING_TITLE', 'card title is required', 'title');
  }
  if (title.length > MAX_TITLE) {
    return fail('CARD_TITLE_TOO_LONG', `card title exceeds ${MAX_TITLE} chars`, 'title');
  }

  const card: CustomCard = { version: '1.0', type: type as CardType, title };

  if (payload.subtitle !== undefined) {
    if (typeof payload.subtitle !== 'string' || payload.subtitle.length > MAX_SUBTITLE) {
      return fail('CARD_INVALID_PAYLOAD', 'invalid subtitle', 'subtitle');
    }
    card.subtitle = payload.subtitle;
  }

  if (payload.body !== undefined) {
    if (typeof payload.body !== 'string' || payload.body.length > MAX_BODY) {
      return fail('CARD_INVALID_PAYLOAD', 'invalid body', 'body');
    }
    card.body = payload.body;
  }

  if (payload.level !== undefined) {
    if (typeof payload.level !== 'string' || !CARD_LEVELS.includes(payload.level as CardLevel)) {
      return fail('CARD_INVALID_LEVEL', 'invalid card level', 'level');
    }
    card.level = payload.level as CardLevel;
  }

  if (payload.footer !== undefined) {
    if (typeof payload.footer !== 'string' || payload.footer.length > MAX_FOOTER) {
      return fail('CARD_INVALID_PAYLOAD', 'invalid footer', 'footer');
    }
    card.footer = payload.footer;
  }

  if (payload.timestamp !== undefined) {
    if (
      typeof payload.timestamp !== 'number' ||
      !Number.isInteger(payload.timestamp) ||
      payload.timestamp < 0
    ) {
      return fail('CARD_INVALID_PAYLOAD', 'invalid timestamp', 'timestamp');
    }
    card.timestamp = payload.timestamp;
  }

  if (payload.fields !== undefined) {
    if (!Array.isArray(payload.fields) || payload.fields.length > MAX_FIELDS) {
      return fail('CARD_INVALID_FIELDS', 'invalid fields array', 'fields');
    }
    const fields: CardField[] = [];
    for (let i = 0; i < payload.fields.length; i += 1) {
      const raw = payload.fields[i];
      if (!isPlainObject(raw)) {
        return fail('CARD_INVALID_FIELDS', 'field item must be object', `fields[${i}]`);
      }
      const key = raw.key;
      const value = raw.value;
      if (typeof key !== 'string' || key.length === 0 || key.length > MAX_FIELD_KEY) {
        return fail('CARD_INVALID_FIELDS', 'invalid field key', `fields[${i}].key`);
      }
      if (typeof value !== 'string' || value.length > MAX_FIELD_VALUE) {
        return fail('CARD_INVALID_FIELDS', 'invalid field value', `fields[${i}].value`);
      }
      fields.push({ key, value });
    }
    card.fields = fields;
  }

  if (payload.actions !== undefined) {
    if (!Array.isArray(payload.actions) || payload.actions.length > MAX_ACTIONS) {
      return fail('CARD_INVALID_ACTIONS', 'invalid actions array', 'actions');
    }
    const actions: CardAction[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < payload.actions.length; i += 1) {
      const raw = payload.actions[i];
      if (!isPlainObject(raw)) {
        return fail('CARD_INVALID_ACTIONS', 'action item must be object', `actions[${i}]`);
      }
      const id = raw.id;
      const label = raw.label;
      if (typeof id !== 'string' || id.length === 0 || id.length > MAX_ACTION_ID) {
        return fail('CARD_INVALID_ACTIONS', 'invalid action id', `actions[${i}].id`);
      }
      if (seen.has(id)) {
        return fail('CARD_INVALID_ACTIONS', 'duplicate action id', `actions[${i}].id`);
      }
      seen.add(id);
      if (typeof label !== 'string' || label.length === 0 || label.length > MAX_ACTION_LABEL) {
        return fail('CARD_INVALID_ACTIONS', 'invalid action label', `actions[${i}].label`);
      }
      const action: CardAction = { id, label };
      if (raw.style !== undefined) {
        if (typeof raw.style !== 'string' || !ACTION_STYLES.includes(raw.style as CardActionStyle)) {
          return fail('CARD_INVALID_ACTIONS', 'invalid action style', `actions[${i}].style`);
        }
        action.style = raw.style as CardActionStyle;
      }
      if (raw.url !== undefined) {
        if (typeof raw.url !== 'string' || raw.url.length > MAX_ACTION_URL) {
          return fail('CARD_INVALID_ACTIONS', 'invalid action url', `actions[${i}].url`);
        }
        action.url = raw.url;
      }
      actions.push(action);
    }
    card.actions = actions;
  }

  return { ok: true, card };
}

/**
 * 幂等注册表：记录已处理过的 messageId + actionId，避免重复提交。
 * 使用 Map 而非 Set 是为了支持按 messageId 清理（会话切换时）。
 */
export class CardActionRegistry {
  private readonly handled = new Map<string, Set<string>>();

  private static key(messageId: string, actionId: string): string {
    return `${messageId}::${actionId}`;
  }

  /** 返回 true 表示首次提交，false 表示重复提交。 */
  claim(messageId: string, actionId: string): boolean {
    const composite = CardActionRegistry.key(messageId, actionId);
    let set = this.handled.get(messageId);
    if (set === undefined) {
      set = new Set<string>();
      this.handled.set(messageId, set);
    }
    if (set.has(composite)) {
      return false;
    }
    set.add(composite);
    return true;
  }

  has(messageId: string, actionId: string): boolean {
    const set = this.handled.get(messageId);
    if (set === undefined) {
      return false;
    }
    return set.has(CardActionRegistry.key(messageId, actionId));
  }

  clear(messageId?: string): void {
    if (messageId === undefined) {
      this.handled.clear();
      return;
    }
    this.handled.delete(messageId);
  }
}

const LEVEL_COLORS: Record<CardLevel, string> = {
  info: '#1677ff',
  success: '#52c41a',
  warning: '#faad14',
  error: '#ff4d4f',
};

const ACTION_COLORS: Record<CardActionStyle, string> = {
  default: '#d9d9d9',
  primary: '#1677ff',
  danger: '#ff4d4f',
};

export interface CardRendererProps {
  /** 原始 payload，来自 IM 自定义消息。 */
  payload: unknown;
  /** 消息 id，用于幂等。 */
  messageId: string;
  /** 共享的幂等注册表；不传则内部自建（仅适合单卡片场景）。 */
  registry?: CardActionRegistry;
  /** 点击 action 回调；返回 Promise 时渲染器会等待并展示 pending。 */
  onAction?: (action: CardAction, card: CustomCard) => void | Promise<void>;
  /** 校验失败回调。 */
  onInvalid?: (error: CardValidationError) => void;
}

/**
 * 渲染自定义卡片。校验失败时渲染错误占位，不抛异常。
 */
export function CardRenderer(props: CardRendererProps): React.ReactElement {
  const { payload, messageId, onAction, onInvalid } = props;
  const registryRef = React.useRef<CardActionRegistry | null>(props.registry ?? null);
  if (registryRef.current === null) {
    registryRef.current = new CardActionRegistry();
  }
  const registry = registryRef.current;

  const [pendingActionId, setPendingActionId] = React.useState<string | null>(null);

  const result = React.useMemo(() => validateCustomCard(payload), [payload]);

  React.useEffect(() => {
    if (!result.ok && onInvalid !== undefined) {
      onInvalid(result);
    }
  }, [result, onInvalid]);

  if (!result.ok) {
    return (
      <div
        data-testid="card-renderer-invalid"
        data-error-code={result.code}
        style={{ border: '1px solid #ff4d4f', borderRadius: 6, padding: 8, color: '#ff4d4f' }}
      >
        <strong>卡片渲染失败</strong>
        <div style={{ fontSize: 12 }}>
          [{result.code}] {result.message}
          {result.path !== undefined ? ` (${result.path})` : ''}
        </div>
      </div>
    );
  }

  const card = result.card;
  const level: CardLevel = card.level ?? 'info';
  const accent = LEVEL_COLORS[level];

  const handleAction = (action: CardAction): void => {
    if (onAction === undefined) {
      return;
    }
    if (!registry.claim(messageId, action.id)) {
      return;
    }
    const maybe = onAction(action, card);
    if (maybe instanceof Promise) {
      setPendingActionId(action.id);
      maybe
        .catch(() => {
          // 失败时释放幂等占位，允许用户重试。
          registry.clear(messageId);
        })
        .finally(() => {
          setPendingActionId((current) => (current === action.id ? null : current));
        });
    }
  };

  return (
    <div
      data-testid="card-renderer"
      data-card-type={card.type}
      data-card-level={level}
      style={{ border: `1px solid ${accent}`, borderLeft: `4px solid ${accent}`, borderRadius: 6, padding: 12 }}
    >
      <div style={{ fontWeight: 600, fontSize: 14 }}>{card.title}</div>
      {card.subtitle !== undefined ? (
        <div style={{ fontSize: 12, color: '#8c8c8c', marginTop: 2 }}>{card.subtitle}</div>
      ) : null}
      {card.body !== undefined ? (
        <div style={{ fontSize: 13, marginTop: 8, whiteSpace: 'pre-wrap' }}>{card.body}</div>
      ) : null}
      {card.fields !== undefined && card.fields.length > 0 ? (
        <table style={{ marginTop: 8, fontSize: 12, borderCollapse: 'collapse' }}>
          <tbody>
            {card.fields.map((field) => (
              <tr key={field.key}>
                <td style={{ padding: '2px 8px 2px 0', color: '#8c8c8c' }}>{field.key}</td>
                <td style={{ padding: '2px 0' }}>{field.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      {card.actions !== undefined && card.actions.length > 0 ? (
        <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {card.actions.map((action) => {
            const style = action.style ?? 'default';
            const disabled = pendingActionId !== null;
            return (
              <button
                key={action.id}
                type="button"
                data-testid={`card-action-${action.id}`}
                disabled={disabled}
                onClick={() => handleAction(action)}
                style={{
                  border: `1px solid ${ACTION_COLORS[style]}`,
                  color: style === 'default' ? '#333' : '#fff',
                  background: style === 'default' ? '#fff' : ACTION_COLORS[style],
                  borderRadius: 4,
                  padding: '4px 10px',
                  cursor: disabled ? 'not-allowed' : 'pointer',
                  opacity: disabled ? 0.6 : 1,
                }}
              >
                {action.label}
              </button>
            );
          })}
        </div>
      ) : null}
      {card.footer !== undefined ? (
        <div style={{ fontSize: 11, color: '#bfbfbf', marginTop: 8 }}>{card.footer}</div>
      ) : null}
    </div>
  );
}

export default CardRenderer;
