// @ts-nocheck — 视觉稿移植（九十节）
import React,{useState} from 'react';

const stages=[
 ['核对并保存候选','报表定义维护岗','核对完整声明、查询参数、列用途和模板父材料。数据集先保存，模板再绑定本会话原件。保存只产生本地候选。'],
 ['交接登记材料','公共平台维护岗','交付实际草稿类型、Schema、查询及解析器登记原件。参数结构正确不等查询已登记；接收交接不等登记完成。'],
 ['独立核验与批准','获权审阅及独立批准职责','核对象、版本、依赖、字段用途和完整原件；批准须来自实际授权与批准结果，不能以候选保存记录代替。'],
 ['正式发布定义','获权发布职责','按准确命令分别发布数据集与模板，保实际版本、摘要与原回执。当前本地候选没有正式发布能力。'],
 ['封存、生成与出具','获权薪资核对及输出职责','重新核当前读取范围，固定参数与来源后封存；生成任务、完整文件、下载和打印各核实际结果与当前资格。排队不等文件就绪。'],
];
export default function PayrollReportDefinitionTaskGuide({view}) {
 const [step,setStep]=useState(0),readable=view?.kind==='readable';
 const candidates=readable?view.candidates:[],unknown=readable&&view.attempts.some(a=>a.status==='unknown');
 const dataset=candidates.some(c=>c.kind==='dataset'),template=candidates.some(c=>c.kind==='template');
 return <section aria-label="工资核对完整任务路线"><h3>这件事怎样办成</h3><p>最终目标是按获权范围取得可核对的工资结果与合规出具材料。本页先办理本地定义候选，后继步骤仍需各自真实结果。</p>
  <p role="status">{!readable?'当前不读取本会话候选进度。':unknown?'当前保存结果未知：先在保存记录按原请求号查询。':template?'本会话已保存模板候选；正式登记及后继尚未完成。':dataset?'本会话已保存数据集候选，下一步核对模板材料。':'本会话尚未保存候选，从完整声明核对开始。'}</p>
  <div className="definition-controls" aria-label="查看路线步骤">{stages.map(([name],i)=><button key={name} aria-pressed={step===i} onClick={()=>setStep(i)}>{i+1}. {name}</button>)}</div>
  <div aria-label="所选步骤说明"><h4>{stages[step][0]}</h4><p>责任：{stages[step][1]}</p><p>{stages[step][2]}</p>{step>0&&<p>本页没有该步骤的正式办理入口。请先核对缺项，再交接给对应获权职责；查看路线不会产生批准、发布或业务结果。</p>}</div>
  <details><summary>缺材料时交给谁</summary><ul><li>缺工资原行或历史责任父：交薪资核对岗核原行与归属，欠源保持未知，不填零。</li><li>缺原付款分配：交薪资与资金核对岗核原分配，不能据当前余额补历史已付。</li><li>缺查询、Schema或草稿类型登记：交公共平台维护岗提供实际原件，不能将旧工资列表改名替用。</li></ul></details>
  <details><summary>跨端与返回原任务</summary><p>桌面、Web、移动、触摸、管理端和设备同步须分别核准确渠道及当前权限。移动或触摸不默认获得完整工资、发布或银行权限；管理端仅获权聚合，不能把可见子集当企业总额。</p><p>接力保原对象、范围、版本、截止与未完责任；接收方重新核读权。结果未知保原请求号只查原结果，返回时保未提交输入。当前尚未验证跨端接力，不能以缩窄窗口代替。</p></details>
 </section>;
}
