// @ts-nocheck — 视觉稿移植（八十九节）
import {readMaterialReturnFacts} from '../inventoryVisual/sameOrderReturnFacts';

// The current example has an explicit kilogram observation; unknown units are not converted.
export function readReturnIntake(intake,returned,report,issues){
 if(intake.status!=='confirmed')return {status:intake.status==='restricted'?'restricted':intake.status==='pending'?'pending':'incomplete'};
 const facts=readMaterialReturnFacts(returned,report,issues);
 if(facts.status!=='known')return facts;
 const receipt=returned.receipts[0],observation=receipt.sourceBefore?.current?.observation,lines=receipt.lineEffects;
 if(receipt.productionOrderId!==intake.productionOrderId||report.receipts[0].productionOrderId!==intake.productionOrderId||observation?.uomId!=='PLN01-UOM-KG'||!Array.isArray(lines)||!lines.length||lines.some(line=>line.stockTransaction?.quantity?.uomId!==observation.uomId))return {status:'incomplete'};
 return {...facts,unit:'千克'};
}
