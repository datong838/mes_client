// @ts-nocheck — 视觉稿域级移植（八十四节）
// 2026-12-10（Q64）：原来这里写死「图纸 A-01 / 6000 毫米 / ±2 毫米 / 6063」三行对照，
// 图纸号与数值都是编的，等于页面自己造一份图纸跟规格对账。本页没有图纸原始可读，只留说明与缺口。
import React from 'react';
import './drawingSpecComparison.css';

export default function DrawingSpecComparison() {
  return <details className="drawing-spec-comparison">
    <summary>图纸与规格对照 · 暂无图纸原件可对照</summary>
    <p>对照需要客户图纸原件（图号、版本、张数与技术要求）。本页还没有接图纸查询端点，所以不摆任何「图纸值 vs 规格值」的对照行。</p>
    <p className="dsc-note" role="status">现有数据里有产品规格与规格版本记录，缺的是「按规格取图纸修订」的端点。该端点落地前，对照只能人工拿原件核。</p>
  </details>;
}
