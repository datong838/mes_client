// @ts-nocheck — 视觉稿移植（八十八节）
import {readPublishedStandard} from '../inspectionPhysical/publishedStandardInspectionModel';
import {readMethodStandardVisualSource} from '../inspectionStandards/methodStandardVisualSource';
import {readStandardResultSource} from '../inspectionPhysical/standardTaskResultModel';

// Shared read path: the recipient checks the same live producer snapshots and original reader.
export function readSameResultDispositionSource(offer,{producer,sampling,preparation,standard}){
  if(!offer?.simulation||offer.profile!=='quality.same-result.disposition.offer.1')throw Error('尚无本批结果交接');
  const p=producer?.case,r=p?.publication,t=preparation?.case?.task;
  if(!r||p.stage!=='published'||p.pending||p.scene!=='ready'||p.invalidated||r.id!==offer.resultId||r.taskId!==offer.taskId||r.resultState!=='rejected'||!t||t.id!==r.taskId)throw Error('本次不通过原结果待核、读取受限或已不能新消费');
  const current=readPublishedStandard(offer.upstream,standard,readMethodStandardVisualSource(offer.upstream.upstreamHandoff));
  const raw=readStandardResultSource(t,sampling?.case,current);
  if(raw.sourceDigest!==r.sourceDigest||raw.rawId!==r.rawId)throw Error('原测量与本批结果来源已变化，先处理原任务');
  return {task:t,result:r};
}
