// RealDataNote —— 页级「一行真数」条（2026-12-10 · 10 页接线 W3）
// 用在设计工作区型页面顶部：不改页面内部结构，只在路由层加一行真实统计。
// 纪律：数字只能来自接口真实字段；接口没给就说"未给"，绝不补零。
import React from 'react';
import {useTnetSummary} from './useTnetSummary';

export interface RealDataNoteProps {
  url: string;
  pick: (d: any) => string;
  prefix?: string;
  className?: string;
}

export function RealDataNote({url, pick, prefix = '', className = 'ui-hint'}: RealDataNoteProps): React.ReactElement {
  const s = useTnetSummary(url, pick);
  return (
    <p className={className} role="note">
      {s.loading ? '正在读取现有数据…' : s.error ? `${prefix}读取失败：${s.error}` : `${prefix}${s.text}`}
    </p>
  );
}
