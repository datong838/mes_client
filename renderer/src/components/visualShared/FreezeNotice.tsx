// @ts-nocheck — 视觉稿通用件移植（八十七节）
// 单据冻结的统一提示条：被冻结类型的业务页在标题下方挂一条，说明"为什么不能改"。
// 只负责"说清楚"，真正的写入门由各页自己接（把 normal / blocked 与 useDocFrozen 合起来）。
import React from 'react';
import {useDocFrozen, frozenText} from './documentFreeze';
import './freezeNotice.css';

export default function FreezeNotice({code, name, className = ''}) {
  const {frozen, entry} = useDocFrozen(code);
  if (!frozen) return null;
  return <p className={`freeze-notice ${className}`} role="status">
    ⚠ {frozenText(name, entry)}：本页的编辑、提交与反审已禁用；查询、打印与导出不受影响。
  </p>;
}
