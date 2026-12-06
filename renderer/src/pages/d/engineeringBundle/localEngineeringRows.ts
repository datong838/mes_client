// @ts-nocheck — 视觉稿移植
import {isCalendarDate,isOffsetDateTime} from '../../../components/visualShared/calendarTime';
import {engineeringCanonical as canonical,engineeringDigest as digest} from './localEngineeringCodec';
import tables from './localEngineeringRowCatalog.json' with {type:'json'};
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
// Full columns are verified before encoding; compound/semantic references must
// additionally resolve through the private producer. These are local row bytes,
// not a SQL execution or a claim that global registry entries have been issued.
export function engineeringRowErrors(table,row){const def=tables.tables[table];if(!def||!row||typeof row!=='object'||Array.isArray(row))return ['unknown_table_or_row'];const errors=[];
 if(Object.keys(row).length!==def.columns.length||Object.keys(row).some(k=>!def.columns.some(c=>c.name===k)))errors.push('complete_columns_required');
 for(const c of def.columns){const v=row[c.name];if(v===null){if(!c.nullable)errors.push(c.name+':not_null');continue;}const t=c.type;let valid=true;if(t==='uuid')valid=uuid(v);else if(t==='bigint')valid=typeof v==='string'&&/^-?(?:0|[1-9][0-9]*)$/.test(v)&&BigInt(v)>=-9223372036854775808n&&BigInt(v)<=9223372036854775807n;else if(t==='integer')valid=Number.isSafeInteger(v)&&v>=-2147483648&&v<=2147483647;else if(t==='timestamptz')valid=isOffsetDateTime(v);else if(t==='date')valid=isCalendarDate(v);else if(t==='text')valid=typeof v==='string';else if(t==='jsonb')valid=v!==null&&typeof v==='object'&&!Array.isArray(v);else if(/^varchar\(\d+\)$/.test(t))valid=typeof v==='string'&&[...v].length<=Number(t.match(/\d+/)[0]);else valid=false;if(!valid)errors.push(c.name+':'+t);}
 return errors;
}
export function encodeEngineeringRow(table,row){const errors=engineeringRowErrors(table,row);if(errors.length)throw Error(table+':'+errors.join(','));const canonicalRowBytes=canonical(row);return {table,modelPointer:tables.tables[table].modelPointer,canonicalRowBytes,rowDigest:digest(row)};}
export function localEngineeringSchemaRow({id,tenantId,actorId,at,code,schema,manifest}){const row={id,tenant_id:tenantId,created_at:at,created_by:actorId,schema_code:code,schema_digest:digest(schema),dialect:'json-schema-2020-12',schema_document:structuredClone(schema),publisher_manifest_digest:digest(manifest),validation_status:'validated',published_at:at,lifecycle_version:'1'};encodeEngineeringRow('contract_schema_revision',row);return row;}
