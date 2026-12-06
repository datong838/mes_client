// @ts-nocheck — 视觉稿移植
// Explain only source-capture diagnostics returned by the current adoption attempt.
export function cohortSourceIssueLabels(result){
 if(result?.state!=='source_capture_incomplete'||!Array.isArray(result.issues))return [];
 const labels=[];let other=false;
 for(const issue of result.issues){
  const match=issue?.role==='bom'&&typeof issue.path==='string'?/^\/lines\/(0|[1-9][0-9]*)$/.exec(issue.path):null;
  if(!match||!Number.isSafeInteger(Number(match[1]))){other=true;continue;}
  const item=`用料第${Number(match[1])+1}项`;
  if(issue.state==='complete_formula_program_sources_required')labels.push(`${item}：缺少本版公式程序及适用依据的完整实际来源，请由公式和工程责任岗接续。`);
  else if(issue.state==='complete_nested_child_sources_required')labels.push(`${item}：缺少固定子清单及完整层级来源，请由工程责任岗接续。`);
  else other=true;
 }
 if(other)labels.push('其他原稿或关联依据尚未核齐，请重新查看逐稿依据清单。');
 return [...new Set(labels)];
}
