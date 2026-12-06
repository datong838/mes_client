// @ts-nocheck — 视觉稿移植
// Read the published basis and line verbatim; do not calculate material demand.
const decimal=v=>typeof v==='string'&&/^(?:0|[1-9][0-9]*)(?:\.[0-9]+)?$/.test(v);
export function bomBasisLabel(root,units){
 if(!decimal(root?.basis_quantity)||!root?.basis_uom_id)return '基准产量待核';
 return `基准产量：${root.basis_quantity} ${units?.[root.basis_uom_id]||'单位名称待核'}`;
}
export function bomQuantityLabel(line){
 if(decimal(line?.fixed_qty)&&line.formula_revision_id===null)return `固定量 ${line.fixed_qty}`;
 if(line?.fixed_qty===null&&typeof line.formula_revision_id==='string'&&line.formula_revision_id)return '公式用量，须核本版固定公式与程序';
 return '用量方式待核';
}
export function bomScrapLabel(line){return decimal(line?.scrap_ratio)?`计划损耗比例 ${line.scrap_ratio}`:'计划损耗比例待核';}
// A source label is usable only for the exact frozen item version and one observation.
export function publishedMaterialNames(lines,documents){
 const refs=new Map();for(const line of lines||[]){const ref=line.materialItem;if(!ref?.id)continue;const versions=refs.get(ref.id)||new Set();versions.add(typeof ref.expectedVersion==='string'&&ref.expectedVersion?ref.expectedVersion:null);refs.set(ref.id,versions);}
 const matches=new Map();for(const doc of documents||[]){const ref=doc.body?.nativeItem;if(doc.kind!=='native_material_observation'||typeof ref?.expectedVersion!=='string'||!ref.expectedVersion||refs.get(ref?.id)?.size!==1||!refs.get(ref.id).has(ref.expectedVersion))continue;const labels=matches.get(ref.id)||[];labels.push(doc.body.label);matches.set(ref.id,labels);}
 const names={};for(const [id,labels] of matches){const label=labels[0];if(labels.length===1&&typeof label==='string'&&label.trim()&&!label.startsWith('本地用料定义 '))names[id]=label;}return names;
}
