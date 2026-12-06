from pathlib import Path
import json,hashlib,sys
ROOT=Path(__file__).resolve().parents[6]
# Resolve within the same design root; do not search for a newer candidate.
SOURCE=Path(__file__).resolve().parents[4]/'执行/任务队列/Q1/模块5/公共受理/Q1-INTAKE-Q2-COMPOSE-001/完整候选-修订3/source.schema.json'
EXPECTED='215be353605d7b39a64d0d843872b74d58cc3eeddb7d266f982945bb1847b2d0'
raw=SOURCE.read_bytes();assert hashlib.sha256(raw).hexdigest()==EXPECTED
x=json.loads(raw);members=x['properties']['members']['items']['oneOf']
result={'scope':'read-only local evidence gap planner, not a source owner or compose input','candidateAmendment':x['properties']['candidateAmendment']['const'],'sourcePin':{'path':str(SOURCE.relative_to(ROOT)),'sha256':EXPECTED},'topLevelRequired':x['required'],'memberRoles':{m['properties']['role']['const']:{'sourcePointer':'/properties/members/items/oneOf/'+str(i),'required':m['required'],'bodySchema':m['properties']['decodedBody']} for i,m in enumerate(members)},'physicalRowFields':x['properties']['specOriginal']['required'],'specObservation':x['properties']['specObservation']}
text=json.dumps(result,ensure_ascii=False,indent=2)+'\n';out=Path(__file__).with_name('composeReadinessCatalog.json')
if '--check' in sys.argv:
 assert out.read_text()==text;print('PASS exact frozen source readiness projection')
else:out.write_text(text);print(out, len(text.encode()))
