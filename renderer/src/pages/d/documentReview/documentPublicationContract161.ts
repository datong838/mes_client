// @ts-nocheck — 视觉稿移植（八十四节）
import Ajv from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import catalog from './documentPublicationContracts161.json';
import publicationBody from '../../../../../../docs/system/新MES系统设计/全波次设计附件/U21完整契约/content420/contracts/publication.body.schema.json';
function freeze(value){if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}return value;}freeze(catalog);
const ajv=new Ajv({strict:false,allErrors:true,coerceTypes:false,useDefaults:false,removeAdditional:false});addFormats(ajv);
for(const resource of catalog.resources)ajv.addSchema(resource.schema,resource.uri);
ajv.addSchema(publicationBody,publicationBody.$id);
const bodyValidator=ajv.getSchema(publicationBody.$id);
export function validateDocumentPublicationBody161(value){const valid=bodyValidator(value);return {valid,errors:valid?[]:structuredClone(bodyValidator.errors),scope:'body shape only; no registration, source, approval or publication'};}
const validators=new Map();
for(const [code,entry]of Object.entries(catalog.commands))for(const [role,uri]of Object.entries(entry.roles)){const validate=ajv.getSchema(uri);if(!validate)throw Error('所选文件发布合同闭包未能编译：'+uri);validators.set(code+':'+role,validate);}
export const documentPublicationCommands161=Object.freeze(Object.keys(catalog.commands));
export function getDocumentPublicationContract161(code,role){
 if(!Object.hasOwn(catalog.commands,code)||!Object.hasOwn(catalog.commands[code].roles,role))throw Error('非本批准确选择的文件发布动作或角色');
 const uri=catalog.commands[code].roles[role],resource=catalog.resources.find(item=>item.uri===uri);
 return {commandCode:code,role,uri,unitKey:catalog.commands[code].unitKey,actionVariantKey:catalog.commands[code].actionVariantKey,selectionPointer:catalog.commands[code].selectionPointer,resource,scope:catalog.scope};
}
/** JSON Schema shape only. A well-shaped DocRef/UUID is not an issued source,
 * IAM vector, scan, frozen approval or permission to execute publication. */
export function validateDocumentPublicationContract161(code,role,value){
 const contract=getDocumentPublicationContract161(code,role),validate=validators.get(code+':'+role),valid=validate(value);
 return {valid,commandCode:code,role,schemaUri:contract.uri,errors:valid?[]:structuredClone(validate.errors),instanceShapeValidated:!!valid,sourceCompletenessAsserted:false,authorizationEstablished:false,scanEstablished:false,approvalCreated:false,publicationCreated:false};
}
export const documentPublicationContractInfo161=Object.freeze({profile:catalog.profile,commandCount:Object.keys(catalog.commands).length,roleCount:[...validators].length,resourceCount:catalog.resources.length,sources:catalog.sources,registered:false});
