// Presentation gates only. These are current controller observations, never grants issued here.
export function reconciliationDisplayPolicy(view){
 const end=view.end??'desktop',source=view.sourceReadable===true;
 const full=['desktop','web','touch','mobile'].includes(end)&&view.restricted===false&&source;
 const summary=['management','deviceSync'].includes(end)&&view.summaryReadable===true&&source;
 const locator=source&&(full||view.locatorReadable===true);
 return Object.freeze({full,summary,locator,technical:full,desktopStartup:end==='desktop'&&view.stage==='empty'});
}
export function reconciliationStatusText(view,{stageLabel='',progress='',busy=false}={}){
 const p=reconciliationDisplayPolicy(view);
 const label=p.full?stageLabel:p.desktopStartup?'准备业务演练':p.summary?'当前仅提供获准摘要':p.locator?'当前仅提供获准操作定位':'当前用途暂无可展示资料';
 return label+((busy||view.busy===true)?' · 正在处理':'')+(p.full&&progress?' · '+progress:'');
}
