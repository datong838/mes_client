// @ts-nocheck — 视觉稿移植（八十四节）
import {readLocalEngineeringExactMethodDraft,readLocalEngineeringMethodTask,readLocalEngineeringMethodTaskFixedProof} from '../engineeringBundle/localEngineeringMethodTask.ts';
import {samplingMethodDraftReadFingerprint161} from './samplingMethodDraftReadCheck161';
import {observeSamplingMethodSources161} from './samplingMethodSourceObservation161';
// Synchronous actual task readers only; no caller callback can manufacture a
// trusted provider. This is a selected-source observation, not a transaction or
// native complete predicate. Each underlying reader retains its own read fence.
export function captureSamplingMethodTaskSources161(task,limits){
 const started=performance.now(),exact=readLocalEngineeringExactMethodDraft(task),afterExact=performance.now();
 if(!exact?.head||exact.pending)return null;
 const view=readLocalEngineeringMethodTask(task),afterView=performance.now();if(!view.readAllowed)return null;
 const id=exact.head.revision.payload.baseMethodRevisionId,baseProof=id?readLocalEngineeringMethodTaskFixedProof(task,id):null,afterProof=performance.now();
 const observed=observeSamplingMethodSources161({exact,view,baseProof},limits),afterSources=performance.now();
 // No asynchronous boundary or business mutation occurs during collection.
 // Recheck the current draft/read scope and selected base without repeating
 // the expensive unrelated policy/report history traversal.
 const finalExact=readLocalEngineeringExactMethodDraft(task),finalBase=id?readLocalEngineeringMethodTaskFixedProof(task,id):null;
 if(observed.savedContentFingerprint!==samplingMethodDraftReadFingerprint161(finalExact)||baseProof?.consumption?.digest!==finalBase?.consumption?.digest)return null;
 return structuredClone({...observed,diagnosticTimingsMs:{exact:afterExact-started,taskView:afterView-afterExact,baseProof:afterProof-afterView,contentAndSources:afterSources-afterProof,finalReadGuard:performance.now()-afterSources},fullTaskReadRepeated:false,scope:'actual selected rows observed synchronously; per-reader checks, no native complete source/authorization/checker report'});
}
