// @ts-nocheck — 视觉稿移植（九十节）
// Presentation labels only. Never amend the frozen department row or any business input.
const localDepartmentLabels={
 '19050000-0000-4000-8000-000000000021':{code:'ADMIN-A',name:'行政归口一部（演示名）'},
 '19050000-0000-4000-8000-000000000022':{code:'ADMIN-B',name:'行政归口二部（演示名）'}
};
export function departmentLabel(department){if(typeof department?.name==='string'&&department.name.trim())return department.name;const label=localDepartmentLabels[department?.id];return label&&label.code===department.code?label.name:'部门名称待核，原归口见依据';}
export const employeeStatusLabel=status=>({active:'档案在用',inactive:'档案已停用'}[status]??'档案状态待核');
export const employeeActionLabel=command=>({'master.employee.createDraft':'建立档案草稿','master.employee.reviseDraft':'完整修订草稿','master.employee.publishDraft':'发布档案身份'}[command]??'原档案动作');
export function focusPeopleSection(ref){const target=ref?.current;if(!target)return;target.scrollIntoView({block:'start',behavior:'auto'});target.focus({preventScroll:true});}
