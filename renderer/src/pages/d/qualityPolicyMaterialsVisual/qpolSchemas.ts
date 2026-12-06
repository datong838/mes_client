// @ts-nocheck — 视觉稿移植（九十一节）
import source from'./schemaCatalog.json';import{schemaIssues as shapeIssues}from '../ruleDraftsVisual/ruleSchema';import{freeze,clone,assertJsonValue}from './qpolCodec';
export const CATALOG=freeze(clone(source.entries));
export const contract=(family,phase)=>CATALOG.find(x=>x.family===family&&x.phase===phase);
export function schemaIssues(schema,value){try{assertJsonValue(value);return shapeIssues(schema,value);}catch(e){return[{path:'',code:'JSON_VALUE',message:e.message}];}}
