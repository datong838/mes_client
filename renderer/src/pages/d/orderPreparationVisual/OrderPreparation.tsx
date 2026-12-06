// @ts-nocheck — 视觉稿移植（九十六节）
import React, {useState} from 'react';
import './orderPreparation.css';
import BatchBranchBlock from '../orderJourneyVisual/orderBatchBranch';
export default function OrderPreparation({onOpen}){return <main className="qj-page"><header className="qj-page-head"><div><p>销售订单 / 交付准备</p><h1>交付准备 · 批次明细</h1><span className="qj-badge" data-tone="warning">订单 XS-2026-018 · 4 条异常分支 · 共 20 吨</span></div><a className="qj-btn" href="#order-journey">返回订单跟进</a></header><BatchBranchBlock title="批次明细表" focus="cancel"/></main>;}
