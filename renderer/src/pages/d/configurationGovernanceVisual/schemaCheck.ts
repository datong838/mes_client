// @ts-nocheck — 视觉稿移植（九十一节）
// Finite original-shape checker. No remote refs or executable content; not a full JSON Schema engine.
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function shapeIssues(schema,value,path='$'){
 if(schema===true)return[];if(schema===false)return[path+' 不允许该值'];let e=[];
 if(schema.oneOf){const pass=schema.oneOf.filter(x=>!shapeIssues(x,value,path).length);if(pass.length!==1)e.push(path+' 未匹配唯一原分支');}
 if(schema.anyOf&&!schema.anyOf.some(x=>!shapeIssues(x,value,path).length))e.push(path+' 不符合原可选类型');
 if(schema.allOf)for(const s of schema.allOf)e.push(...shapeIssues(s,value,path));
 if(schema.if&&!shapeIssues(schema.if,value,path).length&&schema.then)e.push(...shapeIssues(schema.then,value,path));else if(schema.if&&shapeIssues(schema.if,value,path).length&&schema.else)e.push(...shapeIssues(schema.else,value,path));
 if(schema.not&&!shapeIssues(schema.not,value,path).length)e.push(path+' 命中原禁止条件');
 if('const'in schema&&!same(value,schema.const))e.push(path+' 与原固定值不符');if(schema.enum&&!schema.enum.some(x=>same(x,value)))e.push(path+' 不在原枚举');
 const type=Array.isArray(value)?'array':value===null?'null':typeof value==='number'&&Number.isInteger(value)?'integer':typeof value==='object'?'object':typeof value;
 if(schema.type&&!([schema.type].flat().includes(type)||(type==='integer'&&[schema.type].flat().includes('number'))))return [...e,path+' 类型不符'];
 if(type==='object'){for(const k of schema.required||[])if(!(k in value))e.push(path+'.'+k+' 缺必需字段');if(schema.additionalProperties===false)for(const k of Object.keys(value))if(!schema.properties?.[k])e.push(path+'.'+k+' 非原字段');for(const[k,s]of Object.entries(schema.properties||{}))if(k in value)e.push(...shapeIssues(s,value[k],path+'.'+k));}
 if(type==='array'){if(value.length<(schema.minItems||0)||value.length>(schema.maxItems??Infinity))e.push(path+' 集合数不符');if(schema.uniqueItems&&new Set(value.map(x=>JSON.stringify(x))).size!==value.length)e.push(path+' 有重复成员');if(schema.contains){const n=value.filter(x=>!shapeIssues(schema.contains,x,path).length).length;if(n<(schema.minContains??1)||n>(schema.maxContains??Infinity))e.push(path+' 原角色成员计数不符');}if(schema.items)value.forEach((x,i)=>e.push(...shapeIssues(schema.items,x,path+'['+i+']')));}
 if(type==='string'){if(value.length<(schema.minLength||0)||value.length>(schema.maxLength??Infinity))e.push(path+' 文本长度不符');if(schema.pattern&&!new RegExp(schema.pattern).test(value))e.push(path+' 原格式不符');if(schema.format==='uuid'&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value))e.push(path+' 不是指定UUID');if(schema.format==='date'&&!/^\d{4}-\d{2}-\d{2}$/.test(value))e.push(path+' 业务日格式不符');if(schema.format==='date-time'&&!Number.isFinite(Date.parse(value)))e.push(path+' 时刻无效');}
 if(type==='integer'||type==='number'){if(value<(schema.minimum??-Infinity)||value>(schema.maximum??Infinity))e.push(path+' 数值超原边界');}
 return e;
}
