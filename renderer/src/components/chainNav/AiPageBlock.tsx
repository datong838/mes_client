import React from 'react';
import { AiWorkspaceReview } from './AiReviewLink.js';

/**
 * 页面级 AI 核对块（B108 · C2 丙核对型 9 页统一入口）
 * 用法：<AiPageBlock ws="quotationReview" group="customer-demand" role="报价编制岗" />
 * 剧本在 workspaceReviewScripts.ts 注册（五字段：title/why/prompt/source/suggestion）。
 */
export function AiPageBlock({ ws, group = 'production', role = '责任岗', summary = '先让 AI 核对本页数据' }: {
  ws: string;
  group?: string;
  role?: string;
  summary?: string;
}) {
  return (
    <details className="ai-page-block ai-block" data-testid="ai-page-block">
      <summary>{summary}</summary>
      <p className="ai-review-why">AI 只核来源与差异，不替你办理；结论由责任岗采纳。</p>
      <AiWorkspaceReview ws={ws} group={group} role={role} />
      <p className="ai-review-why">来源或读取权限变化时，请重新核对原件。</p>
    </details>
  );
}

export default AiPageBlock;
