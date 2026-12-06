"""Extract immutable, dereferenced BOM contracts for the synthetic workspace.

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
CONTENT = CHAIN + 'content.engineering.bom.schema.json'
LINE = CHAIN + 'line.engineering.bom.lines.schema.json'
CONTENT_DIRECTORY = CHAIN.removesuffix('contracts/') + '八族草稿固定正文与六类行内容Schema目录.json'
AVS = [('create', 'AV458-b26a08feefb058665217', 'e0e30c6d914129f861f340c5', 34),
       ('revise', 'AV458-8cc0892a1e312ae581f4', '6294bbe280af0c0f088e620e', 35)]


def build():
    paths = [ENVELOPE, NATIVE, BOUNDARY, SELECTION, CONTENT, LINE, CONTENT_DIRECTORY] + [CHAIN + f'business.engineering.bom.{a}Draft.schema.json' for a, *_ in AVS]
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

    catalog = {'revision': 'Q2-P08.02-bom-contracts-1', 'scope': 'eight preserved inner/replay projections plus two current logical509 projections; not full five-role writer authority', 'identities': {}, 'manifest': []}
    for action, av, fork, index in AVS:
        command = f'engineering.bom.{action}Draft'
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
    family = documents[CONTENT_DIRECTORY]['families'][5]
    assert family['family'] == 'engineering.bom'
    assert family['content']['sha256'] == hashes[CONTENT]
    assert family['lineRoles'][0]['sha256'] == hashes[LINE]
    payload = documents[CHAIN + 'business.engineering.bom.createDraft.schema.json']['properties']['business']['properties']['payload']
    strip_identity = lambda schema: {k: v for k, v in schema.items() if k not in ('$id', '$schema')}
    assert payload == strip_identity(documents[CONTENT])
    assert payload['properties']['lines']['items'] == strip_identity(documents[LINE])
    catalog['contentCodec'] = {
        'contentContractCode': family['contentContractCode'],
        'contentSchema': copy.deepcopy(documents[CONTENT]),
        'lineSchema': copy.deepcopy(documents[LINE]),
        'manifest': [{'role': role, 'path': path, 'sha256': hashes[path], 'pointer': pointer}
                     for role, path, pointer in [('content', CONTENT, ''), ('line', LINE, ''), ('registry', CONTENT_DIRECTORY, '/families/5')]],
        'note': 'Content and line schemas are separate from RPC. Revise draft/contentDigest controls are not new content columns. Real sourceLineId/schema/digest/parent registry and outer draftContent remain unimplemented by these projections.',
    }
    catalog['sources'] = [{'path': p, 'sha256': hashes[p]} for p in paths]
    return json.dumps(catalog, ensure_ascii=False, indent=2) + '\n'


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    output = HERE / 'bomContractCatalog.json'
    content = build()
    if args.check:
        assert output.read_text() == content, 'Catalog differs from exact source extraction'
        print('PASS: eight preserved BOM projections plus two current logical509 projections match exact source extraction')
    else:
        output.write_text(content)
        print('Wrote', output)
