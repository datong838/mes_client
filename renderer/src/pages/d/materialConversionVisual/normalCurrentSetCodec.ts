// @ts-nocheck — 视觉稿移植（八十六节）
import {sha256} from '../../../components/visualShared/localDigest';
import {normalCurrentCodecDescriptor,normalCurrentTableDescriptor,decodeNormalCurrentRows} from './normalCurrentCodec';

// New local byte protocol, explicitly not a re-issue of the 407/465 historical digest.
export const NORMAL_SET_CODEC='q4.normal-current-canonical.local.1';
const schemaCode='q4.normal-source-set.local.1',encoder=new TextEncoder(),copy=x=>structuredClone(x),bytes=x=>encoder.encode(x).length;
const maxDocumentBytes=1024*1024,maxSetBytes=16*1024*1024,maxSetRows=1000000;
const unicode=x=>!x.includes('\0')&&[...x].every(c=>c.codePointAt(0)<0xd800||c.codePointAt(0)>0xdfff);
const lp=(tag,text)=>tag+bytes(text)+':'+text;
const closed=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===[...keys].sort().join(',');
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(x),digest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
function compareBytes(a,b){const x=encoder.encode(a),y=encoder.encode(b);for(let i=0;i<Math.min(x.length,y.length);i++)if(x[i]!==y[i])return x[i]<y[i]?-1:1;return Math.sign(x.length-y.length);}
function decimalText(value){
  const m=/^(-?)(0|[1-9][0-9]*)(?:\.([0-9]+))?(?:[eE]([+-]?[0-9]+))?$/.exec(value);if(!m)throw Error('invalid exact number');
  const exponent=BigInt(m[4]||'0');if(exponent>10000n||exponent< -10000n)throw Error('exact JSON number exceeds local expansion budget');
  let digits=m[2]+(m[3]||''),point=m[2].length+Number(exponent);while(digits.startsWith('0')&&digits.length>1){digits=digits.slice(1);point--;}
  if(/^0+$/.test(digits))return'0';let result=point<=0?'0.'+'0'.repeat(-point)+digits:point>=digits.length?digits+'0'.repeat(point-digits.length):digits.slice(0,point)+'.'+digits.slice(point);
  if(result.includes('.'))result=result.replace(/0+$/,'').replace(/\.$/,'');return(m[1]||'')+result;
}

// Lexical tree retains JSON numbers before JS can round them. Duplicate decoded keys reject.
function parse(text){
  if(typeof text!=='string'||bytes(text)>maxDocumentBytes)throw Error('document byte budget exceeded');let at=0,depth=0;
  const ws=()=>{while(/[\x20\t\n\r]/.test(text[at]||'!'))at++;};
  function string(){const start=at++;while(at<text.length){const c=text[at++];if(c==='\\'){at++;continue;}if(c==='"'){const value=JSON.parse(text.slice(start,at));if(!unicode(value))throw Error('invalid PostgreSQL UTF8 text');return value;}}throw Error('unterminated JSON string');}
  function node(){ws();if(++depth>100)throw Error('JSON nesting budget exceeded');let result,c=text[at];
    if(c==='"')result={kind:'string',value:string()};
    else if(c==='{'||c==='['){const object=c==='{',end=object?'}':']';at++;const entries=[],seen=new Set();ws();if(text[at]!==end)while(true){ws();let key;if(object){if(text[at]!=='"')throw Error('object key required');key=string();if(seen.has(key))throw Error('duplicate decoded JSON key');seen.add(key);ws();if(text[at++]!==':')throw Error('colon required');}const value=node();entries.push(object?[key,value]:value);ws();if(text[at]===end)break;if(text[at++]!==',')throw Error('comma required');}if(text[at++]!==end)throw Error('closing delimiter required');result={kind:object?'object':'array',entries};}
    else if(text.slice(at,at+4)==='null'){at+=4;result={kind:'null'};}
    else if(text.slice(at,at+4)==='true'){at+=4;result={kind:'boolean',value:true};}
    else if(text.slice(at,at+5)==='false'){at+=5;result={kind:'boolean',value:false};}
    else{const n=/-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/.exec(text.slice(at));if(!n||n.index!==0)throw Error('JSON value required');at+=n[0].length;result={kind:'number',lexeme:n[0]};decimalText(n[0]);}
    depth--;return result;
  }
  const tree=node();ws();if(at!==text.length)throw Error('trailing JSON bytes');return tree;
}
function jsonText(n){if(n.kind==='null')return'null';if(n.kind==='string')return JSON.stringify(n.value);if(n.kind==='boolean')return n.value?'true':'false';if(n.kind==='number')return decimalText(n.lexeme);if(n.kind==='array')return'['+n.entries.map(jsonText).join(',')+']';return'{'+[...n.entries].sort((a,b)=>compareBytes(a[0],b[0])).map(([k,v])=>JSON.stringify(k)+':'+jsonText(v)).join(',')+'}';}
function jsValue(n){if(n.kind==='null')return null;if(n.kind==='string'||n.kind==='boolean')return n.value;if(n.kind==='number'){const value=Number(n.lexeme);if(!Number.isFinite(value))throw Error('number needs a wider lexical SQL JSON view; no finite placeholder');return value;}if(n.kind==='array')return n.entries.map(jsValue);return Object.fromEntries(n.entries.map(([k,v])=>[k,jsValue(v)]));}
function utcMicro(value){const tail=(/\.(\d+)/.exec(value)?.[1]||'').padEnd(6,'0');return BigInt(Date.parse(value))*1000n+BigInt(tail.slice(3,6));}
function utcText(value){const micro=utcMicro(value),seconds=micro>=0n?micro/1000000n:(micro-999999n)/1000000n,fraction=micro-seconds*1000000n;return new Date(Number(seconds*1000n)).toISOString().replace(/\.\d{3}Z$/,'.'+fraction.toString().padStart(6,'0')+'Z');}
function cell(column,node){if(node.kind==='null')return lp('N','');const value=jsValue(node),type=column.type;if(type==='uuid')return lp('U',value.toLowerCase());if(type==='boolean')return lp('B',value?'true':'false');if(type==='integer'||type==='bigint')return lp('I',BigInt(value).toString());if(type.startsWith('numeric('))return lp('D',decimalText(value));if(type==='timestamptz')return lp('T',utcText(value));if(type==='jsonb')return lp('J',jsonText(node));return lp('S',value);}
const descriptor=normalCurrentCodecDescriptor(),layout=Object.fromEntries(descriptor.tableNames.sort(compareBytes).map(name=>{const t=normalCurrentTableDescriptor(name);return[name,{columns:t.columns.map(c=>({name:c.name,type:c.type,nullable:c.nullable})),primaryKey:t.primaryKey}];}));
const layoutDigest=sha256(jsonText(parse(JSON.stringify(layout))));
export function normalCurrentSetCodecDescriptor(){return copy({edition:NORMAL_SET_CODEC,schemaCode,modelSha256:descriptor.sources.current.sha256,layoutDigest,tableNames:descriptor.tableNames,groups:descriptor.groups,budgets:{maxDocumentBytes,maxSetBytes,maxSetRows,maxParts:1000},rules:{columnOrder:'actual current model order',rowOrder:'actual composite PK, UUID normalized and timestamp UTC microseconds',cell:'tag + UTF8 byte length + colon + canonical value',rowDigest:'SHA256 concatenated typed cells',setDigest:'SHA256 length-prefixed schema/algorithm/model/layout/table/count plus ordered row digests',json:'duplicate keys rejected; exact decimal numeric lexemes; UTF8 key order; array order retained',date:'S with exact calendar date',boolean:'B true or false',null:'N0:',historical407Compatibility:false},admission:false});}
function compareRows(table,a,b){for(const key of table.primaryKey){const c=table.columns.find(c=>c.name===key),x=a.view[key],y=b.view[key];let result;if(c.type==='uuid')result=compareBytes(x.toLowerCase(),y.toLowerCase());else if(c.type==='bigint'||c.type==='integer')result=BigInt(x)<BigInt(y)?-1:BigInt(x)>BigInt(y)?1:0;else if(c.type==='timestamptz')result=utcMicro(x)<utcMicro(y)?-1:utcMicro(x)>utcMicro(y)?1:0;else result=compareBytes(x,y);if(result)return result;}return 0;}
function rowsFromText(table,text,context){const tree=parse(text);if(tree.kind!=='array')throw Error('rows document must be a JSON array');if(tree.entries.length>1000)throw Error('one portion exceeds 1000 rows');const views=tree.entries.map(jsValue),checked=decodeNormalCurrentRows(table,views,context);if(checked.state!=='current_row_shape_checked')throw Error(checked.errors.join('; '));return tree.entries.map((node,i)=>({node,view:views[i]}));}
function encode(tableName,rows){const table=normalCurrentTableDescriptor(tableName);if(!table)throw Error('outside fixed table vocabulary');if(rows.length>maxSetRows)throw Error('set row budget exceeded');rows.sort((a,b)=>compareRows(table,a,b));for(let i=1;i<rows.length;i++)if(compareRows(table,rows[i-1],rows[i])===0)throw Error('duplicate composite PK across portions');const rowDigests=rows.map(row=>{const fields=new Map(row.node.entries);return sha256(table.columns.map(c=>cell(c,fields.get(c.name))).join(''));});const header=lp('S',schemaCode)+lp('S',NORMAL_SET_CODEC)+lp('S',descriptor.sources.current.sha256)+lp('S',layoutDigest)+lp('S',tableName)+lp('I',String(rows.length));const stream=header+rowDigests.map(d=>lp('S',d)).join('');return{state:'current_set_bytes_checked',table:tableName,totalCount:String(rows.length),modelSha256:descriptor.sources.current.sha256,layoutDigest,algorithm:NORMAL_SET_CODEC,setDigest:sha256(stream),rowDigests,canonicalStream:stream,orderedIdentities:rows.map(row=>Object.fromEntries(table.primaryKey.map(k=>[k,row.view[k]]))),meaning:'new local byte protocol only; not query completeness, compatibility or permission',admission:false};}
export function encodeNormalCurrentSet(table,rowsJSON,context){try{return encode(table,rowsFromText(table,rowsJSON,context));}catch(error){return{state:'incomplete',errors:[error.message],setDigest:null,admission:false};}}

// This checks transport bytes/ordering/count only. Matching hashes never establish issuer trust.
export function inspectNormalCurrentSourceSet(set,expected){try{
  if(!closed(expected,['captureId','readViewId','tenantId'])||![expected.captureId,expected.readViewId,expected.tenantId].every(uuid))throw Error('exact capture/readView/tenant context required');
  if(!closed(set,['table','totalCount','setDigest','representation'])||!normalCurrentTableDescriptor(set.table)||!/^\d+$/.test(set.totalCount)||typeof set.totalCount!=='string'||!digest(set.setDigest))throw Error('invalid exact local source set');
  const rep=set.representation,parts=[];let totalBytes=0;
  if(rep?.kind==='inline'){if(!closed(rep,['kind','rowsJSON']))throw Error('inline and chunks are exclusive');parts.push(rep.rowsJSON);}
  else if(rep?.kind==='chunks'){
    if(!closed(rep,['kind','chunks'])||!Array.isArray(rep.chunks)||rep.chunks.length<1||rep.chunks.length>1000)throw Error('1–1000 exact chunks required');
    for(let i=0;i<rep.chunks.length;i++){const p=rep.chunks[i];if(!closed(p,['ordinal','captureId','readViewId','tenantId','modelSha256','layoutDigest','table','rowsJSON','contentDigest'])||p.ordinal!==String(i)||p.table!==set.table||p.captureId!==expected.captureId||p.readViewId!==expected.readViewId||p.tenantId.toLowerCase()!==expected.tenantId.toLowerCase()||p.modelSha256!==descriptor.sources.current.sha256||p.layoutDigest!==layoutDigest||typeof p.rowsJSON!=='string'||!digest(p.contentDigest)||sha256(p.rowsJSON)!==p.contentDigest)throw Error('chunk gap, foreign frame, wrong type or changed original bytes');parts.push(p.rowsJSON);}
  }else throw Error('unknown representation');
  const rows=[],table=normalCurrentTableDescriptor(set.table);for(const text of parts){if(typeof text!=='string')throw Error('original rows JSON bytes required');totalBytes+=bytes(text);if(totalBytes>maxSetBytes)throw Error('aggregate byte budget exceeded');const next=rowsFromText(set.table,text,{tenantId:expected.tenantId});for(let i=1;i<next.length;i++)if(compareRows(table,next[i-1],next[i])>=0)throw Error('portion must be strictly sorted by actual composite PK');if(rows.length&&next.length&&compareRows(table,rows[rows.length-1],next[0])>=0)throw Error('chunk boundary is not strictly increasing');rows.push(...next);}
  const result=encode(set.table,rows);if(result.totalCount!==set.totalCount||result.setDigest!==set.setDigest)throw Error('whole set count or digest mismatch');return{...result,transportChecked:true,partCount:parts.length,frame:copy(expected),issuerChecked:false,queryComplete:false};
}catch(error){return{state:'incomplete',errors:[error.message],setDigest:null,admission:false};}}
export function inspectNormalCurrentCaptureSets(sourceSets,expected){
  const names=descriptor.tableNames;if(!closed(sourceSets,names))return{state:'incomplete',errors:['exact fixed 72 source sets required; missing is not known empty'],groups:null,admission:false};
  const checked={},errors=[];for(const name of names){if(sourceSets[name]?.table!==name){errors.push(name+': table alias mismatch');continue;}const result=inspectNormalCurrentSourceSet(sourceSets[name],expected);if(result.state!=='current_set_bytes_checked')errors.push(name+': '+result.errors.join('; '));else checked[name]={table:name,totalCount:result.totalCount,setDigest:result.setDigest};}
  if(errors.length)return{state:'incomplete',errors,groups:null,admission:false};
  const groups={};for(const [group,members] of Object.entries(descriptor.groups)){const unique=[...new Set(members)].sort(compareBytes);const stream=lp('S',schemaCode)+lp('S',NORMAL_SET_CODEC)+lp('S',layoutDigest)+lp('S',group)+unique.map(name=>lp('S',name)+lp('I',checked[name].totalCount)+lp('S',checked[name].setDigest)).join('');groups[group]={state:'transport_checked',memberSetsDigest:sha256(stream),members:unique.map(name=>copy(checked[name])),completePredicateEvidence:null};}
  return{state:'capture_transport_checked',modelSha256:descriptor.sources.current.sha256,layoutDigest,algorithm:NORMAL_SET_CODEC,sets:checked,groups,frame:copy(expected),issuerChecked:false,queryComplete:false,admission:false};
}
