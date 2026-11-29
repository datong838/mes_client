import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  IdempotencyStore,
  MAX_COMMENT_LENGTH,
  submitConfirm,
  toPlainTextSummary,
  type ConfirmAction,
  type ConfirmResult,
} from './confirm-verify.js';

/** 待确认卡数据（由 TIMCustomElem 解析得到） */
export interface PendingConfirmCard {
  planId: string;
  title: string;
  /** 计划摘要，可能因权限裁剪为空 */
  summary?: string;
  /** 当前用户是否可操作 */
  actionable: boolean;
}

export interface ConfirmProps {
  card: PendingConfirmCard;
  operatorId: string;
  /** 真实提交副作用，例如调用 IM 接口；返回 Promise */
  onSubmit: (req: {
    planId: string;
    action: ConfirmAction;
    operatorId: string;
    comment?: string;
    idempotencyKey: string;
  }) => Promise<void>;
  /** 自定义元素是否可渲染；false 时降级为纯文本摘要 */
  renderable?: boolean;
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    border: '1px solid #d9d9d9',
    borderRadius: 8,
    padding: 12,
    background: '#fff',
    maxWidth: 420,
    fontFamily: 'system-ui, sans-serif',
  },
  title: { fontSize: 14, fontWeight: 600, marginBottom: 6 },
  summary: { fontSize: 12, color: '#666', marginBottom: 10 },
  row: { display: 'flex', gap: 8, alignItems: 'center' },
  input: {
    flex: 1,
    fontSize: 12,
    padding: '4px 8px',
    border: '1px solid #d9d9d9',
    borderRadius: 4,
  },
  button: {
    fontSize: 12,
    padding: '4px 12px',
    borderRadius: 4,
    border: '1px solid #1677ff',
    background: '#1677ff',
    color: '#fff',
    cursor: 'pointer',
  },
  reject: {
    fontSize: 12,
    padding: '4px 12px',
    borderRadius: 4,
    border: '1px solid #d9d9d9',
    background: '#fff',
    color: '#333',
    cursor: 'pointer',
  },
  error: { fontSize: 12, color: '#d4380d', marginTop: 8 },
  ok: { fontSize: 12, color: '#389e0d', marginTop: 8 },
  plain: { fontSize: 12, color: '#333', whiteSpace: 'pre-wrap' },
};

/**
 * 待确认卡组件：
 *  - 渲染计划标题/摘要 + 确认/拒绝按钮 + 备注输入
 *  - 通过 IdempotencyStore 保证重复点击只提交一次
 *  - renderable=false 时降级为纯文本摘要
 */
export const ConfirmCard: React.FC<ConfirmProps> = ({
  card,
  operatorId,
  onSubmit,
  renderable = true,
}) => {
  const storeRef = useRef<IdempotencyStore>(new IdempotencyStore());
  const [comment, setComment] = useState('');
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<ConfirmResult | null>(null);

  const disabled = pending || !card.actionable;

  const handle = useCallback(
    async (action: ConfirmAction) => {
      if (disabled) {
        return;
      }
      setPending(true);
      setResult(null);
      try {
        const res = await submitConfirm(
          storeRef.current,
          {
            planId: card.planId,
            action,
            operatorId,
            comment: comment.trim() || undefined,
          },
          async (req) => {
            await onSubmit({
              planId: req.planId,
              action: req.action,
              operatorId: req.operatorId,
              comment: req.comment,
              idempotencyKey: req.idempotencyKey,
            });
          },
        );
        setResult(res);
      } catch (err) {
        setResult({
          ok: false,
          code: 'E_INVALID_PAYLOAD',
          message: err instanceof Error ? err.message : '提交失败',
        });
      } finally {
        setPending(false);
      }
    },
    [card.planId, comment, disabled, onSubmit, operatorId],
  );

  const plainText = useMemo(
    () =>
      toPlainTextSummary({
        planId: card.planId,
        action: 'confirm',
        operatorId,
        comment: card.summary,
      }),
    [card.planId, card.summary, operatorId],
  );

  if (!renderable) {
    return (
      <div style={styles.card} data-testid="confirm-card-plain">
        <div style={styles.plain}>{plainText}</div>
      </div>
    );
  }

  return (
    <div style={styles.card} data-testid="confirm-card">
      <div style={styles.title}>{card.title}</div>
      {card.summary ? <div style={styles.summary}>{card.summary}</div> : null}
      <div style={styles.row}>
        <input
          style={styles.input}
          type="text"
          value={comment}
          maxLength={MAX_COMMENT_LENGTH}
          placeholder="备注（可选）"
          disabled={disabled}
          onChange={(e) => setComment(e.target.value)}
          data-testid="confirm-comment"
        />
        <button
          type="button"
          style={styles.button}
          disabled={disabled}
          onClick={() => void handle('confirm')}
          data-testid="confirm-btn"
        >
          确认
        </button>
        <button
          type="button"
          style={styles.reject}
          disabled={disabled}
          onClick={() => void handle('reject')}
          data-testid="reject-btn"
        >
          拒绝
        </button>
      </div>
      {!card.actionable ? (
        <div style={styles.error}>当前成员无操作权限</div>
      ) : null}
      {result && !result.ok ? (
        <div style={styles.error} data-testid="confirm-error">
          {result.code}: {result.message}
        </div>
      ) : null}
      {result && result.ok ? (
        <div style={styles.ok} data-testid="confirm-ok">
          已提交
        </div>
      ) : null}
    </div>
  );
};

export default ConfirmCard;
