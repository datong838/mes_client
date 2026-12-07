// @ts-nocheck — 视觉稿移植（九十八节）
// AI 核对的挂载点：一般页面用静态卡点配置，
// production-journey 用会话真实进度（与页面流程条同一个函数），避免两处不一致。
// route 必须往下传：核对块靠它读写自己的台账记录，切页才认得「这一页核过没有」。
import React from 'react';
import JourneyReview from './JourneyReview.tsx';
import {journeyStuck} from './journeyStuck.ts';
import {useProductionProgress} from './productionProgress';

export default function JourneyReviewMount({route}) {
  const config = journeyStuck[route];
  // hook 必须无条件调用（hooks 规则），非生产页读了也不用
  const progress = useProductionProgress();
  if (!config) return null;

  if (route !== 'production-journey') return <JourneyReview {...config} route={route}/>;

  const item = progress.stuck
    ? {
      chain: '生产执行链',
      role: '现场班组',
      scope: `${progress.order} · 100 支 · 按本会话进度`,
      stuck: {...progress.stuck, blocker: progress.note.replace('按本会话进度：', ''), missing: `「${progress.next.name}」的办理结果`},
      next: progress.next,
    }
    : {
      chain: '生产执行链',
      role: '现场班组',
      scope: `${progress.order} · 100 支 · 按本会话进度`,
      stuck: {name: '生产报工', state: '已提交', owner: '现场班组', blocker: '本页 4 个环节已走完，检验任务已打开待执行', missing: '检验执行与判定结论'},
      next: progress.next,
    };
  return <JourneyReview {...item} route={route}/>;
}
