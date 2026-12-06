// @ts-nocheck — 视觉稿移植（九十节）
import React from 'react';
function stageText(transfer){
 if(transfer.committed||transfer.status==='committed')return ['正式修订已保存','请按这份具体修订办理独立审阅与发布。已有修订继续保留，不要再次提交同一文件。','saved'];
 if(transfer.status==='failed')return ['本次上传已终止','终止记录和已有文档修订保留。当前任务不再等待安全检查后保存；需要再次上传时，另核新的上传任务。','stopped'];
 if(transfer.status==='expired')return ['本次上传窗口已到期','不能沿过期的未提交上传继续保存修订。请交文控核对后续办理；已形成的正式修订另按原记录处理。','stopped'];
 if(!transfer.context)return ['历史上传资料缺项','缺少上传会话原记录，不能补作当前接收完成或安全检查通过。请保留历史，交文控核对。','attention'];
 if(transfer.scan==='quarantined')return ['当前文件已隔离','不能保存为正式修订。请先交负责安全检查的人员核对原记录。','attention'];
 if(transfer.status==='verified'&&transfer.scan==='clean')return ['安全检查通过，待保存修订','请核对原文件、归属文档及当前保存条件。保存修订后仍须独立审阅与发布。','ready'];
 if(transfer.status==='verified')return ['文件接收已确认，安全检查尚未通过','请先核对安全检查原记录，不能仅据接收完成保存正式修订。','waiting'];
 if(transfer.status==='staged'&&!transfer.ack)return ['上传任务已建立，待接收记录','当前接收记录尚未齐全，暂不能确认接收完成，也没有正式文档修订。','waiting'];
 if(transfer.status==='staged')return ['已有接收记录，待确认','请核对本次文件的实际接收记录，再确认接收完成。之后仍须安全检查。','waiting'];
 return ['请核对当前上传记录','以当前文件、接收记录和安全检查结果确定下一步，旧回执不代当前办理条件。','waiting'];
}
export default function UploadStageNotice({transfer,alreadyStaged,pending}){
 const [title,text,tone]=pending?['本次办理结果待确认','请先查询这一次原办理，暂不重复建立上传、确认接收、保存修订或取消。','waiting']:stageText(transfer);
 return <div className={`docrev-upload-stage docrev-upload-stage-${tone}`} role="status"><strong>{title}</strong><p>{text}</p>{alreadyStaged&&<small>此文件已有上传任务，请沿原任务核对结果，避免重复建立。</small>}</div>;
}
