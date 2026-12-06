// @ts-nocheck — 视觉稿移植
// Read-only presentation of existing finite windows. This never grants write
// authority, refreshes a report or extends an approval. The private writer must
// independently check current sources and scope at its own commit boundary.
function phase(start,end,now){
 const from=typeof start==='string'?Date.parse(start):NaN,to=typeof end==='string'?Date.parse(end):NaN;
 if(!Number.isFinite(now)||!Number.isFinite(from)||!Number.isFinite(to)||to<=from)return 'unconfirmed';
 return now<from?'not_started':now>=to?'expired':'within_window';
}
export function engineeringBundleWindowState(view,now){
 if(!view?.readAllowed)return {report:'unconfirmed',approval:'unconfirmed',reportUsable:false};
 const report=view.validation?phase(view.validation.completedAt,view.validation.expiresAt,now):'absent';
 const approval=view.approvalBinding?(view.approvalBinding.state==='active'?phase(view.approvalBinding.startsAt,view.approvalBinding.expiresAt,now):'inactive'):'absent';
 return {report,approval,reportUsable:report==='within_window'&&view.validation.outcome==='passed'&&view.validation.currentlyUsable===true&&view.currentSource===true&&!view.pending};
}
