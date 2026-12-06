"""Extract the exactly registered 302 nested-BOM source contracts.

This is read-source tooling, not a collector, checker run, approval or producer.
Preserve different embedded and standalone grammars, including original patterns.
"""
import argparse
import copy
import csv
import hashlib
import io
import json
from pathlib import Path
from urllib.parse import unquote, urlsplit

HERE = Path(__file__).resolve().parent
ROOT = next(p for p in HERE.parents if (p / 'HANDOFF.md').is_file())
CONTRACTS = 'docs/system/新MES系统设计/全波次设计附件/U21完整契约/'
REGISTRATION = CONTRACTS + 'U21工程五检查器签发与来源登记.json'
NESTED = CONTRACTS + 'engineering-nested-design/bom_formal.content.schema.json'


def build():
    documents, hashes, byte_counts, uri_locations = {}, {}, {}, {}

    def register(value, path, pointer=''):
        if isinstance(value, dict):
            if '$id' in value:
                uri_locations.setdefault(value['$id'], []).append((path, pointer))
            for key, child in value.items():
                register(child, path, pointer + '/' + key.replace('~', '~0').replace('/', '~1'))
        elif isinstance(value, list):
            for index, child in enumerate(value):
                register(child, path, pointer + '/' + str(index))

    def load(path, expected=None):
        if path not in documents:
            raw = (ROOT / path).read_bytes()
            documents[path] = (list(csv.DictReader(io.StringIO(raw.decode('utf-8-sig'))))
                               if path.endswith('.csv') else json.loads(raw))
            hashes[path] = hashlib.sha256(raw).hexdigest()
            byte_counts[path] = len(raw)
            register(documents[path], path)
        if expected:
            assert hashes[path] == expected, 'Registered source SHA differs: ' + path
        return documents[path]

    def at(path, pointer):
        value = load(path)
        for key in pointer.lstrip('/').split('/') if pointer else []:
            key = unquote(key).replace('~1', '/').replace('~0', '~')
            value = value[int(key)] if isinstance(value, list) else value[key]
        return value

    registry = load(REGISTRATION)
    checker_index, checker = next((i, row) for i, row in enumerate(registry['checkers'])
                                  if row['checker_code'] == 'engineering_bom_graph')
    assert checker['revision_code'] == '7-formula'
    assert checker['target_command_code'] == 'engineering.publishDraftBundle'
    binding_path = CONTRACTS + registry['formula_role_binding_path']
    binding = load(binding_path, registry['formula_role_binding_sha256'])
    signing = {}
    for i, row in enumerate(registry['signing_artifacts']):
        if row['checker'] == 'engineering_bom_graph' and row['role'] in ('capture', 'parameters'):
            path = CONTRACTS + row['path']
            load(path, row['sha256'])
            assert checker[row['role'].removesuffix('s') + '_schema'
                           if row['role'] == 'parameters' else 'capture_schema'] == row['path']
            signing[row['role']] = (path, '/signing_artifacts/' + str(i))
    capture_path = signing['capture'][0]
    parameters_path = signing['parameters'][0]
    formal_path = CONTRACTS + binding['formalBom']['path']
    load(formal_path, binding['formalBom']['sha256'])
    registered_sources = {}
    for i, row in enumerate(registry['formula_source_roles']):
        path = CONTRACTS + row['path']
        load(path, row['sha256'])
        matching = next(r for r in binding['sourceRows'] if r['path'] == row['path'])
        assert matching['sha256'] == row['sha256']
        registered_sources[row['table']] = (path, '/formula_source_roles/' + str(i))
    line_path = registered_sources['bom_line'][0]
    predicate_path = CONTRACTS + registry['source_predicate_path']
    predicates = [row for row in load(predicate_path) if row['检查器'] == 'engineering_bom_graph']
    assert {row['真实来源'] for row in predicates} == set(checker['source_tables'])
    load(NESTED)
    closure_pointer = '/properties/derivedPlans/properties/bomClosure'
    child_pointer = closure_pointer + '/properties/childNodes/items'
    assert at(capture_path, child_pointer + '/properties/content') == documents[NESTED], \
        'Do not substitute the program-bound formal grammar for the captured child grammar'

    def target(path, pointer, ref):
        uri, _, fragment = ref.partition('#')
        if fragment and not fragment.startswith('/'):
            raise ValueError('Non-pointer anchor requires explicit handling: ' + ref)
        if not uri:
            return path, fragment
        if uri in uri_locations:
            locations = uri_locations[uri]
            first = at(*locations[0])
            assert all(at(*loc) == first for loc in locations), 'Ambiguous original $id: ' + uri
            dest_path, base_pointer = locations[0]
            return dest_path, base_pointer + fragment
        parts = urlsplit(uri)
        if parts.scheme:
            raise ValueError('Unregistered external schema URI: ' + ref)
        dest_path = str((ROOT / path).parent.joinpath(unquote(uri)).resolve().relative_to(ROOT))
        load(dest_path)
        return dest_path, fragment

    reference_trace = []

    def inline(value, path, pointer, trace, seen=()):
        if isinstance(value, dict):
            if '$ref' in value:
                dest = target(path, pointer, value['$ref'])
                event = {'path': path, 'sha256': hashes[path], 'pointer': pointer,
                         'ref': value['$ref'], 'targetPath': dest[0], 'targetPointer': dest[1],
                         'targetSha256': hashes[dest[0]]}
                trace.append(event)
                reference_trace.append(event)
                if dest in seen:
                    raise ValueError('Recursive schema requires explicit handling: ' + str(dest))
                result = inline(at(*dest), *dest, trace, seen + (dest,))
                siblings = {k: v for k, v in value.items() if k != '$ref'}
                return {'allOf': [result, inline(siblings, path, pointer, trace, seen)]} if siblings else result
            return {k: inline(v, path, pointer + '/' + k.replace('~', '~0').replace('/', '~1'), trace, seen)
                    for k, v in value.items()}
        if isinstance(value, list):
            return [inline(v, path, pointer + '/' + str(i), trace, seen) for i, v in enumerate(value)]
        return copy.deepcopy(value)

    roots = {
        'formalNested': (NESTED, ''),
        'formalProgram': (formal_path, ''),
        'bomRevisionSource': (capture_path, '/properties/sources/properties/bom_revision/items'),
        'bomLineSource': (line_path, ''),
        'resolutionSource': (capture_path, '/properties/sources/properties/bom_component_resolution/items'),
        'bomClosure': (capture_path, closure_pointer),
        'selectedBomEdges': (capture_path, '/properties/derivedPlans/properties/selectedBomEdges'),
        'parameters': (parameters_path, ''),
        'capture': (capture_path, ''),
        'capturedParameters': (capture_path, '/properties/parameters'),
        'childNodes': (capture_path, closure_pointer + '/properties/childNodes'),
        'childNode': (capture_path, child_pointer),
        'capturedChildContent': (capture_path, child_pointer + '/properties/content'),
        'formalNestedHeader': (NESTED, '/properties/bomRevision'),
        'formalNestedLine': (NESTED, '/properties/lines/items/properties/line'),
        'formalNestedResolution': (NESTED, '/properties/lines/items/properties/resolution'),
        'formalProgramHeader': (formal_path, '/properties/bomRevision'),
        'formalProgramLine': (formal_path, '/properties/lines/items/properties/line'),
        'formalProgramResolution': (formal_path, '/properties/lines/items/properties/resolution'),
        'sourceStates': (capture_path, '/properties/sourceStates'),
        'formulaArchives': (capture_path, '/properties/formulaArchives'),
        'formulaPrograms': (capture_path, '/properties/derivedPlans/properties/formulaPrograms'),
    }
    schemas, manifest = {}, []

    def project(name, path, pointer):
        trace = []
        resolved = inline(at(path, pointer), path, pointer, trace)
        digest = lambda value: hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True,
                                                         separators=(',', ':')).encode()).hexdigest()
        manifest.append({'name': name, 'path': path, 'pointer': pointer, 'sha256': hashes[path],
                         'schemaId': at(path, pointer).get('$id'), 'referenceTrace': trace,
                         'originalSubtreeDigest': digest(at(path, pointer)),
                         'resolvedSubtreeDigest': digest(resolved)})
        return resolved

    for name, (path, pointer) in roots.items():
        schemas[name] = project(name, path, pointer)
    source_schemas = {table: project('registeredSource.' + table, path, '')
                      for table, (path, _) in registered_sources.items()}
    strip_meta = lambda value: {k: v for k, v in value.items() if k not in ('$id', '$schema', 'title')}
    assert strip_meta(schemas['bomLineSource']) == strip_meta(at(capture_path, '/properties/sources/properties/bom_line/items'))
    result = {
        'revision': 'Q2-P08.02-nested-source-contracts-1',
        'scope': 'Exactly registered design source grammars and complete subtrees; no collector, checker execution, formal governance, four-member bundle or writer effect',
        'selection': {'registration': {'path': REGISTRATION, 'sha256': hashes[REGISTRATION],
                                     'pointer': '/checkers/' + str(checker_index), 'row': checker},
                      'binding': {'path': binding_path, 'sha256': hashes[binding_path], 'pointer': ''},
                      'signing': {role: {'path': REGISTRATION, 'pointer': ptr, 'sha256': hashes[REGISTRATION]}
                                  for role, (_, ptr) in signing.items()},
                      'formulaSourceRoles': {table: {'path': REGISTRATION, 'pointer': ptr, 'sha256': hashes[REGISTRATION]}
                                             for table, (_, ptr) in registered_sources.items()},
                      'nestedSelection': 'Explicit original nested formal path equals the whole captured child content subtree; no largest-number or tag substitution'},
        'schemas': schemas,
        'registeredSourceSchemas': source_schemas,
        'manifest': manifest,
        'referenceTrace': reference_trace,
        'sourceTables': checker['source_tables'],
        'sourcePredicates': {'path': predicate_path, 'sha256': hashes[predicate_path],
                             'selection': '检查器=engineering_bom_graph', 'rows': predicates},
        'notes': {
            'formalGrammars': {'capturedChild': 'bom.content.nested.1', 'standaloneProgram': 'bom.content.program-bound.1',
                               'programColumns': ['formula_program_revision_id', 'formula_program_digest', 'formula_binding_contract_code', 'formula_output_basis'],
                               'rule': 'Preserve both. A fixed line has all four nullable program columns in the registered raw source, but old nested business content excludes them. Never change tags or source grammars.'},
            'parameterGrammars': {'embeddedCaptureVersion': schemas['capturedParameters']['properties']['schemaVersion']['const'],
                                  'standaloneVersion': schemas['parameters']['properties']['schemaVersion']['const'],
                                  'rule': 'Standalone formula7 parameters additionally require formulaBindingContractCode; capture retains its original embedded checker.6 grammar.'},
            'completeness': {'sourceTables': len(checker['source_tables']),
                             'requiredSources': len(schemas['capture']['properties']['sources']['required']),
                             'requiredSourceStates': len(schemas['sourceStates']['required']),
                             'completeConditionSourceStates': list(schemas['capture']['allOf'][0]['then']['properties']['sourceStates']['properties']),
                             'rule': '59 required collection/state keys do not prove collection completeness. The original complete condition narrows 24 source states; keep every original branch and apply actual full-source predicates separately.'},
            'bounds': 'Budget bounds and signed/raw-column shapes are not graph acyclicity, exact parent, quantity-policy, lifecycle, authorization or full-set proofs.',
            'selectedEdges': 'selectedBomEdges is optional in the original derivedPlans.required; the business predicate still requires complete selected edges. Do not turn structural acceptance into a complete-graph claim.',
            'digests': 'manifest.sha256 pins raw source file bytes. originalSubtreeDigest hashes canonical sorted JSON of the original schema subtree; resolvedSubtreeDigest hashes the resolved view. They are distinct from a BOM content digest and from governance issuance.',
            'references': 'Every actual $ref is resolved with path/SHA/pointer trace; an empty trace means the selected originals are already inline, not an omitted closure.',
        },
        'sources': [{'path': path, 'sha256': hashes[path], 'byteCount': byte_counts[path]}
                    for path in sorted(documents)],
    }
    return json.dumps(result, ensure_ascii=False, indent=2) + '\n'


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    output = HERE / 'nestedSourceContractCatalog.json'
    content = build()
    if args.check:
        assert output.read_text() == content, 'Nested-source catalog differs from the exact registered sources'
        print('PASS: registered 302 nested source roots, complete subtrees and reference closure match')
    else:
        output.write_text(content)
        print('Wrote', output)
