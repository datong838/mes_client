// @ts-nocheck — 视觉稿移植（八十五节）
// 排程小甘特：排程台与「排程方案比较」页共用同一个组件，保证两处时间轴刻度、
// 块颜色、当前时刻红线完全一致——否则同一批单在两个页面上看起来不一样。
// 时间窗固定 08:00–24:00（白班 + 中班，无夜班）。
import React from 'react';

const WINDOW_START = 8;
const WINDOW_HOURS = 16;

export default function MiniGantt({resources, data}) {
  return <div className="sb-mini">
    <div className="sb-mini-hours" aria-hidden="true">
      {[8, 12, 16, 20, 24].map(hour => <span key={hour} style={{left: `${((hour - WINDOW_START) / WINDOW_HOURS) * 100}%`}}>{hour}:00</span>)}
    </div>
    {resources.map(resource => <div className="sb-mini-row" key={resource.id}>
      <span className="sb-mini-name">{resource.name}</span>
      <div className="sb-mini-track">
        {data.filter(block => block.r === resource.id).map((block, index) => {
          const left = ((block.s - WINDOW_START) / WINDOW_HOURS) * 100;
          const width = ((block.e - block.s) / WINDOW_HOURS) * 100;
          return <div key={`${resource.id}-${index}`} className={`sb-mini-block is-${block.k || 'planned'}`} style={{left: `${left}%`, width: `${width}%`}} title={`${block.o} · ${block.s}:00–${block.e}:00`}>
            {width > 11 && <span>{block.o}</span>}
          </div>;
        })}
        <span className="sb-mini-now" aria-hidden="true"/>
      </div>
    </div>)}
  </div>;
}
