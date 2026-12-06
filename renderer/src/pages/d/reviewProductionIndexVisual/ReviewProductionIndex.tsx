// @ts-nocheck — 视觉稿移植（九十五节）
import React from 'react';
import BusinessDirectory from '../../../components/visualShared/BusinessDirectory';

const entries=[
 {id:'sales',name:'销售与客户需求',description:'查看客户需求、报价和订单交付对照。',href:'#sales-review-overview',action:'查看销售页面'},
 {id:'engineering',name:'产品与工程',description:'查看产品规格、图纸和工程资料跟进。',href:'#engineering-journey',action:'查看工程跟进'},
 {id:'planning',name:'计划与排程',description:'查看物料准备、排程和派工安排。',href:'#planning-journey',action:'查看计划跟进'},
 {id:'production',name:'生产现场',description:'查看生产单、现场作业和报工环节。',href:'#production-journey',action:'查看生产跟进'},
 {id:'quality',name:'质量与检验',description:'查看来料检验、质量处置和后续跟进。',href:'#quality-journey',action:'查看质量跟进'},
 {id:'purchase',name:'采购与到货',description:'查看采购申请、订单和到货进度。',href:'#purchase-journey',action:'查看采购跟进'},
 {id:'subcontract',name:'委外加工',description:'查看委外发出、加工和分次回收。',href:'#subcontract-journey',action:'查看委外跟进'},
 {id:'warehouse',name:'库存与交付',description:'查看库存、盘点、发货和运输。',href:'#warehouse-journey',action:'查看仓储跟进'},
];

export default function ReviewProductionIndex({onBack}){
 return <BusinessDirectory eyebrow="业务浏览 / 业务页面" title="业务页面入口" description="按业务领域打开现有代表页面。" note="以下为当前可查看的代表性业务对照，不表示该领域的全部页面或业务能力已完成。各工作区资料独立，进入后请重新选择单据。" entries={entries} searchPlaceholder="例如：采购、质量、仓储" backLabel="返回浏览入口" onBack={onBack}/>;
}
