// @ts-nocheck — 视觉稿移植
// A status hint only: this does not grant authority or change a business result.
export function profileNextResponsibility(c){
 if(c.unknown)return '下一责任：由具备读取权限的原办理岗位按原请求号核对本次结果；结果未明前不要换键重办。';
 if(c.formal)return '下一责任：路线设计岗按新用途核对并选用本固定清单；已有路线保留原引用。';
 if(c.draft?.state==='submitted'){
  const pending=(c.partialSteps||[]).filter(step=>step.decision==='pending').map(step=>step.reviewer).filter(Boolean);
  return pending.length?`下一责任：${pending.join('、')}${pending.length>1?'分别':''}核对来源及本步骤权限后办理审核。`:'下一责任：核对本稿独立审核状态，审核完成后再检查发布条件。';
 }
 if(c.draft?.state==='approved'){
  if(c.currentAuthority?.publisher===false)return '下一责任：发布职责当前不可用；由有权发布岗位核对原批准和当前条件，本页不能恢复授权。';
  const now=Date.parse(c.now),ends=[c.report?.expiresAt,c.dependency?.expiresAt,c.approval?.expiresAt].map(Date.parse);
  if(Number.isFinite(now)&&ends.some(end=>Number.isFinite(end)&&now>=end))return '下一责任：原审核或依赖已到期；保留原审核记录，重新核对当前依据并办理所需审核。';
  return '下一责任：发布岗位核对本稿批准、来源及当前许可后办理发布。';
 }
 if(c.draft?.state==='draft'){
  if(c.currentAuthority?.author===false)return '下一责任：编制职责当前不可用；由有权编制岗位继续处理，本页不能恢复授权。';
  if((c.partialSteps||[]).some(step=>step.decision==='returned'))return '下一责任：工程编制岗核对退回意见，修改并保存后按本稿政策重新送审。';
  return '下一责任：工程编制岗核对并送审本稿；独立审核按本稿政策分别办理。';
 }
 if(c.currentAuthority?.author===false)return '下一责任：编制职责当前不可用；由有权编制岗位继续处理，本页不能恢复授权。';
 return '下一责任：工程编制岗补齐正文和来源，保存草稿后再送独立审核。';
}
