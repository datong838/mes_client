// @ts-nocheck — 视觉稿通用件移植
export function hintPlacement(anchor,tip,viewport,placement='auto'){
 const margin=12,gap=8;
 if(placement==='right'){
  const left=anchor.right+gap,width=Math.max(1,Math.min(330,viewport.width-left-margin));
  const height=Math.min(tip.height,viewport.height-margin*2);
  const top=Math.max(margin,Math.min(anchor.top,viewport.height-height-margin));
  return {left,top,width,overlapsAnchor:false};
 }
 const left=Math.max(margin,Math.min(anchor.left,viewport.width-tip.width-margin));
 const below=anchor.bottom+gap,above=anchor.top-tip.height-gap;
 const top=below+tip.height<=viewport.height-margin?below:above>=margin?above:Math.max(margin,Math.min(below,viewport.height-tip.height-margin));
 const overlapsAnchor=left<anchor.right&&left+tip.width>anchor.left&&top<anchor.bottom&&top+tip.height>anchor.top;
 return {left,top,overlapsAnchor};
}
