// @ts-nocheck — 视觉稿移植（九十八节）
// 本域办完之后去哪：一条横条，写明「下游是谁、为什么」，并给直接入口。
// 19 个旅程页共用这一处，避免每页各写一句、口径漂移（E5）。
import React from 'react';

export default function JourneyDownstream({item}) {
  if (!item) return null;
  return <aside className="journey-downstream" aria-label="本域办完之后的下游">
    <div>
      <small>本域办完之后</small>
      {item.to
        ? <><strong>下游：{item.name}</strong><span>{item.reason}</span></>
        : <><strong>支撑域 · 无单一下游</strong><span>{item.reason}</span></>}
    </div>
    {item.to && <a className="button secondary" href={`#${item.to}`}>去{item.name} →</a>}
  </aside>;
}
