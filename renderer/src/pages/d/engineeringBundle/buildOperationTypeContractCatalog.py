"""Make a bounded runtime reading catalog from independently reviewed evidence.

The source files are rehashed before extraction. This is not a writer registry.
"""
import argparse
import hashlib
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = next(p for p in HERE.parents if (p / 'HANDOFF.md').is_file())
EVIDENCE = ROOT / 'docs/产品视觉交互设计/执行/任务队列/Q2/P08.02/工序类型三身份准确合同.json'


def build():
    raw = EVIDENCE.read_bytes()
    source = json.loads(raw)
    for pin in source['sources']:
        assert hashlib.sha256((ROOT / pin['path']).read_bytes()).hexdigest() == pin['sha256'], pin['path']
    result = {'scope': 'Three bounded inner reading projections; no transport/execution/writer registration',
              'evidence': {'path': str(EVIDENCE.relative_to(ROOT)), 'sha256': hashlib.sha256(raw).hexdigest()},
              'identities': {}}
    for item in source['identities']:
        identity = item['identity']
        action = identity['commandCode'].split('.')[-1].replace('Draft', '')
        result['identities'][action] = {
            'unit': identity['unitKey'], 'av': identity['actionVariantKey'], 'command': identity['commandCode'],
            'selectionIndex516': item['index516'],
            'roles': {key: item['roles'][key] for key in ['logicalRequest', 'nativeRequest', 'response']}}
    return json.dumps(result, ensure_ascii=False, indent=2) + '\n'


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    output = HERE / 'operationTypeContractCatalog.json'
    content = build()
    if args.check:
        assert output.read_text() == content, 'Reading catalog differs'
        print('PASS: operation-type inner catalog and all original source pins match')
    else:
        output.write_text(content)
        print('Wrote', output)
