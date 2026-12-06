// @ts-nocheck — 视觉稿移植
import {sha256} from '../../../components/visualShared/localDigest';
export const engineeringCanonical=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(engineeringCanonical).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+engineeringCanonical(x[k])).join(',')+'}';
export const engineeringDigest=x=>sha256(engineeringCanonical(x));
