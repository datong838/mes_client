// @ts-nocheck — 视觉稿移植
import {captureLocalEngineeringMethodTaskMaterialFence,readLocalEngineeringMethodTaskMaterials} from './localEngineeringMethodTaskReads';
import {captureQualityMethodCohortFence,readQualityMethodCohortInput} from './qualityMethodMaterials';
import {localEngineeringQualityUsesMaterialReader} from './localEngineeringQuality';
import {engineeringCanonical as canonical,engineeringDigest as digest} from './localEngineeringCodec';
const readers=new WeakMap(),copy=x=>structuredClone(x),same=(a,b)=>canonical(a)===canonical(b);
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
function read(p){
 const native=readLocalEngineeringMethodTaskMaterials(p.task),quality=readQualityMethodCohortInput(p.qualityReader);
 if(!native?.current||!quality?.materials.current||native.issuer.tenantId!==quality.materials.issuer.tenantId||!['specDraft','routeDraft','bomDraft'].every(key=>same(native.origin[key],quality.materials.origin[key])))return null;
 const documents=[...native.documents.filter(d=>d.kind.startsWith('native_')),...quality.materials.documents];
 const ids=new Set();for(const d of documents){if(ids.has(d.revisionId))return null;ids.add(d.revisionId);}
 const frame={native:native.frame,nativeAuthority:native.authorityEpoch,nativeRole:native.roleEpoch,quality:quality.frame,documentDigests:documents.map(d=>[d.revisionId,d.contentDigest,d.control])};
 return {profile:'engineering.cohort-mixed-materials.local.1',origin:native.origin,documents,current:true,frame,authorityEpoch:native.authorityEpoch,roleEpoch:native.roleEpoch,registry:native.registry,issuer:native.issuer,qualityAdmission:quality,originalNativeQualification:false,enterpriseIssued:false};
}
export function createLocalEngineeringCohortMaterialReader(task,qualityReader){const p={task,qualityReader};if(!read(p))return {ok:false,state:'current_same_parent_materials_required'};const reader=Object.freeze({kind:'local_engineering_cohort_mixed_material_reader'});readers.set(reader,p);return {ok:true,reader};}
export function localEngineeringCohortMaterialsMatchQuality(reader,qualityOwner){const p=readers.get(reader);return p?localEngineeringQualityUsesMaterialReader(qualityOwner,p.qualityReader):null;}
export function readLocalEngineeringCohortMaterials(reader){
 const p=readers.get(reader);if(!p)return null;if(p.cache?.nativeFence()&&p.cache.qualityFence())return p.cache.snapshot;
 const nativeFence=captureLocalEngineeringMethodTaskMaterialFence(p.task),qualityFence=captureQualityMethodCohortFence(p.qualityReader);if(!nativeFence||!qualityFence)return null;
 const observed=read(p);if(!observed||!nativeFence()||!qualityFence())return null;const snapshot=freeze(observed);if(!nativeFence()||!qualityFence())return null;
 p.cache={nativeFence,qualityFence,snapshot};return snapshot;
}

// Minted only from the actual branded composite reader and both producer gates.
export function captureLocalEngineeringCohortMaterialFence(reader){const p=readers.get(reader);if(!p)return null;const native=captureLocalEngineeringMethodTaskMaterialFence(p.task),quality=captureQualityMethodCohortFence(p.qualityReader);if(!native||!quality)return null;return ()=>readers.get(reader)===p&&native()&&quality();}
