// @ts-nocheck — 视觉稿移植
import {captureLocalEngineeringMaterialFence} from './localEngineeringMaterials';
import {captureEngineeringPassiveState} from './localEngineeringPassiveStateFence';
// A caller-created predicate is never an accepted lifecycle input. Each producer
// calls this only after looking up its own branded reader/private owner.
export function captureEngineeringProviderFence(p,extra=[]){if(!p)return null;const material=captureLocalEngineeringMaterialFence(p.materialReader),local=captureEngineeringPassiveState(p);if(!material||!local||extra.some(f=>typeof f!=='function'))return null;return ()=>material()&&local()&&extra.every(f=>f());}
