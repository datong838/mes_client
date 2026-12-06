"""Extract immutable, dereferenced route contracts for the synthetic workspace.

Run from any cwd. --check compares the catalog without writing. This deliberately
does not repair source patterns or claim that schema validation is writer approval.
"""
import argparse
import copy
import hashlib
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = next(p for p in HERE.parents if (p / 'HANDOFF.md').is_file())
U25 = 'docs/system/新MES系统设计/全波次设计附件/U25整轮审查/'
CHAIN = 'docs/system/新MES系统设计/全波次设计附件/U21完整契约/chain436/contracts/'
ENVELOPE = U25 + 'envelope428/contracts/592-five-role-and-domain-result.bundle.schema.json'
NATIVE = U25 + 'native489/contracts/future139.entry.bundle.schema.json'
BOUNDARY = U25 + 'boundary509/contracts/five-role.bundle.schema.json'
SELECTION = U25 + 'domainReview516/主代理集中合并/213准确采用及全613身份候选516.json'
AVS = [('create', 'AV458-3e016a2fc4176a72cddc', 'ad5cd5ca6abd87777c7e949a', 32),
       ('revise', 'AV458-8867ea25977c3c5a381c', 'ceeb966badc68696de79dbf6', 33)]


def build():
    paths = [ENVELOPE, NATIVE, BOUNDARY, SELECTION] + [CHAIN + f'business.engineering.route.{a}Draft.schema.json' for a, *_ in AVS]
    documents = {p: json.loads((ROOT / p).read_text()) for p in paths}
    hashes = {p: hashlib.sha256((ROOT / p).read_bytes()).hexdigest() for p in paths}
    registry = {}

    def register(value, path, pointer=''):
        if isinstance(value, dict):
            if '$id' in value:
                registry[value['$id']] = (path, pointer)
            for key, child in value.items():
                register(child, path, pointer + '/' + key.replace('~', '~0').replace('/', '~1'))
        elif isinstance(value, list):
            for i, child in enumerate(value):
                register(child, path, pointer + '/' + str(i))

    for path, doc in documents.items():
        register(doc, path)

    def at(path, pointer):
        value = documents[path]
        for key in pointer.lstrip('/').split('/') if pointer else []:
            key = key.replace('~1', '/').replace('~0', '~')
            value = value[int(key)] if isinstance(value, list) else value[key]
        return value

    def resolve_location(path, pointer, trace):
        value = at(path, pointer)
        while isinstance(value, dict) and '$ref' in value:
            ref = value['$ref']
            uri, _, fragment = ref.partition('#')
            target_path, base_pointer = registry[uri] if uri else (path, '')
            trace.append({'path': path, 'pointer': pointer, 'ref': ref})
            path, pointer = target_path, base_pointer + fragment
            value = at(path, pointer)
        return path, pointer

    def inline(value, path, pointer, trace, seen=()):
        if isinstance(value, dict):
            if '$ref' in value:
                target = resolve_location(path, pointer, trace)
                if target in seen:
                    raise ValueError('Recursive schema requires explicit handling: ' + str(target))
                result = inline(at(*target), *target, trace, seen + (target,))
                # $ref siblings in 2020-12 remain conjunctive.
                siblings = {k: v for k, v in value.items() if k != '$ref'}
                if siblings:
                    return {'allOf': [result, inline(siblings, path, pointer, trace, seen)]}
                return result
            return {k: inline(v, path, pointer + '/' + k.replace('~', '~0').replace('/', '~1'), trace, seen) for k, v in value.items()}
        if isinstance(value, list):
            return [inline(v, path, pointer + '/' + str(i), trace, seen) for i, v in enumerate(value)]
        return copy.deepcopy(value)

    catalog = {'revision': 'Q2-P08.02-route-contracts-2', 'scope': 'eight preserved inner/replay projections plus two current logical509 projections; not full five-role writer authority', 'identities': {}, 'manifest': []}
    for action, av, fork, index in AVS:
        command = f'engineering.route.{action}Draft'
        identity = documents[SELECTION]['entries'][index]
        assert identity['commandCode'] == command and identity['actionVariantKey'] == av
        native_trace, response_trace = [], []
        native_path, native_pointer = resolve_location(NATIVE, '/$defs/' + fork + '/properties/nativeInput', native_trace)
        native_path, native_pointer = resolve_location(native_path, native_pointer + '/properties/nativeRequest', native_trace)
        response_path, response_pointer = resolve_location(ENVELOPE, '/$defs/domain-response-' + av + '/properties/nativeResult/properties/nativeResponse', response_trace)
        roots = {
            'pureBusiness': (CHAIN + 'business.' + command + '.schema.json', ''),
            'logical': (ENVELOPE, '/$defs/logical-' + av),
            'currentLogical509': (BOUNDARY, '/$defs/logical-' + av),
            'nativeRequest': (native_path, native_pointer),
            'nativeResponse': (response_path, response_pointer),
        }
        schemas = {}
        for role, (path, pointer) in roots.items():
            role_trace = list(native_trace if role == 'nativeRequest' else response_trace if role == 'nativeResponse' else [])
            schemas[role] = inline(at(path, pointer), path, pointer, role_trace)
            catalog['manifest'].append({'command': command, 'role': role, 'path': path, 'sha256': hashes[path], 'pointer': pointer, 'referenceTrace': role_trace})
        catalog['identities'][action] = {'command': command, 'unit': identity['unitKey'], 'av': av, 'selection': {'path': SELECTION, 'pointer': '/entries/' + str(index), 'sha256': hashes[SELECTION]}, 'schemas': schemas}
    catalog['sources'] = [{'path': p, 'sha256': hashes[p]} for p in paths]
    return json.dumps(catalog, ensure_ascii=False, indent=2) + '\n'


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    output = HERE / 'routeContractCatalog.json'
    content = build()
    if args.check:
        assert output.read_text() == content, 'Catalog differs from exact source extraction'
        print('PASS: eight preserved route projections plus two current logical509 projections match exact source extraction')
    else:
        output.write_text(content)
        print('Wrote', output)
